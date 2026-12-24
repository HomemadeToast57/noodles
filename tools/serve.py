"""Loopback-only development server for a public catalog, for cross-origin tests."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
import sys
class Public(SimpleHTTPRequestHandler):
 def end_headers(self):
  self.send_header('Access-Control-Allow-Origin','*')
  self.send_header('Cache-Control','no-cache')
  super().end_headers()
if __name__=='__main__':
 root=Path(sys.argv[1] if len(sys.argv)>1 else 'repository').resolve(strict=True)
 if not (root/'index.json').is_file():sys.exit('Pass the directory containing index.json')
 print('http://127.0.0.1:8091/index.json')
 ThreadingHTTPServer(('127.0.0.1',8091),partial(Public,directory=str(root))).serve_forever()
