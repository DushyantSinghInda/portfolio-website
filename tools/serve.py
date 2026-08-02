#!/usr/bin/env python3
"""Local preview server that mimics production routing.

    python tools/serve.py          # http://localhost:8080

Why this exists instead of `npx wrangler dev`: `wrangler.jsonc` sets
`assets.directory` to the repo root, and Wrangler writes its scratch state into
`.wrangler/` *inside that same directory*. In dev mode its file watcher sees
those writes, reloads, writes again, and the server never stops reloading.
`.assetsignore` prevents those files being published but does not stop the
watcher. `wrangler deploy` is unaffected — only dev loops.

Plain `python -m http.server` is no good either: every internal link points at an
extensionless path like /projects/auditiq, which it 404s.

So this reproduces the three routing rules that actually matter:
  * /foo        -> serves foo.html
  * /foo.html   -> 308 redirect to /foo   (matches html_handling)
  * missing     -> 404.html with a real 404 status (matches not_found_handling)
"""
import http.server
import os
import posixpath
import socketserver
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def send_head(self):
        path = urllib.parse.urlparse(self.path).path

        # /foo.html -> /foo, the same 308 Cloudflare issues
        if path.endswith(".html") and not path.endswith("/index.html"):
            self.send_response(308)
            self.send_header("Location", path[: -len(".html")])
            self.end_headers()
            return None

        local = self.translate_path(self.path)

        # extensionless -> .html
        if not os.path.exists(local) and not path.endswith("/"):
            if os.path.isfile(local + ".html"):
                self.path = path + ".html"
                return super().send_head()

        if not os.path.exists(local) or (os.path.isdir(local) and not os.path.isfile(
                os.path.join(local, "index.html"))):
            return self.send_404()

        return super().send_head()

    def send_404(self):
        body = open(os.path.join(ROOT, "404.html"), "rb").read()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        return __import__("io").BytesIO(body)

    def log_message(self, fmt, *args):
        sys.stderr.write("  %s\n" % (fmt % args))


class Server(socketserver.TCPServer):
    allow_reuse_address = True


if __name__ == "__main__":
    with Server(("127.0.0.1", PORT), Handler) as httpd:
        print(f"Serving {ROOT}\n  http://localhost:{PORT}\nCtrl-C to stop.\n")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nstopped")
