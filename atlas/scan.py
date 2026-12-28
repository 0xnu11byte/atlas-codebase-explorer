"""Index Python modules without executing any project code."""
import ast
import os
import tokenize
from pathlib import Path

SKIP = {"build", "dist", "venv", "__pycache__", "node_modules"}


def sources(root):
    for base, dirs, names in os.walk(root):
        dirs[:] = sorted(d for d in dirs if not d.startswith(".") and d not in SKIP)
        for name in sorted(names):
            path = Path(base, name)
            if name.endswith(".py") and not path.is_symlink() and path.is_file():
                yield path


def module_name(path):
    parts = list(path.with_suffix("").parts)
    if parts[0] == "src" and len(parts) > 1:
        parts.pop(0)
    if parts[-1] == "__init__":
        parts.pop()
    return ".".join(parts)


def imports(tree, package):
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                yield alias.name, ""
        elif isinstance(node, ast.ImportFrom):
            prefix = []
            if node.level:
                if node.level > len(package):
                    continue
                prefix = package[:len(package) + 1 - node.level]
            base = ".".join(prefix + ([node.module] if node.module else []))
            for alias in node.names:
                yield base + "." + alias.name, base


def project(root, *, include_source=False):
    files, pending, errors = [], [], []
    for path in sources(root):
        relative = path.relative_to(root)
        try:
            with tokenize.open(path) as stream:
                source = stream.read()
            tree = ast.parse(source)
        except (OSError, SyntaxError, ValueError, LookupError, RecursionError) as exc:
            errors.append(f"{relative} — {type(exc).__name__}")
            continue
        name = module_name(relative)
        package = name.split(".") if name else []
        if path.name != "__init__.py":
            package = package[:-1]
        pending.append(list(imports(tree, package)))
        files.append(dict(path=relative.as_posix(), module=name,
                          lines=len(source.splitlines()), doc=ast.get_docstring(tree) or "",
                          symbols=[n.name for n in tree.body if isinstance(
                              n, (ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef))]))
        if include_source:
            files[-1]["source"] = source
    modules = {f["module"]: i for i, f in enumerate(files) if f["module"]}
    for i, refs in enumerate(pending):
        targets = {modules.get(full, modules.get(base)) for full, base in refs}
        files[i]["deps"] = sorted(targets - {None, i})
    return dict(name=root.name, files=files, errors=errors)
