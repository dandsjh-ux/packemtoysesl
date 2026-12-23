# Local test server with caching off (so edited files always reload). Usage: python tools/serve.py [port]
import sys, os, http.server, functools
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def log_message(self, *a): pass
class S(http.server.ThreadingHTTPServer): request_queue_size = 128
H.extensions_map.update({'.webp': 'image/webp', '.mjs': 'text/javascript', '.js': 'text/javascript'})
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8811
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
S(('127.0.0.1', port), functools.partial(H, directory=root)).serve_forever()
