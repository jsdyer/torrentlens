"""Exercise Torrent Lens at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None)
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.route("**/assets/tool-metrics.js", lambda route: route.fulfill(status=200, content_type="text/javascript", body=""))
                page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/")
                with page.expect_file_chooser() as chooser:
                    page.click("#pick-file")
                assert chooser.value.element.get_attribute("id") == "file"
                page.click('a[href="#magnet"]')
                assert page.evaluate("document.activeElement.id") == "magnet"
                page.locator("#demo").click()
                page.wait_for_function("document.querySelector('#name').textContent === 'readme.txt'")
                assert page.locator("#size").inner_text() == "1 KiB"
                assert page.locator("#file-list tr").count() == 1
                assert "example.org" in page.locator("#trackers").inner_text()
                page.locator("#filter").fill("missing")
                assert "No matching files" in page.locator("#file-list").inner_text()
                page.locator("#filter").fill("")
                with page.expect_download() as downloaded:
                    page.locator("#download").click()
                assert downloaded.value.suggested_filename == "torrentlens-report.json"
                page.locator("#magnet").fill('magnet:?xt=urn:btih:' + 'a'*40 + '&dn=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E')
                page.locator("#inspect").click()
                page.wait_for_function("document.querySelector('#format').textContent === 'V1 magnet'")
                assert "<img" in page.locator("#name").inner_text()
                assert page.locator("img").count() == 0
                assert page.locator("#files-section").is_hidden()
                assert page.locator("#count").inner_text() == "Unknown"
                page.locator("#magnet").fill("magnet:?xt=urn:btih:bad")
                page.locator("#inspect").click()
                page.wait_for_function("document.querySelector('#status').classList.contains('error')")
                assert page.locator("#results").is_hidden()
                page.locator("#clear").click()
                assert page.locator("#magnet").input_value() == ""
                page.locator("#demo").click()
                page.wait_for_function("document.querySelector('#name').textContent === 'readme.txt' && !document.querySelector('#results').hidden")
                page.screenshot(path=str(screenshots / "desktop.png"), full_page=True)
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"), full_page=True)
                from playwright.sync_api import expect
                outbound = []
                page.on("request", lambda r: outbound.append(r.url) if r.url.startswith(("http://", "https://")) and not r.url.startswith("http://127.0.0.1:") else None)
                for width in (320, 1280):
                    page.set_viewport_size({"width":width,"height":890})
                    page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/?parcel=eatons.count#parcel")
                    expect(page.locator('#parcel-ratio')).to_contain_text('6.6×')
                    expect(page.locator('#parcel-scan-size')).to_have_text('990.3 MB')
                    page.select_option('#parcel-edition','anne')
                    expect(page.locator('#parcel-ratio')).to_contain_text('10.7×')
                    page.click('#parcel-open')
                    expect(page.locator('#parcel-title')).to_have_text('Anne of Green Gables')
                    assert page.locator('#parcel-check').evaluate('e=>e.open')
                    page.reload()
                    expect(page.locator('#parcel-edition')).to_have_value('anne')
                    page.click('#parcel-check summary')
                    page.select_option('#parcel-edition','eatons')
                    expect(page.locator('#parcel-number')).to_have_text('50%')
                    page.click('#parcel-bytes')
                    expect(page.locator('#parcel-number')).to_have_text('2%')
                    assert '11,532,609' in page.inner_text('#parcel-compare')
                    page.goto(page.locator('#parcel-link').evaluate('a=>a.href'))
                    page.reload()
                    expect(page.locator('#parcel-bytes')).to_have_attribute('aria-pressed','true')
                    page.click('#parcel-slots summary')
                    page.select_option('#parcel-pair','4')
                    assert '2,016,636' in page.inner_text('#parcel-piece')
                    page.click('#parcel-check summary')
                    assert page.locator('#parcel-rows tr').count()==42
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    page.locator('#parcel-books button').nth(1).click()
                    assert page.locator('#parcel-slots').is_hidden()
                    assert page.locator('#parcel-rows tr').count()==23
                    assert '25,904,633' in page.inner_text('#parcel-rows')
                    assert 'anneofgreengable00mont_11' in page.inner_text('#parcel-proof')
                    page.locator('#parcel-books button').nth(2).click()
                    assert page.locator('#parcel-rows tr').count()==22
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                assert not outbound, outbound
                assert not errors, errors
                browser.close()
            print("Browser checks passed: local worker, exact demo, magnet errors, inert markup, report download and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
