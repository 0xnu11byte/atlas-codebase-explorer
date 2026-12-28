import argparse
from pathlib import Path

from . import scan, render


def main():
    parser = argparse.ArgumentParser(description="Build an offline Python dependency map")
    parser.add_argument("root", type=Path, nargs="?", default=Path.cwd())
    parser.add_argument("-o", "--output", type=Path, default=Path("atlas.html"))
    args = parser.parse_args()
    if not args.root.is_dir():
        parser.error("expected a project directory")
    with args.output.open("x", encoding="utf-8") as report:
        report.write(render.page(scan.project(args.root.resolve())))
    print(f"Open {args.output.resolve()}")


if __name__ == "__main__":
    main()
