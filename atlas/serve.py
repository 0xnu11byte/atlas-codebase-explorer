"""Loopback-only Atlas launcher."""
import json
import webbrowser
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from . import importer, render


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, body, kind="text/plain"):
        data = body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", kind + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    @property
    def host(self):
        return f"127.0.0.1:{self.server.server_port}"

    def do_GET(self):
        if self.headers.get("Host") != self.host or self.path != "/":
            return self.reply(404, "Not found")
        self.reply(200, Path(__file__).with_name("open.htm").read_text(encoding="utf-8"), "text/html")

    def do_POST(self):
        if (self.path != "/analyze" or self.headers.get("Host") != self.host
                or self.headers.get("Origin") != "http://" + self.host
                or self.headers.get_content_type() != "application/json"):
            return self.reply(403, "Open Atlas using its local launch URL.")
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 20 * importer.MB:
                return self.reply(413, "Select a smaller folder.")
            payload = json.loads(self.rfile.read(size))
            data = importer.load(payload)
            report = render.page(data)
        except ValueError as exc:
            return self.reply(400, str(exc))
        except (TypeError, KeyError, AttributeError, zipfile.BadZipFile, RuntimeError, OSError):
            return self.reply(400, "Cannot read this repository. Try a local folder.")
        self.reply(200, report, "text/html")


def run():
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Open {url}  |  Press Ctrl+C to stop Atlas.", flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
