import argparse
from pathlib import Path

from . import scan, render


def main():
    parser = argparse.ArgumentParser(description="Build an offline Python dependency map")
    parser.add_argument("root", type=Path, nargs="?", default=Path.cwd())
    parser.add_argument("-o", "--output", type=Path, default=Path("atlas.html"))
    parser.add_argument("--include-source", action="store_true",
                        help="Embed source code in report. Review before sharing.")
    parser.add_argument("--serve", action="store_true", help="Launch the local repository picker")
    args = parser.parse_args()
    if args.serve:
        from .serve import run
        return run()
    if not args.root.is_dir():
        parser.error("expected a project directory")
    data = scan.project(args.root.resolve(), include_source=args.include_source)
    try:
        with args.output.open("x", encoding="utf-8") as report:
            report.write(render.page(data))
    except OSError as exc:
        parser.error(str(exc))
    print(f"Open {args.output.resolve()}")


if __name__ == "__main__":
    main()
