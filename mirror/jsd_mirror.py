#!/usr/bin/env python3
"""Mirror a web game into a GitHub repo in a layout jsDelivr will serve.

jsDelivr refuses a GitHub commit whose files add up to more than 50 MB, and
any single file over 20 MB. This tool:

  * collects the game's files (from a local folder and/or GitHub repos),
  * optionally joins existing ".partNN" pieces into the logical file the game
    asks for, and splits every file over PIECE bytes into "<path>~NN" pieces,
  * packs everything into orphan commits ("shards") of at most SHARD bytes,
  * writes jsd-bridge.js (bridge.js plus a manifest of where each file went)
    into shard 0 ("home") together with the game's pages,
  * pushes one tag per shard.

The game is then played from https://cdn.jsdelivr.net/gh/<repo>@<home commit>/
with the bridge resolving every request to the right commit.

Usage:
  python jsd_mirror.py SPEC.json --push            # build and push to GitHub
  python jsd_mirror.py SPEC.json --out DIR         # write shards to DIR/<tag>/

Only the standard library is used so the script also runs on a bare CI runner.
"""
import argparse
import concurrent.futures
import fnmatch
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request

PIECE = 19_000_000      # largest file jsDelivr gets (limit is 20 MB)
SHARD = 45_000_000      # largest commit jsDelivr gets (limit is 50 MB)
HERE = os.path.dirname(os.path.abspath(__file__))
FIXED_DATE = '1700000000 +0000'   # same input -> same commit ids


def log(*a):
    print(*a, flush=True)


# --------------------------------------------------------------------------
# Sources


class Entry:
    """One source file. read(offset, length) returns its bytes."""

    def __init__(self, path, size, reader):
        self.path = path
        self.size = size
        self.reader = reader

    def read(self, offset=0, length=None):
        return self.reader(offset, self.size - offset if length is None else length)


def local_entries(root, to=''):
    out = []
    for dirpath, _, names in os.walk(root):
        for n in names:
            full = os.path.join(dirpath, n)
            rel = os.path.relpath(full, root).replace(os.sep, '/')

            def reader(off, length, full=full):
                with open(full, 'rb') as f:
                    f.seek(off)
                    return f.read(length)
            out.append(Entry(to + rel, os.path.getsize(full), reader))
    return out


def gh_api(path):
    token = os.environ.get('GITHUB_TOKEN') or os.environ.get('GH_TOKEN')
    req = urllib.request.Request('https://api.github.com/' + path.lstrip('/'))
    req.add_header('Accept', 'application/vnd.github+json')
    if token:
        req.add_header('Authorization', 'Bearer ' + token)
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.load(r)
        except Exception as e:  # noqa: BLE001 - retry any network error
            if attempt == 4:
                raise
            log('  api retry', path, e)
            time.sleep(3 * (attempt + 1))


class RawCache:
    """Downloads a GitHub file once and keeps it on disk while it is needed."""

    def __init__(self, workdir):
        self.dir = os.path.join(workdir, 'raw')
        os.makedirs(self.dir, exist_ok=True)

    def get(self, url):
        name = os.path.join(self.dir, re.sub(r'[^A-Za-z0-9._-]', '_', url)[-180:])
        if os.path.exists(name):
            return name
        for attempt in range(6):
            try:
                req = urllib.request.Request(url)
                tmp = name + '.part'
                with urllib.request.urlopen(req, timeout=300) as r, open(tmp, 'wb') as f:
                    shutil.copyfileobj(r, f, 1 << 20)
                os.replace(tmp, name)
                return name
            except Exception as e:  # noqa: BLE001
                if attempt == 5:
                    raise
                log('  download retry', url, e)
                time.sleep(5 * (attempt + 1))

    def drop(self, url):
        name = os.path.join(self.dir, re.sub(r'[^A-Za-z0-9._-]', '_', url)[-180:])
        if os.path.exists(name):
            os.remove(name)


