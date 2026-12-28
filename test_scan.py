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
