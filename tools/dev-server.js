/* Tiny static file server for local testing:
     "...\node.exe" tools/dev-server.js [port]
   then open http://127.0.0.1:8014/ in a browser. No dependencies, no build step;
   it exists only so relative <script src="js/..."> paths resolve the same way
   they will when the app is hosted for real. */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.argv[2] || 8014);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); }
  catch (err) { res.writeHead(400); res.end('bad url'); return; }
  const file = path.join(ROOT, url === '/' ? 'index.html' : url);
  /* Anything outside the project folder is refused. */
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end('no'); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found: ' + url); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, '127.0.0.1', () => console.log('serving ' + ROOT + ' on http://127.0.0.1:' + PORT + '/'));
