import base64
import io
import json
import threading
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from atlas import importer, serve


class ImportTests(unittest.TestCase):
    def test_url(self):
        self.assertEqual(importer.github_url("https://github.com/org/code.git/"), "org/code")
        for url in ("http://localhost/foo", "https://github.com.evil.org/a/b",
                    "https://github.com/a/..", "https://github.com/a/b/tree/main"):
            with self.assertRaises(ValueError):
                importer.github_url(url)

    def test_snapshot(self):
        archive = io.BytesIO()
        with zipfile.ZipFile(archive, "w") as z:
            z.writestr("repo-HEAD/main.py", "import utils")
            z.writestr("repo-HEAD/utils.py", "def ok(): pass")
            z.writestr("repo-HEAD/.venv/private.py", "raise Exception")
            z.writestr("repo-HEAD/file.md", "ignored")
        with patch("atlas.importer.fetch", return_value=archive.getvalue()) as fetch:
            data = importer.load({"url": "https://github.com/org/code"})
        fetch.assert_called_once_with("org/code")
        self.assertEqual(len(data["files"]), 2)
        self.assertEqual(data["files"][0]["deps"], [1])
        self.assertNotIn("source", data["files"][0])

    def test_reject_paths_and_size(self):
        for path, raw in [("../x.py", b""), ("a.py", b"x" * (importer.MB+1)), ("a.txt", b"")]:
            with self.assertRaises(ValueError):
                importer.collect("repo", [(path, lambda: raw)], False)

    def test_local_server(self):
        with serve.ThreadingHTTPServer(("127.0.0.1", 0), serve.Handler) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                origin = f"http://127.0.0.1:{server.server_port}"
                with urlopen(origin) as response:
                    self.assertIn(b"webkitdirectory", response.read())
                files = [[p.name, base64.b64encode(p.read_bytes()).decode()]
                         for p in Path("examples/bookstore").glob("*.py")]
                payload = json.dumps(dict(name="local", files=files, source=True)).encode()
                req = Request(origin + "/analyze", payload, {"Content-Type": "application/json"})
                with self.assertRaises(HTTPError) as error:
                    urlopen(req)
                self.assertEqual(error.exception.code, 403)
                req.add_header("Origin", origin)
                with urlopen(req) as response:
                    self.assertIn(b"def checkout", response.read())
            finally:
                server.shutdown()
                thread.join()
