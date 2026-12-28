import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from atlas.scan import project


class ScanTests(unittest.TestCase):
    def test_local_edges(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            pkg = root / "src/pkg"
            pkg.mkdir(parents=True)
            (pkg / "a.py").write_text("from . import b\nimport pkg.b, os\nraise Exception")
            (pkg / "b.py").write_text("class B: pass")
            (pkg / "bad.py").write_text("def")
            result = project(root)
            self.assertEqual(len(result["errors"]), 1)
            a, b = result["files"]
            self.assertEqual(a["deps"], [1])
            self.assertEqual(b["symbols"], ["B"])

    def test_report_escapes_embedded_markup(self):
        from atlas.render import page
        html = page(dict(name="</script><script>", files=[], errors=[]))
        self.assertEqual(html.count("</script>"), 1)

    def test_example(self):
        data = project(Path(__file__).parent / "examples/bookstore")
        self.assertEqual(len(data["files"]), 8)
        self.assertEqual(sum(len(f["deps"]) for f in data["files"]), 10)

    def test_source_is_opt_in(self):
        root = Path(__file__).parent / "examples/bookstore"
        self.assertNotIn("source", project(root)["files"][0])
        self.assertIn("def browse", project(root, include_source=True)["files"][0]["source"])
