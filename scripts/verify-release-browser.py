"""Exercise an already-running local WIZL production build. No live AI calls."""
import argparse
import json
import socket
from pathlib import Path
from tempfile import TemporaryDirectory
from time import monotonic
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
PLACE = "Corner House QA"
NOTE = "Release check: citrus peel"
CUSTOM = "WIZL QA Unlisted"


def verify(browser, base, locale, viewport, backup, pictures):
    labels = json.loads((ROOT / "messages" / f"{locale}.json").read_text(encoding="utf-8"))
    origin = urlsplit(base)
    failures, ai, pending = [], [], {}

    def intercept(route):
        url = urlsplit(route.request.url)
        if (url.scheme, url.netloc) != (origin.scheme, origin.netloc):
            route.abort()
        elif url.path in {"/api/scan", "/api/chat"}:
            ai.append(url.path)
            pending[url.path] = route
        else:
            route.continue_()

    def fresh(path):
        mobile = viewport["width"] < 600
        context = browser.new_context(viewport=viewport, is_mobile=mobile, has_touch=mobile,
                                      locale=locale, service_workers="block", accept_downloads=True,
                                      reduced_motion="reduce" if mobile else "no-preference")
        context.route("**/*", intercept)
        page = context.new_page()
        page.on("pageerror", lambda error: failures.append(str(error)))
        page.goto(f"{base}/{locale}{path}")
        page.get_by_role("button", name=labels["age"]["yes"], exact=True).click()
        return context, page

    def no_overflow(page):
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), page.url

    def scene(page, frame, endpoint=None):
        panel = page.locator(f'[data-frame="{frame}"]')
        expect(panel).to_be_visible()
        art = panel.locator("img")
        art.evaluate("(img) => img.decode()")
        assert art.evaluate("(img) => img.naturalWidth >= 600")
        no_overflow(page)
        if endpoint:
            expect(panel.get_by_role("status")).to_be_visible()
            if viewport["width"] < 600:
                assert panel.locator('[aria-hidden="true"]').last.evaluate(
                    "(el) => getComputedStyle(el, '::before').animationName") == "none"
        if pictures:
            panel.screenshot(path=pictures / f"{locale}-{frame}.png")
        if endpoint:
            # A name search shows the scene while the local Book is still loading.
            deadline = monotonic() + 15
            while endpoint not in pending and monotonic() < deadline:
                page.wait_for_timeout(25)
            assert endpoint in pending, f"No mocked request received for {endpoint}"
            pending.pop(endpoint).fulfill(status=503, content_type="application/json", body='{"error":"unavailable"}')

    def transfer(page):
        page.locator("input[type=file]").set_input_files(backup)
        expect(page.get_by_role("button", name=labels["transfer"]["confirm"])).to_be_visible()

    check = labels["checkin"]
    context, page = fresh("")
    page.get_by_role("searchbox").fill("Gelato")
    page.get_by_role("button", name=labels["scan"]["searchButton"], exact=True).click()
    page.locator(f'a[href="/{locale}/strains/gelato"]').click()
    expect(page).to_have_url(f"{base}/{locale}/strains/gelato")
    expect(page.get_by_role("heading", level=1, name="Gelato", exact=True)).to_be_visible()
    page.get_by_role("link", name=labels["strains"]["rateIt"], exact=True).click()
    page.get_by_role("button", name=check["rating"].format(rating=4), exact=True).click()
    page.get_by_placeholder(check["notePlaceholder"]).fill(NOTE)
    page.get_by_label(check["place"], exact=True).fill(PLACE)
    page.get_by_role("button", name=check["checkIn"], exact=True).click()
    expect(page.get_by_role("heading", name=check["logged"])).to_be_visible()
    scene(page, "moonrise")
    page.get_by_role("link", name=check["journal"], exact=True).click()
    expect(page).to_have_url(f"{base}/{locale}/profile")
    expect(page.get_by_role("article").filter(has_text=NOTE)).to_have_count(1)
    page.reload()
    page.get_by_label(check["findNote"]).fill(PLACE)
    note = page.get_by_role("article").filter(has_text=NOTE)
    expect(note).to_have_count(1)
    note.get_by_role("link", name="Gelato", exact=True).click()
    expect(page).to_have_url(f"{base}/{locale}/strains/gelato")
    expect(page.get_by_role("article").filter(has_text=NOTE)).to_be_visible()
    page.go_back()
    expect(page).to_have_url(f"{base}/{locale}/profile")
    no_overflow(page)
    page.get_by_role("link", name=labels["profile"]["atlas"], exact=True).click()
    page.locator("summary").filter(has_text=PLACE).click()
    expect(page.get_by_text(NOTE, exact=True)).to_be_visible()
    expect(page.get_by_role("link", name="Gelato", exact=True)).to_have_attribute("href", f"/{locale}/strains/gelato")
    assert not ai, "A catalog check-in should not call AI"

    page.goto(f"{base}/{locale}")
    question = "Which notes belong in my journal?"
    page.get_by_role("textbox").fill(question)
    page.get_by_role("button", name=labels["ask"]["send"], exact=True).click()
    scene(page, "teahouse", "/api/chat")
    expect(page.get_by_text(labels["ask"]["unavailable"], exact=True)).to_be_visible()
    expect(page.get_by_role("textbox")).to_have_value(question)

    page.goto(f"{base}/{locale}/scan")
    page.locator("#lookup-name").fill(CUSTOM)
    page.get_by_role("button", name=labels["scan"]["searchButton"], exact=True).click()
    scene(page, "canal", "/api/scan")
    page.get_by_role("link", name=labels["scan"]["manualCheckin"]).click()
    expect(page.get_by_role("searchbox")).to_have_value(CUSTOM)
    page.get_by_role("button", name=check["logName"].format(name=CUSTOM), exact=True).click()
    page.get_by_role("button", name=check["rating"].format(rating=3), exact=True).click()
    page.get_by_role("button", name=check["checkIn"], exact=True).click()
    expect(page.get_by_role("heading", name=check["logged"])).to_be_visible()
    assert ai == ["/api/chat", "/api/scan"], ai
    page.get_by_role("link", name=check["journal"], exact=True).click()
    with page.expect_download() as downloaded:
        page.get_by_role("button", name=labels["transfer"]["export"], exact=True).click()
    downloaded.value.save_as(backup)
    context.close()

    context, page = fresh("/profile")
    expect(page.get_by_text(NOTE, exact=True)).to_have_count(0)
    transfer(page)
    page.get_by_role("button", name=labels["transfer"]["cancel"], exact=True).click()
    expect(page.get_by_text(NOTE, exact=True)).to_have_count(0)
    for _ in range(2):
        transfer(page)
        page.get_by_role("button", name=labels["transfer"]["confirm"], exact=True).click()
        expect(page.get_by_role("article").filter(has_text=NOTE)).to_have_count(1)
    page.reload()
    expect(page.get_by_role("article")).to_have_count(2)
    custom = page.get_by_role("article").filter(has_text=CUSTOM)
    custom.get_by_role("button", name=CUSTOM, exact=True).click()
    dialog = page.get_by_role("dialog", name=CUSTOM, exact=True)
    expect(dialog).to_be_visible()
    expect(dialog.get_by_text("3/5", exact=True)).to_be_visible()
    expect(page).to_have_url(f"{base}/{locale}/profile")
    if locale == "en":
        page.keyboard.press("Escape")
    else:
        dialog.get_by_role("button", name=check["closeNote"]).click()
    expect(dialog).not_to_be_visible()
    expect(custom.get_by_role("button", name=CUSTOM, exact=True)).to_be_focused()
    page.get_by_role("link", name=labels["profile"]["atlas"], exact=True).click()
    page.locator("summary").filter(has_text=PLACE).click()
    expect(page.get_by_text(NOTE, exact=True)).to_be_visible()
    no_overflow(page)
    page.goto(f"{base}/{locale}/scan?name=Gelato#photo")
    other, target = ("th", "Thai") if locale == "en" else ("en", "English")
    page.get_by_role("button", name=labels["common"]["switchLanguage"].format(language=target), exact=True).click()
    expect(page).to_have_url(f"{base}/{other}/scan?name=Gelato#photo")
    expect(page.locator("#lookup-name")).to_have_value("Gelato")
    context.close()
    assert not failures, failures
    print(f"PASS {locale} {viewport['width']}x{viewport['height']}: search, check-ins, place, outage, transfer")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="http://127.0.0.1:3000", help="loopback production build")
    parser.add_argument("--channel", choices=["chrome", "msedge"], help="use an existing system browser")
    parser.add_argument("--pictures", type=Path, help="existing directory for scene screenshots")
    args = parser.parse_args()
    if args.pictures and not args.pictures.is_dir():
        parser.error("--pictures must be an existing directory")
    url = urlsplit(args.base)
    if (url.scheme != "http" or url.hostname not in {"127.0.0.1", "::1", "localhost"}
            or url.username or url.password or url.path not in {"", "/"} or url.query or url.fragment):
        parser.error("--base must be a local HTTP origin")
    try:
        with socket.create_connection((url.hostname, url.port or 80), timeout=2):
            pass
    except OSError:
        parser.exit(2, "Local server is not listening. Browser checks did not run.\n")
    expect.set_options(timeout=15000)
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel)
        try:
            for loc, size in [("en", (1440, 900)), ("th", (390, 844))]:
                verify(browser, args.base.rstrip("/"), loc, dict(zip(("width", "height"), size)),
                       Path(tmp) / f"{loc}-journal.json", args.pictures)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