def github_entries(repo, ref, subdir, to, cache):
    commit = gh_api(f'repos/{repo}/commits/{urllib.parse.quote(ref, safe="")}')['sha']
    sub = subdir.strip('/')
    # List only the wanted folder: a whole big repo is too much for one listing.
    tree_sha = commit
    for name in [s for s in sub.split('/') if s]:
        level = gh_api(f'repos/{repo}/git/trees/{tree_sha}')
        match = [t for t in level['tree'] if t['path'] == name and t['type'] == 'tree']
        if not match:
            raise SystemExit(f'{repo}@{ref}: no folder {sub}')
        tree_sha = match[0]['sha']
    tree = gh_api(f'repos/{repo}/git/trees/{tree_sha}?recursive=1')
    if tree.get('truncated'):
        raise SystemExit(f'{repo}@{ref}: tree listing is truncated')
    out = []
    for item in tree['tree']:
        if item['type'] != 'blob':
            continue
        p = item['path']
        full = (sub + '/' + p) if sub else p
        url = 'https://raw.githubusercontent.com/%s/%s/%s' % (
            repo, commit, urllib.parse.quote(full))

        def reader(off, length, url=url):
            with open(cache.get(url), 'rb') as f:
                f.seek(off)
                return f.read(length)
        e = Entry(to + p, item['size'], reader)
        e.url = url
        out.append(e)
    log(f'{repo}@{ref} ({commit[:10]}) {sub or "/"}: {len(out)} files')
    return out


# --------------------------------------------------------------------------
# Planning


