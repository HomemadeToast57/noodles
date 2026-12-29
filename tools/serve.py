"""Loopback-only development server for a public catalog, for cross-origin tests."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
import sys, re
class Public(SimpleHTTPRequestHandler):
 def do_GET(self):
  # Emulate a static host that supports single ranges for gallery previews.
  match=re.fullmatch(r'bytes=([0-9]{1,10})-([0-9]{1,10})',self.headers.get('Range',''))
  if match:
   file=Path(self.translate_path(self.path))
   start,end=map(int,match.groups())
   if file.suffix=='.noodle' and file.is_file() and 0<=start<=end<file.stat().st_size<=2_000_000:
    with file.open('rb') as stream:
     stream.seek(start)
     data=stream.read(end-start+1)
    self.send_response(206)
    self.send_header('Content-Type','application/octet-stream')
    self.send_header('Content-Range',f'bytes {start}-{end}/{file.stat().st_size}')
    self.send_header('Content-Length',str(len(data)))
    self.end_headers()
    self.wfile.write(data)
    return
  super().do_GET()
 def end_headers(self):
  self.send_header('Access-Control-Allow-Origin','*')
  self.send_header('Cache-Control','no-cache')
  super().end_headers()
if __name__=='__main__':
 root=Path(sys.argv[1] if len(sys.argv)>1 else 'web/libraries/community').resolve(strict=True)
 port=int(sys.argv[2]) if len(sys.argv)>2 else 8091
 page='gallery.html' if (root/'gallery.html').is_file() else 'index.json'
 if not (root/page).is_file():sys.exit('Pass the web or library directory')
 print(f'http://127.0.0.1:{port}/{page}')
 ThreadingHTTPServer(('127.0.0.1',port),partial(Public,directory=str(root))).serve_forever()
