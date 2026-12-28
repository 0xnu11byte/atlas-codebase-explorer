# Atlas

Run `python -m atlas path/to/project` from this directory with Python 3.10+. Open atlas.html locally.

## Quick start

From the repository root, no packages or server needed:

    python -m atlas examples/bookstore -o demo.html
    python -m unittest

Open demo.html in a modern browser. Arrows point from a file to its local imports.
Select a file to inspect callers, dependencies, module documentation and top-level
classes and functions. Search by path or symbol. Zoom and scroll for larger graphs.

Run again with a fresh output filename after changes. Reports contain paths,
symbols and docstrings, so review them before sharing.

## Scope

Designed for small Python projects. Point Atlas at the directory containing
your packages. A leading src/ is also recognized. Skips hidden directories,
common build and dependency folders, and symlinks. Only statically identifiable
local imports are shown. Dynamic imports, ambiguous module names, conditional
execution and custom import paths may give incomplete or extra edges.
Large graphs and cycles can have overlapping connectors.

## Contributing

Add a failing example in test_scan.py for resolver changes. Keep the generated
HTML offline and use textContent for all repository-derived strings.
