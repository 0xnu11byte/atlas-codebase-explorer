"""Capture the sample report and verify dragging in a real browser."""
from pathlib import Path
from playwright.sync_api import sync_playwright

output = Path("docs/images")
output.mkdir(parents=True, exist_ok=True)
errors = []
with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    page = browser.new_page(viewport={"width": 1440, "height": 860})
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(Path("demo.html").resolve().as_uri())
    node = page.locator('[data-i="0"]')
    node.wait_for()
    page.screenshot(path=output / "overview.png")
    box = node.bounding_box()
    x, y = box["x"] + 40, box["y"] + 20
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + 30, y - 45, steps=8)
    page.mouse.up()
    assert abs(node.bounding_box()["x"] - box["x"] - 30) < 2
    page.click("#reset")
    page.locator("nav button", has_text="reports.py").click()
    page.select_option("#filter", "near")
    assert page.locator("[data-i]").count() == 4
    page.screenshot(path=output / "neighbors.png")
    page.locator("aside button", has_text="View source").click()
    assert page.locator("#reader").is_visible()
    assert not errors, errors
    browser.close()
