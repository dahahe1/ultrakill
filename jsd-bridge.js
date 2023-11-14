/*
 * jsDelivr bridge.
 *
 * jsDelivr serves a GitHub repo only while one commit holds at most 50 MB, and
 * only files under 20 MB. jsd_mirror.py therefore spreads a game over several
 * orphan commits ("shards") and splits big files into numbered pieces. This
 * script runs first on every page of the game and maps each request for a
 * file of the original folder layout to the shard that really holds it:
 * fetch, XMLHttpRequest, media/script/image src, workers and page navigation.
 *
 * The page is loaded with <base href> pointing at the home shard, so every
 * relative URL of the game resolves to <prefix>@<home>/<path>. A path that
 * the manifest lists elsewhere is sent there; a split file is downloaded
 * piece by piece and handed over as one stream.
 */
(function () {
  'use strict';
  if (window.__jsdBridge) return;

  var M = {"refs":[null,"afd990d1b614f451799aeff8b624373af3860d18","410e931edee44ff9857e566cd819061f4ef5c8e3","92322044c18e266973c1964bb340b4c3efbdf2b1","0edc50c36599a94240b0923f9bfb76dfc8c3f50a","f52a35df4dc12f4fff3bd3ab15bcd7ec65b1fdc8","f04d56fd1e87eacfcfcba19a4e9146c67d2f4fff","e909249fae0e6803a3ca757af555704e182fa065","d443c0832c496ed371fe1bde8d65d4038a628283","94a1caa5336f97ee5359cbdba0e30af06e25bbce","0d9b95b053ea0e23946eb02cb4e084ef5f8a79d6","8de10777cf8b6615e2586d5709dd709b0ae0897b","c50db43b9a55691cb448f1e88ac34d132b417031","a6d8745c0a2e25f41700fe9476e46d9ce7ebea07","dcc84a01535fd7cdb5d2eae7a19fa7b04f9f29af","50bd76037561b1a410d30b5410ccca73ff5bb180","66c28f38dfaa4f02f336d2f4d860df7149144766","7bb731987a616e07aa4d1dbf494b820ddb882ddd","6dde695bf3e6bbd1d1c5e4d2971c0aba96a0fe8d","46bb241369b1ac9eb360105db156a3c2ca5b0f99","7cfee77f1d674f696d1ab8c9340ac22d39de83b4","78453823c4ad7a83c1b3515d60ba8654ecfe19b8","f8e79d95e4c89a1aaf05f574f4854a76c8db93cd","683f4a535ffe858411952d78c051988e15c48f4f","3809e1bbefdb5e5a77a1942b94c01aa37d72ca8c","11dd0c2c606212a4dc6a55f0779851df10a66ff3","e33ae45c3d10b528bc4f6c691985d669b26ac5fd","91224837932983be837a45808a7805b674a8bccc","a157e1cdf8d6b496059e238ea418d9913c283d68","736560bf4a416096cff59d1adfb4fd1d6007a372","9abdfd0b66bd6b2d13265ae7f93634b3dfa3d2bb","cff8ff119ae9c30620515ab515c1106bb15d65a5","ab2c2f4fed1ac5a09340456a4e20c6859a3332c1","ec09056111ffab78c41562ae04575ec5765627e1","2d832b10f56b7eb25e692f4fddb5c6c82df06480","f61786810d80b00f501ad7e27765e116667b548d","6b1fd014c24615280712af8926b5e487f4fa7c55"],"files":{"act1/Build/act1.data.gz.part0":[[1,"act1/Build/act1.data.gz.part0~00",12845056],[1,"act1/Build/act1.data.gz.part0~01",12845056]],"act1/Build/act1.data.gz.part1":[[1,"act1/Build/act1.data.gz.part1~00",12845056],[2,"act1/Build/act1.data.gz.part1~01",12845056]],"act1/Build/act1.data.gz.part2":[[2,"act1/Build/act1.data.gz.part2~00",12845056],[2,"act1/Build/act1.data.gz.part2~01",12845056]],"act1/Build/act1.data.gz.part3":[[3,"act1/Build/act1.data.gz.part3~00",12845056],[3,"act1/Build/act1.data.gz.part3~01",12845056]],"act1/Build/act1.data.gz.part4":[[3,"act1/Build/act1.data.gz.part4~00",12845056],[4,"act1/Build/act1.data.gz.part4~01",12845056]],"act1/Build/act1.data.gz.part5":[[4,"act1/Build/act1.data.gz.part5~00",12845056],[4,"act1/Build/act1.data.gz.part5~01",12845056]],"act1/Build/act1.data.gz.part6":[[5,"act1/Build/act1.data.gz.part6~00",12845056],[5,"act1/Build/act1.data.gz.part6~01",12845056]],"act1/Build/act1.data.gz.part7":[[5,"act1/Build/act1.data.gz.part7~00",12845056],[6,"act1/Build/act1.data.gz.part7~01",12845056]],"act1/Build/act1.data.gz.part8":6,"act1/Build/act1.loader.js":0,"act1/Build/chunks.json":0,"act1/index.html":0,"act2/Build/act2.data.gz.part0":[[6,"act2/Build/act2.data.gz.part0~00",12845056],[7,"act2/Build/act2.data.gz.part0~01",12845056]],"act2/Build/act2.data.gz.part1":[[7,"act2/Build/act2.data.gz.part1~00",12845056],[7,"act2/Build/act2.data.gz.part1~01",12845056]],"act2/Build/act2.data.gz.part2":[[8,"act2/Build/act2.data.gz.part2~00",12845056],[8,"act2/Build/act2.data.gz.part2~01",12845056]],"act2/Build/act2.data.gz.part3":[[8,"act2/Build/act2.data.gz.part3~00",12845056],[9,"act2/Build/act2.data.gz.part3~01",12845056]],"act2/Build/act2.data.gz.part4":[[9,"act2/Build/act2.data.gz.part4~00",12845056],[9,"act2/Build/act2.data.gz.part4~01",12845056]],"act2/Build/act2.data.gz.part5":[[10,"act2/Build/act2.data.gz.part5~00",12845056],[10,"act2/Build/act2.data.gz.part5~01",12845056]],"act2/Build/act2.data.gz.part6":[[10,"act2/Build/act2.data.gz.part6~00",12845056],[11,"act2/Build/act2.data.gz.part6~01",12845056]],"act2/Build/act2.data.gz.part7":[[11,"act2/Build/act2.data.gz.part7~00",12845056],[11,"act2/Build/act2.data.gz.part7~01",12845056]],"act2/Build/act2.data.gz.part8":[[12,"act2/Build/act2.data.gz.part8~00",11384977],[12,"act2/Build/act2.data.gz.part8~01",11384977]],"act2/Build/act2.loader.js":0,"act2/Build/chunks.json":0,"act2/index.html":0,"act3/Build/act3.data.gz.part0":[[12,"act3/Build/act3.data.gz.part0~00",12845056],[13,"act3/Build/act3.data.gz.part0~01",12845056]],"act3/Build/act3.data.gz.part1":[[13,"act3/Build/act3.data.gz.part1~00",12845056],[13,"act3/Build/act3.data.gz.part1~01",12845056]],"act3/Build/act3.data.gz.part10":[[14,"act3/Build/act3.data.gz.part10~00",12845056],[14,"act3/Build/act3.data.gz.part10~01",12845056]],"act3/Build/act3.data.gz.part11":[[14,"act3/Build/act3.data.gz.part11~00",12845056],[15,"act3/Build/act3.data.gz.part11~01",12845056]],"act3/Build/act3.data.gz.part12":[[15,"act3/Build/act3.data.gz.part12~00",12845056],[15,"act3/Build/act3.data.gz.part12~01",12845056]],"act3/Build/act3.data.gz.part13":[[16,"act3/Build/act3.data.gz.part13~00",12845056],[16,"act3/Build/act3.data.gz.part13~01",12845056]],"act3/Build/act3.data.gz.part14":[[16,"act3/Build/act3.data.gz.part14~00",12845056],[17,"act3/Build/act3.data.gz.part14~01",12845056]],"act3/Build/act3.data.gz.part15":17,"act3/Build/act3.data.gz.part2":[[17,"act3/Build/act3.data.gz.part2~00",12845056],[18,"act3/Build/act3.data.gz.part2~01",12845056]],"act3/Build/act3.data.gz.part3":[[18,"act3/Build/act3.data.gz.part3~00",12845056],[18,"act3/Build/act3.data.gz.part3~01",12845056]],"act3/Build/act3.data.gz.part4":[[19,"act3/Build/act3.data.gz.part4~00",12845056],[19,"act3/Build/act3.data.gz.part4~01",12845056]],"act3/Build/act3.data.gz.part5":[[19,"act3/Build/act3.data.gz.part5~00",12845056],[20,"act3/Build/act3.data.gz.part5~01",12845056]],"act3/Build/act3.data.gz.part6":[[20,"act3/Build/act3.data.gz.part6~00",12845056],[20,"act3/Build/act3.data.gz.part6~01",12845056]],"act3/Build/act3.data.gz.part7":[[21,"act3/Build/act3.data.gz.part7~00",12845056],[21,"act3/Build/act3.data.gz.part7~01",12845056]],"act3/Build/act3.data.gz.part8":[[21,"act3/Build/act3.data.gz.part8~00",12845056],[22,"act3/Build/act3.data.gz.part8~01",12845056]],"act3/Build/act3.data.gz.part9":[[22,"act3/Build/act3.data.gz.part9~00",12845056],[22,"act3/Build/act3.data.gz.part9~01",12845056]],"act3/Build/act3.loader.js":0,"act3/Build/chunks.json":0,"act3/index.html":0,"assets/VCR_OSD_MONO.ttf":0,"assets/chapters.js":0,"assets/fflate.min.js":0,"assets/gdrive-sync.js":0,"assets/lzma_worker.min.js":0,"assets/runtime-5341e7b5c207ee68.pak.gz":23,"assets/runtime-8655313e9a231e60.pak.gz":23,"assets/runtime-fe6f01ecd6612c6c.pak.gz":24,"assets/splashscreen.webm":1,"chapters.json":0,"index.html":0,"prelude/Build/chunks.json":0,"prelude/Build/prelude.data.gz.part0":[[24,"prelude/Build/prelude.data.gz.part0~00",12845056],[24,"prelude/Build/prelude.data.gz.part0~01",12845056]],"prelude/Build/prelude.data.gz.part1":[[25,"prelude/Build/prelude.data.gz.part1~00",12845056],[25,"prelude/Build/prelude.data.gz.part1~01",12845056]],"prelude/Build/prelude.data.gz.part2":[[25,"prelude/Build/prelude.data.gz.part2~00",12845056],[26,"prelude/Build/prelude.data.gz.part2~01",12845056]],"prelude/Build/prelude.data.gz.part3":[[26,"prelude/Build/prelude.data.gz.part3~00",12845056],[26,"prelude/Build/prelude.data.gz.part3~01",12845056]],"prelude/Build/prelude.data.gz.part4":[[27,"prelude/Build/prelude.data.gz.part4~00",12845056],[27,"prelude/Build/prelude.data.gz.part4~01",12845056]],"prelude/Build/prelude.data.gz.part5":23,"prelude/Build/prelude.loader.js":0,"prelude/index.html":0,"privacy-policy.html":0,"secrets/Build/chunks.json":0,"secrets/Build/secrets.data.gz.part0":[[27,"secrets/Build/secrets.data.gz.part0~00",12845056],[28,"secrets/Build/secrets.data.gz.part0~01",12845056]],"secrets/Build/secrets.data.gz.part1":[[28,"secrets/Build/secrets.data.gz.part1~00",12845056],[28,"secrets/Build/secrets.data.gz.part1~01",12845056]],"secrets/Build/secrets.data.gz.part10":[[29,"secrets/Build/secrets.data.gz.part10~00",12845056],[29,"secrets/Build/secrets.data.gz.part10~01",12845056]],"secrets/Build/secrets.data.gz.part11":[[29,"secrets/Build/secrets.data.gz.part11~00",12845056],[30,"secrets/Build/secrets.data.gz.part11~01",12845056]],"secrets/Build/secrets.data.gz.part12":[[30,"secrets/Build/secrets.data.gz.part12~00",12845056],[30,"secrets/Build/secrets.data.gz.part12~01",12845056]],"secrets/Build/secrets.data.gz.part13":[[31,"secrets/Build/secrets.data.gz.part13~00",11173592],[31,"secrets/Build/secrets.data.gz.part13~01",11173592]],"secrets/Build/secrets.data.gz.part2":[[31,"secrets/Build/secrets.data.gz.part2~00",12845056],[32,"secrets/Build/secrets.data.gz.part2~01",12845056]],"secrets/Build/secrets.data.gz.part3":[[32,"secrets/Build/secrets.data.gz.part3~00",12845056],[32,"secrets/Build/secrets.data.gz.part3~01",12845056]],"secrets/Build/secrets.data.gz.part4":[[33,"secrets/Build/secrets.data.gz.part4~00",12845056],[33,"secrets/Build/secrets.data.gz.part4~01",12845056]],"secrets/Build/secrets.data.gz.part5":[[33,"secrets/Build/secrets.data.gz.part5~00",12845056],[34,"secrets/Build/secrets.data.gz.part5~01",12845056]],"secrets/Build/secrets.data.gz.part6":[[34,"secrets/Build/secrets.data.gz.part6~00",12845056],[34,"secrets/Build/secrets.data.gz.part6~01",12845056]],"secrets/Build/secrets.data.gz.part7":[[35,"secrets/Build/secrets.data.gz.part7~00",12845056],[35,"secrets/Build/secrets.data.gz.part7~01",12845056]],"secrets/Build/secrets.data.gz.part8":[[35,"secrets/Build/secrets.data.gz.part8~00",12845056],[36,"secrets/Build/secrets.data.gz.part8~01",12845056]],"secrets/Build/secrets.data.gz.part9":[[36,"secrets/Build/secrets.data.gz.part9~00",12845056],[36,"secrets/Build/secrets.data.gz.part9~01",12845056]],"secrets/Build/secrets.loader.js":0,"secrets/index.html":0,"sw.js":0,"tos.html":0},"gunzip":[]};

  var script = document.currentScript;
  var where = /^(.*?@)([^\/?#]+)\//.exec(script && script.src || '');
  if (!where) {
    console.error('[jsd] cannot tell which commit this page was loaded from');
    return;
  }
  var PREFIX = where[1];
  var HOME = where[2];
  // The page's own address (set by the host site). Code that resolves paths
  // against location.href or document.URL instead of <base> lands here.
  var ROOT = typeof window.__jsdRoot === 'string' ? window.__jsdRoot : null;
  // The page's folder inside the game, when the host could not put it in the
  // page's address (a site opened from a file cannot change it).
  var SUB = typeof window.__jsdSub === 'string' ? window.__jsdSub : '';
  var refs = M.refs.map(function (r) { return r || HOME; });
  var files = M.files;
  var gunzip = {};
  (M.gunzip || []).forEach(function (p) { gunzip[p] = true; });
  var own = Object.prototype.hasOwnProperty;
  var noop = function () {};

  function encodePath(p) {
    return p.split('/').map(encodeURIComponent).join('/');
  }

  function cdnUrl(shard, path) {
    return PREFIX + refs[shard] + '/' + encodePath(path);
  }

  function absolute(u) {
    try { return new URL(String(u), document.baseURI).href; } catch (e) { return null; }
  }

  // Path inside the game for a URL that points into this repo, else null.
  function gamePath(u) {
    var a = absolute(u);
    var p;
    if (!a) return null;
    if (a.indexOf(PREFIX) === 0) {
      var rest = a.slice(PREFIX.length);
      var slash = rest.indexOf('/');
      if (slash < 0) return null;
      p = rest.slice(slash + 1);
    } else if (ROOT && a.indexOf(ROOT) === 0) {
      p = SUB + a.slice(ROOT.length);
    } else {
      return null;
    }
    p = p.replace(/[?#].*$/, '');
    try { p = decodeURIComponent(p); } catch (e) {}
    if (p === '' || p.charAt(p.length - 1) === '/') p += 'index.html';
    return p;
  }

  function lookup(p) {
    return p !== null && own.call(files, p) ? files[p] : undefined;
  }

  // A single file in one shard that the browser can fetch as it is.
  function directUrl(p, e) {
    return typeof e === 'number' && !gunzip[p] ? cdnUrl(e, p) : null;
  }

  var TYPES = {
    wasm: 'application/wasm', js: 'text/javascript', mjs: 'text/javascript',
    json: 'application/json', html: 'text/html', css: 'text/css', txt: 'text/plain',
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif',
    svg: 'image/svg+xml', ico: 'image/x-icon', mp4: 'video/mp4', webm: 'video/webm',
    ogg: 'audio/ogg', mp3: 'audio/mpeg', wav: 'audio/wav', ttf: 'font/ttf', otf: 'font/otf',
    woff: 'font/woff', woff2: 'font/woff2', zip: 'application/zip'
  };

  function typeOf(p) {
    var ext = (/\.([a-z0-9]+)$/i.exec(p) || [])[1];
    return (ext && TYPES[ext.toLowerCase()]) || 'application/octet-stream';
  }

  var nativeFetch = window.fetch.bind(window);

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // jsDelivr sometimes fails the first request for a file it has not cached yet.
  function fetchPiece(url, tries) {
    return nativeFetch(url, { credentials: 'omit' }).then(function (r) {
      if (!r.ok && r.status !== 404 && tries > 1) {
        return wait(1500).then(function () { return fetchPiece(url, tries - 1); });
      }
      if (!r.ok) throw new Error('[jsd] ' + url + ': HTTP ' + r.status);
      return r;
    }, function (err) {
      if (tries > 1) return wait(1500).then(function () { return fetchPiece(url, tries - 1); });
      throw err;
    });
  }

  function piecesOf(p, e) {
    return typeof e === 'number' ? [[e, p]] : e;
  }

  // One Response for a file spread over one or more pieces. The next piece
  // starts downloading while the current one is being read.
  function joined(p, e, method, onProgress) {
    var pieces = piecesOf(p, e);
    var total = 0;
    var known = true;
    pieces.forEach(function (x) { if (typeof x[2] === 'number') total += x[2]; else known = false; });
    var headers = { 'Content-Type': typeOf(gunzip[p] ? p.replace(/\.gz$/i, '') : p) };
    if (known && !gunzip[p]) headers['Content-Length'] = String(total);
    if (method === 'HEAD') {
      return Promise.resolve(new Response(null, { status: 200, headers: headers }));
    }
    function open(i) { return fetchPiece(cdnUrl(pieces[i][0], pieces[i][1]), 3); }
    var loaded = 0;
    return open(0).then(function (first) {
      var reader = first.body.getReader();
      var nextIndex = 1;
      var next = pieces.length > 1 ? open(1) : null;
      if (next) next.catch(noop);
      var body = new ReadableStream({
        pull: function (ctl) {
          return reader.read().then(function step(chunk) {
            if (!chunk.done) {
              loaded += chunk.value.byteLength;
              if (onProgress) onProgress(loaded, known ? total : 0);
              ctl.enqueue(chunk.value);
              return;
            }
            if (nextIndex >= pieces.length) { ctl.close(); return; }
            return next.then(function (r) {
              nextIndex++;
              next = nextIndex < pieces.length ? open(nextIndex) : null;
              if (next) next.catch(noop);
              reader = r.body.getReader();
              return reader.read().then(step);
            });
          });
        },
        cancel: function (why) { return reader.cancel(why).catch(noop); }
      });
      var stream = gunzip[p] ? body.pipeThrough(new DecompressionStream('gzip')) : body;
      return new Response(stream, { status: 200, statusText: 'OK', headers: headers });
    });
  }

  var blobCache = {};
  function blobUrl(p, e, onProgress) {
    if (!blobCache[p]) {
      blobCache[p] = joined(p, e, 'GET', onProgress)
        .then(function (r) { return r.blob(); })
        .then(function (b) { return URL.createObjectURL(b); });
      blobCache[p].catch(function () { delete blobCache[p]; });
    }
    return blobCache[p];
  }

  /* ---- fetch ---- */
  window.fetch = function (input, init) {
    var isRequest = typeof Request !== 'undefined' && input instanceof Request;
    var url = isRequest ? input.url : String(input);
    var method = String((init && init.method) || (isRequest && input.method) || 'GET').toUpperCase();
    var p = method === 'GET' || method === 'HEAD' ? gamePath(url) : null;
    var e = lookup(p);
    if (e === undefined) return nativeFetch(input, init);
    var direct = directUrl(p, e);
    if (direct) {
      var o = {};
      for (var k in init || {}) o[k] = init[k];
      if (isRequest) {
        if (!o.headers) o.headers = input.headers;
        if (!o.signal) o.signal = input.signal;
        if (!o.cache) o.cache = input.cache;
      }
      o.method = method;
      o.mode = 'cors';
      o.credentials = 'omit';
      return nativeFetch(direct, o);
    }
    return joined(p, e, method);
  };

  /* ---- XMLHttpRequest ---- */
  var XHR = XMLHttpRequest.prototype;
  var xOpen = XHR.open, xSend = XHR.send, xHeader = XHR.setRequestHeader;

  XHR.open = function (method, url) {
    var args = Array.prototype.slice.call(arguments);
    this.__jsd = null;
    var p = /^(GET|HEAD)$/i.test(method) ? gamePath(url) : null;
    var e = lookup(p);
    if (e !== undefined) {
      var direct = directUrl(p, e);
      if (direct) args[1] = direct;
      else this.__jsd = { p: p, e: e, args: args, headers: [] };
    }
    return xOpen.apply(this, args);
  };

  XHR.setRequestHeader = function (name, value) {
    if (this.__jsd) this.__jsd.headers.push([name, value]);
    return xHeader.apply(this, arguments);
  };

  XHR.send = function (body) {
    var job = this.__jsd;
    if (!job) return xSend.apply(this, arguments);
    this.__jsd = null;
    var xhr = this;
    var fire = function (type, loaded, total) {
      try {
        xhr.dispatchEvent(new ProgressEvent(type, { lengthComputable: total > 0, loaded: loaded || 0, total: total || 0 }));
      } catch (e) {}
    };
    fire('loadstart', 0, 0);
    blobUrl(job.p, job.e, function (loaded, total) { fire('progress', loaded, total); }).then(function (u) {
      var args = job.args.slice();
      args[1] = u;
      args[2] = true;
      xOpen.apply(xhr, args);
      job.headers.forEach(function (h) { try { xHeader.call(xhr, h[0], h[1]); } catch (e) {} });
      xSend.call(xhr, body);
    }, function (err) {
      console.error(err);
      fire('error', 0, 0);
      fire('loadend', 0, 0);
    });
  };

  /* ---- src properties set from script ---- */
  function mapUrl(value, apply) {
    var p = gamePath(value);
    var e = lookup(p);
    if (e === undefined) return apply(value);
    var direct = directUrl(p, e);
    if (direct) return apply(direct);
    blobUrl(p, e).then(apply, function (err) { console.error(err); apply(value); });
  }

  function hookSrc(proto) {
    var d = proto && Object.getOwnPropertyDescriptor(proto, 'src');
    if (!d || !d.set) return;
    Object.defineProperty(proto, 'src', {
      configurable: true,
      enumerable: d.enumerable,
      get: d.get,
      set: function (v) {
        var el = this;
        mapUrl(v, function (u) { d.set.call(el, u); });
      }
    });
  }

  [window.HTMLMediaElement, window.HTMLSourceElement, window.HTMLScriptElement, window.HTMLImageElement]
    .forEach(function (C) { if (C) hookSrc(C.prototype); });

  var setAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    if (String(name).toLowerCase() === 'src' &&
        (this instanceof HTMLMediaElement || this instanceof HTMLSourceElement ||
         this instanceof HTMLScriptElement || this instanceof HTMLImageElement)) {
      this.src = value;
      return;
    }
    return setAttr.apply(this, arguments);
  };

  /* ---- workers: a worker script on another origin has to start from a blob ---- */
  if (window.Worker) {
    var NativeWorker = window.Worker;
    var Bridged = function (url, options) {
      var p = gamePath(url);
      if (p === null) return new NativeWorker(url, options);
      var e = lookup(p);
      var target = (e !== undefined && directUrl(p, e)) || absolute(url);
      var code = options && options.type === 'module'
        ? 'import ' + JSON.stringify(target) + ';'
        : 'importScripts(' + JSON.stringify(target) + ');';
      return new NativeWorker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), options);
    };
    Bridged.prototype = NativeWorker.prototype;
    window.Worker = Bridged;
  }

  /* ---- page navigation ---- */
  // The page itself lives on the host site, not on jsDelivr (which serves HTML
  // as plain text), so a link to another page of the game has to be loaded by
  // the bridge. The site provides __jsdOpen for that; on its own the bridge
  // rewrites the current document.
  var current = window.__jsdPage || absolute('index.html');

  function withBase(html, pageUrl) {
    var tag = '<base href="' + pageUrl.replace(/[^\/]*$/, '').replace(/"/g, '&quot;') + '">';
    return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, function (m) { return m + tag; }) : tag + html;
  }

  // Any URL of a game page -> the same page on the home commit.
  function pageUrl(url) {
    var p = gamePath(url);
    var u = new URL(absolute(url));
    return PREFIX + HOME + '/' + encodePath(p) + u.search + u.hash;
  }

  function openPage(url) {
    url = pageUrl(url);
    var host = null;
    try { host = window.parent !== window && window.parent.__jsdOpen; } catch (e) {}
    if (typeof host === 'function') { host(window, url); return; }
    var u = new URL(url);
    var page = u.href.replace(/[?#].*$/, '');
    window.fetch(page).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (html) {
      try {
        history.replaceState(null, '', new URL(u.search + u.hash, location.href).href);
      } catch (e) {}
      window.__jsdPage = url;
      current = url;
      document.open();
      document.write(withBase(html, page));
      document.close();
    }).catch(function (err) { console.error('[jsd] could not open ' + url, err); });
  }

  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest && ev.target.closest('a[href]');
    if (!a || ev.defaultPrevented || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    if (a.target && a.target !== '_self') return;
    if (a.hasAttribute('download')) return;
    var raw = a.getAttribute('href');
    if (raw.charAt(0) === '#') {
      // With <base> pointing elsewhere, "#x" would leave the page.
      ev.preventDefault();
      location.hash = raw;
      return;
    }
    if (gamePath(a.href) === null) return;
    ev.preventDefault();
    openPage(a.href);
  }, true);

  if (window.navigation && window.navigation.addEventListener) {
    window.navigation.addEventListener('navigate', function (ev) {
      if (!ev.cancelable || ev.defaultPrevented || ev.hashChange || ev.downloadRequest) return;
      if (ev.navigationType === 'traverse') return;
      if (ev.destination && ev.destination.sameDocument) return;
      if (ev.navigationType === 'reload') {
        ev.preventDefault();
        openPage(current);
        return;
      }
      var url = ev.destination && ev.destination.url;
      if (!url || gamePath(url) === null) return;
      ev.preventDefault();
      openPage(url);
    });
  }

  window.__jsdBridge = {
    prefix: PREFIX,
    home: HOME,
    path: gamePath,
    url: function (u) {
      var p = gamePath(u), e = lookup(p);
      return e === undefined ? u : directUrl(p, e);
    },
    open: openPage
  };
})();
