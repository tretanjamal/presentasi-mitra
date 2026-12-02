/* Server statis kecil untuk menguji presentasi lewat http (mendukung Range agar video bisa digeser).
   Akar = folder gim, sehingga /presentasi-mitra/ dan gim (/index.html) sama-sama tersedia.
   Pakai: node presentasi-mitra/tools/serve.js [port]   lalu buka http://localhost:8780/presentasi-mitra/ */
var http = require('http'), fs = require('fs'), path = require('path');
var root = path.resolve(__dirname, '..', '..'), port = +process.argv[2] || 8780;
var TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.glb': 'model/gltf-binary',
  '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon', '.pdf': 'application/pdf' };
http.createServer(function (req, res) {
  var p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  var f = path.join(root, p);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.stat(f, function (err, st) {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('404'); }
    var type = TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream';
    var range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    var head = { 'Content-Type': type, 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes' };
    if (range) {
      var a = range[1] ? +range[1] : 0, b = range[2] ? +range[2] : st.size - 1;
      if (a >= st.size || b >= st.size || a > b) { res.writeHead(416, { 'Content-Range': 'bytes */' + st.size }); return res.end(); }
      head['Content-Range'] = 'bytes ' + a + '-' + b + '/' + st.size;
      head['Content-Length'] = b - a + 1;
      res.writeHead(206, head);
      fs.createReadStream(f, { start: a, end: b }).pipe(res);
    } else {
      head['Content-Length'] = st.size;
      res.writeHead(200, head);
      fs.createReadStream(f).pipe(res);
    }
  });
}).listen(port, '127.0.0.1', function () { console.log('http://localhost:' + port + '/presentasi-mitra/'); });