class LogicalFile:
    """A file as the game sees it, made of one or more source entries."""

    def __init__(self, path, parts):
        self.path = path
        self.parts = parts          # list of Entry, in order
        self.size = sum(p.size for p in parts)
        self.pieces = []            # list of (store_path, [(Entry, off, len)], size)

    def plan_pieces(self):
        spans = []
        for src in self.parts:
            if src.size <= PIECE:
                spans.append([(src, 0, src.size)])
            else:
                n = -(-src.size // PIECE)
                step = -(-src.size // n)
                for i in range(n):
                    off = i * step
                    spans.append([(src, off, min(step, src.size - off))])
        if len(spans) == 1:
            self.pieces = [(self.path, spans[0], self.size)]
        else:
            self.pieces = [('%s~%02d' % (self.path, i), s, sum(x[2] for x in s))
                           for i, s in enumerate(spans)]


def apply_patches(data, patches, path):
    text = data.decode('utf-8')
    for find, repl in patches:
        count = text.count(find)
        if count != 1:
            raise SystemExit(f'patch for {path}: expected 1 match, found {count}: {find[:80]!r}')
        text = text.replace(find, repl)
    return text.encode('utf-8')


def inject_bridge(data, page):
    text = data.decode('utf-8')
    tag = '<script src="%sjsd-bridge.js"></script>' % ('../' * page.count('/'))
    m = re.search(r'<head[^>]*>', text, re.I)
    if not m:
        raise SystemExit('page has no <head> to put the bridge in')
    return (text[:m.end()] + tag + text[m.end():]).encode('utf-8')


def matches(path, patterns):
    return any(re.search(p, path) for p in patterns)


def build_plan(spec, spec_dir, cache):
    entries = []
    for src in spec['sources']:
        to = src.get('to', '')
        if 'local' in src:
            got = local_entries(src['local'], to)
        else:
            got = github_entries(src['github'], src.get('ref', 'main'), src.get('dir', ''), to, cache)
        excl = src.get('exclude', [])
        entries += [e for e in got if not matches(e.path, excl)]
    entries = [e for e in entries if not matches(e.path, spec.get('exclude', []))]

    # Files the spec adds or replaces.
    by_path = {e.path: e for e in entries}
    for rel, local in spec.get('add', {}).items():
        full = os.path.join(spec_dir, local)
        data = open(full, 'rb').read()
        by_path[rel] = Entry(rel, len(data), lambda o, l, d=data: d[o:o + l])

    # Text patches and the bridge tag, applied in memory.
    home_pages = spec.get('pages', ['index.html'])
    for rel in set(spec.get('patch', {})) | set(home_pages):
        if rel not in by_path:
            raise SystemExit(f'{rel} is not in the game')
        data = by_path[rel].read()
        if rel in spec.get('patch', {}):
            data = apply_patches(data, spec['patch'][rel], rel)
        if rel in home_pages:
            data = inject_bridge(data, rel)
        by_path[rel] = Entry(rel, len(data), lambda o, l, d=data: d[o:o + l])

    # Join "<name>.partNN" pieces back into the file the game requests.
    groups = {}
    order = {}
    join = spec.get('join')
    for p, e in by_path.items():
        m = re.match(join, p) if join else None
        if m:
            base = m.group(1)
            groups.setdefault(base, []).append(e)
            order[id(e)] = int(m.group(2))
        else:
            groups.setdefault(p, []).append(e)
    files = []
    for p, parts in groups.items():
        parts.sort(key=lambda e: order.get(id(e), 0))
        f = LogicalFile(p, parts)
        f.plan_pieces()
        files.append(f)
    files.sort(key=lambda f: f.path)
    return files


def pack(files, spec):
    home_rx = spec.get('home', [])
    home_pages = spec.get('pages', ['index.html'])
    shards = [[]]
    sizes = [0]
    for f in files:
        if f.path in home_pages or matches(f.path, home_rx):
            if len(f.pieces) != 1:
                raise SystemExit(f'{f.path} is too big for the home shard ({f.size} bytes)')
            shards[0].append((f, f.pieces[0]))
            sizes[0] += f.size
    if sizes[0] > SHARD - 2_000_000:
        raise SystemExit(f'home shard is {sizes[0]} bytes, more than jsDelivr allows')
    for f in files:
        if f.path in home_pages or matches(f.path, home_rx):
            continue
        for piece in f.pieces:
            # First fit: small files fill the room big pieces leave behind.
            for i in range(1, len(shards)):
                if sizes[i] + piece[2] <= SHARD:
                    break
            else:
                shards.append([])
                sizes.append(0)
                i = len(shards) - 1
            shards[i].append((f, piece))
            sizes[i] += piece[2]
    return shards, sizes


def manifest(files, shards, refs, spec):
    where = {}
    for i, shard in enumerate(shards):
        for f, piece in shard:
            where[piece[0]] = i
    out = {}
    for f in files:
        if len(f.pieces) == 1 and f.pieces[0][0] == f.path:
            out[f.path] = where[f.path]
        else:
            out[f.path] = [[where[s], s, size] for s, _, size in f.pieces]
    return {'refs': refs, 'files': out, 'gunzip': spec.get('gunzip', [])}


def plan_fingerprint(shards):
    """Identifies the data shards' contents, so a later run can reuse them."""
    import hashlib
    h = hashlib.sha256()
    for i, shard in enumerate(shards[1:], 1):
        for f, (store, spans, size) in shard:
            h.update(('%d\t%s\t%d\n' % (i, store, size)).encode('utf-8'))
    return h.hexdigest()


def bridge_source(man):
    src = open(os.path.join(HERE, 'bridge.js'), encoding='utf-8').read()
    start = src.index('/*@MANIFEST@*/')
    end = src.index('/*@END@*/') + len('/*@END@*/')
    return (src[:start] + json.dumps(man, separators=(',', ':')) + src[end:]).encode('utf-8')


# --------------------------------------------------------------------------
# Output


def piece_bytes(spans):
    return b''.join(src.read(off, length) for src, off, length in spans)


class GitShards:
    """Writes each shard as an orphan commit in a scratch bare repo and pushes it."""

    def __init__(self, workdir, remote, push):
        self.git_dir = os.path.join(workdir, 'shards.git')
        self.remote = remote
        self.push_enabled = push
        if os.path.exists(self.git_dir):
            shutil.rmtree(self.git_dir)
        self.git('init', '--bare', '-q', self.git_dir, bare=False)
        for k, v in [('core.compression', '0'), ('pack.window', '0'),
                     ('core.bigFileThreshold', '1m'), ('http.postBuffer', '524288000')]:
            self.git('config', k, v)

    def git(self, *args, data=None, env=None, bare=True):
        cmd = ['git'] + (['--git-dir', self.git_dir] if bare else []) + list(args)
        e = dict(os.environ)
        e.update({'GIT_AUTHOR_NAME': 'jsd-mirror', 'GIT_AUTHOR_EMAIL': 'jsd-mirror@users.noreply.github.com',
                  'GIT_COMMITTER_NAME': 'jsd-mirror', 'GIT_COMMITTER_EMAIL': 'jsd-mirror@users.noreply.github.com',
                  'GIT_AUTHOR_DATE': FIXED_DATE, 'GIT_COMMITTER_DATE': FIXED_DATE})
        if env:
            e.update(env)
        r = subprocess.run(cmd, input=data, capture_output=True, env=e)
        if r.returncode != 0:
            raise SystemExit('git %s failed: %s' % (' '.join(args[:3]), r.stderr.decode(errors='replace')))
        return r.stdout.decode().strip()

    def write(self, tag, items, message):
        """items: list of (path, bytes). Returns the commit id."""
        lines = []
        for path, data in items:
            sha = self.git('hash-object', '-w', '--stdin', data=data)
            lines.append('100644 %s\t%s' % (sha, path))
        index = os.path.join(self.git_dir, 'index-' + tag)
        env = {'GIT_INDEX_FILE': index}
        self.git('update-index', '--index-info', data=('\n'.join(lines) + '\n').encode('utf-8'), env=env)
        tree = self.git('write-tree', env=env)
        os.remove(index)
        commit = self.git('commit-tree', tree, '-m', message)
        self.git('update-ref', 'refs/tags/' + tag, commit)
        return commit

    def push(self, tags):
        if not self.push_enabled or not tags:
            return
        refspecs = ['+refs/tags/%s:refs/tags/%s' % (t, t) for t in tags]
        for attempt in range(4):
            r = subprocess.run(['git', '--git-dir', self.git_dir, 'push', '-q', self.remote] + refspecs,
                               capture_output=True)
            if r.returncode == 0:
                break
            log('  push retry:', r.stderr.decode(errors='replace').strip()[-400:])
            if attempt == 3:
                raise SystemExit('push failed')
            time.sleep(10 * (attempt + 1))
        # Pushed objects are not needed locally any more.
        for t in tags:
            self.git('update-ref', '-d', 'refs/tags/' + t)
        self.git('prune', '--expire=now')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('spec')
    ap.add_argument('--out', help='write shards to this folder instead of git (for testing)')
    ap.add_argument('--push', action='store_true', help='push the shard tags to the repo in the spec')
    ap.add_argument('--remote', help='push URL (default https://github.com/<repo>.git)')
    ap.add_argument('--work', help='scratch folder (default: a temp folder)')
    ap.add_argument('--result', help='write the result JSON here too')
    ap.add_argument('--plan', action='store_true', help='only print the shard plan')
    ap.add_argument('--reuse', help='result.json of an earlier run: keep its data shards, rebuild only the home shard')
    args = ap.parse_args()

    spec_path = os.path.abspath(args.spec)
    spec_dir = os.path.dirname(spec_path)
    spec = json.load(open(spec_path, encoding='utf-8'))
    work = args.work or tempfile.mkdtemp(prefix='jsd-')
    os.makedirs(work, exist_ok=True)
    cache = RawCache(work)

    files = build_plan(spec, spec_dir, cache)
    shards, sizes = pack(files, spec)
    total = sum(f.size for f in files)
    log(f'{len(files)} files, {total / 1e6:.1f} MB, {len(shards)} shards '
        f'(home {sizes[0] / 1e6:.1f} MB, {len(shards[0])} files)')
    if args.plan:
        for i, (s, n) in enumerate(zip(shards, sizes)):
            log(f'  shard {i:02d}: {n / 1e6:5.1f} MB, {len(s)} pieces, first {s[0][1][0] if s else "-"}')
        return

    prefix = spec.get('tagPrefix', 's')
    tags = ['%s%02d' % (prefix, i) for i in range(len(shards))]

    # Pieces made from a downloaded file all go out before the file is deleted.
    users = {}
    for i, shard in enumerate(shards):
        for f, piece in shard:
            for src, _, _ in piece[1]:
                if getattr(src, 'url', None):
                    users.setdefault(src.url, set()).add(i)

    def prefetch(i):
        urls = {src.url for f, piece in shards[i] for src, _, _ in piece[1] if getattr(src, 'url', None)}
        with concurrent.futures.ThreadPoolExecutor(8) as ex:
            list(ex.map(cache.get, sorted(urls)))

    def release(i):
        for url, used in users.items():
            used.discard(i)
        for url in [u for u, used in users.items() if not used]:
            cache.drop(url)
            del users[url]

    refs = [None] * len(shards)
    if args.out:
        out = os.path.abspath(args.out)
        for i in range(1, len(shards)):
            for f, (store, spans, _) in shards[i]:
                dest = os.path.join(out, tags[i], store)
                os.makedirs(os.path.dirname(dest), exist_ok=True)
                with open(dest, 'wb') as fh:
                    fh.write(piece_bytes(spans))
            refs[i] = tags[i]
        man = manifest(files, shards, refs, spec)
        for f, (store, spans, _) in shards[0]:
            dest = os.path.join(out, tags[0], store)
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with open(dest, 'wb') as fh:
                fh.write(piece_bytes(spans))
        with open(os.path.join(out, tags[0], 'jsd-bridge.js'), 'wb') as fh:
            fh.write(bridge_source(man))
        log('wrote', out)
        return

    remote = args.remote or 'https://github.com/%s.git' % spec['repo']
    if args.push:
        # jsDelivr fails at random ("Failed to fetch the requested commit") for a
        # repo with no branch, even though the tagged commits exist.
        heads = subprocess.run(['git', 'ls-remote', '--heads', remote], capture_output=True)
        if heads.returncode == 0 and not heads.stdout.strip():
            raise SystemExit(f'{spec["repo"]} has no branch: push a main branch first (publish.sh does)')
    g = GitShards(work, remote, args.push)
    fingerprint = plan_fingerprint(shards)
    reuse = json.load(open(args.reuse)) if args.reuse else None
    if reuse:
        if reuse.get('plan') != fingerprint:
            raise SystemExit('the data shards would change; run without --reuse')
        for i in range(1, len(shards)):
            refs[i] = reuse['shards'][tags[i]]
        log(f'reusing {len(shards) - 1} data shards from {args.reuse}')
    pending = []
    for i in range(1, len(shards) if not reuse else 1):
        prefetch(i)
        items = [(store, piece_bytes(spans)) for f, (store, spans, _) in shards[i]]
        refs[i] = g.write(tags[i], items, '%s shard %d' % (spec['repo'], i))
        release(i)
        pending.append(tags[i])
        log(f'  {tags[i]} {refs[i][:10]} {sizes[i] / 1e6:5.1f} MB')
        if sum(sizes[int(t[len(prefix):])] for t in pending) > 400_000_000:
            g.push(pending)
            pending = []
    g.push(pending)

    man = manifest(files, shards, refs, spec)
    prefetch(0)
    items = [(store, piece_bytes(spans)) for f, (store, spans, _) in shards[0]]
    items.append(('jsd-bridge.js', bridge_source(man)))
    refs[0] = g.write(tags[0], items, '%s home' % spec['repo'])
    g.push([tags[0]])

    entry = spec.get('entry', 'index.html')
    result = {
        'repo': spec['repo'],
        'home': refs[0],
        'entry': 'https://cdn.jsdelivr.net/gh/%s@%s/%s' % (spec['repo'], refs[0], entry),
        'shards': dict(zip(tags, refs)),
        'bytes': total,
        'plan': fingerprint,
    }
    log(json.dumps(result, indent=1))
    if args.result:
        with open(args.result, 'w') as fh:
            json.dump(result, fh, indent=1)


if __name__ == '__main__':
    main()
