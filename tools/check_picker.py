"""End-to-end local picker check for Chromium CI."""
import threading
from pathlib import Path
from http.server import ThreadingHTTPServer

from playwright.sync_api import sync_playwright

from atlas.serve import Handler

with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch()
    page = browser.new_page()
    page.goto(f"http://127.0.0.1:{server.server_port}/")
    page.set_input_files("#folder", str(Path("examples/bookstore").resolve()))
    page.check("#source")
    page.click("#go")
    frame = page.frame_locator("#report")
    frame.locator("[data-i='0']").wait_for()
    assert frame.locator("[data-i]").count() == 8
    with page.expect_download() as download:
        page.click("#download")
    assert "def checkout" in download.value.path().read_text(encoding="utf-8")
    page.click("#back")
    page.fill("#link", "https://example.com/a/b")
    page.click("#go")
    page.get_by_text("Use a public repository URL", exact=False).wait_for()
    browser.close()
    server.shutdown()
