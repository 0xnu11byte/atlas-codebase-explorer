# Atlas

Explore Python imports in one offline HTML file. Atlas parses the project without running its code.
Requires Python 3.10+ to generate a report and a modern browser to view it.

![Bookstore dependency graph with api.py and its imports highlighted](docs/images/overview.png)

The bookstore example has eight files and ten local imports. Follow the purple arrows from
`api.py` to `catalog.py` and `orders.py`.

## Quick start

From the repository root, no packages or server needed:

    python -m atlas examples/bookstore --include-source -o demo.html
    python -m unittest

Open demo.html in a modern browser. Arrows point from a file to its local imports.
Select a file to inspect callers, dependencies, module documentation and top-level
classes and functions. Search by path or symbol. Zoom and scroll for larger graphs.

For your own project, run `python -m atlas path/to/project -o map.html`.
Only use `--include-source` if you want the report to contain the entire parsed source.

## Explore a file

![Direct callers and dependencies of reports.py](docs/images/neighbors.png)

Select `reports.py` and choose **Neighbors** to isolate its direct connections.
The images above are rendered graph exports from the sample report.

| Control | Action |
| --- | --- |
| Drag a card | Move one file and update its arrows |
| Drag the background | Pan the map |
| Scroll or use + and − | Zoom |
| F or Fit | Frame the visible graph |
| / | Search paths and top-level symbols |
| Cycles | Show modules in circular import groups |
| Layered or Circular | Rearrange every node |
| Reset | Discard custom positions for the current layout |
| Export SVG | Save the visible graph as a vector image |

Positions are remembered when the browser permits local storage.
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

## Checks and screenshots

After generating demo.html with source included, run `node graph.test.cjs`
and `node ui.test.cjs demo.html` with Node 22+. For full browser screenshots,
run these commands from the repository root in a development virtual environment.

    python -m pip install playwright
    python -m playwright install chromium
    python tools/screenshots.py

The script replaces the two README images with full-window Chromium captures.
Review and commit docs/images to publish them. The Atlas checks workflow also
uploads the captures as the atlas-screenshots artifact without changing your branch.
