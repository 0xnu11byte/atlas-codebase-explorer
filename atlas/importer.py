"""Read selected Python files without extracting archives or running repository code."""
import base64
import io
import re
import stat
import zipfile
from pathlib import PurePosixPath
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, build_opener

from . import scan

MB = 1024 * 1024
MAX_FILES = 1500
MAX_SOURCE = 12 * MB
MAX_ARCHIVE = 32 * MB


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def github_url(link):
    match = re.fullmatch(r"https://github\.com/([a-zA-Z0-9-]+)/([a-zA-Z0-9._-]+)/?", link.strip())
    if not match:
        raise ValueError("Use a public repository URL like https://github.com/owner/repo")
    owner, repo = match.groups()
    repo = repo.removesuffix(".git")
    if not repo.strip("."):
        raise ValueError("Missing repository name.")
    return owner + "/" + repo


def fetch(name):
    url = f"https://codeload.github.com/{name}/zip/HEAD"
    try:
        with build_opener(NoRedirect).open(url, timeout=25) as response:
            data = response.read(MAX_ARCHIVE + 1)
    except (HTTPError, URLError, OSError) as exc:
        raise ValueError("Download failed. Check the public GitHub URL or choose a local folder.") from exc
    if len(data) > MAX_ARCHIVE:
        raise ValueError("Archive exceeds 32 MiB. Choose a local subfolder instead.")
    return data


def collect(name, entries, include_source):
    selected = {}
    total = 0
    for path, read in entries:
        parts = path.split("/")
        if any(p in ("", ".", "..") or "\\" in p for p in parts):
            raise ValueError("Invalid repository path.")
        if not path.endswith(".py") or any(p.startswith(".") or p in scan.SKIP for p in parts[:-1]):
            continue
        if len(selected) >= MAX_FILES:
            raise ValueError("Over 1,500 Python files. Choose a smaller folder.")
        raw = read()
        total += len(raw)
        if len(raw) > MB or total > MAX_SOURCE:
            raise ValueError("Limit exceeded. Use up to 1 MiB per Python file and 12 MiB total.")
        selected[PurePosixPath(path)] = raw
    if not selected:
        raise ValueError("No Python files found. Choose a repository containing .py files.")
    entries = ((path, lambda data=data: data) for path, data in sorted(selected.items()))
    return scan.analyze(name, entries, include_source=include_source)


def from_zip(name, data, include_source=False):
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        def entries():
            for item in archive.infolist():
                if item.is_dir() or stat.S_ISLNK(item.external_attr >> 16):
                    continue
                _, sep, path = item.filename.partition("/")
                if sep:
                    def read(member=item):
                        with archive.open(member) as stream:
                            return stream.read(MB + 1)
                    yield path, read
        return collect(name, entries(), include_source)


def load(payload):
    include = payload.get("source") is True
    if "url" in payload:
        name = github_url(payload["url"])
        return from_zip(name, fetch(name), include)
    def entries():
        for path, data in payload["files"]:
            yield path, lambda encoded=data: base64.b64decode(encoded, validate=True)
    return collect(payload["name"], entries(), include)
