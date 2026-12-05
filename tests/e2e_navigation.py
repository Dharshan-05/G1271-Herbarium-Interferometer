"""
Playwright E2E Navigation & 11-Screen Integrity Suite for G1271 - Herbarium Interferometer.
"""

import os
import sys
from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("GAME_URL", "http://127.0.0.1:4173")
SCREENSHOT_DIR = os.environ.get("SCREENSHOT_DIR", "")


def main():
    console_errors = []
    page_errors = []
    failed_requests = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1366, "height": 840})
        page = context.new_page()

        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: page_errors.append(str(err)))
        page.on("requestfailed", lambda req: failed_requests.append(f"{req.url}: {req.failure}"))
        page.on("response", lambda res: failed_requests.append(f"{res.url}: HTTP {res.status}") if res.status >= 400 else None)

        page.goto(BASE_URL, wait_until="networkidle")

        # 1. Main Menu (Reference 1)
        assert page.locator("h1.lab-title").inner_text().strip() == "HERBARIUM INTERFEROMETER"
        assert page.locator("#btn-play").is_visible()
        assert page.locator("#menu-preview-canvas").is_visible()
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "v2_01_main_menu.png"))

        # 2. Level Selection 5x4 grid (Reference 2) -> Chamber Intro
        page.click("#btn-levels")
        page.wait_for_selector(".level-tile")
        assert page.locator(".level-tile").count() == 20
        page.click('[data-section="Section 5"]')
        assert page.locator(".level-tile").count() == 4
        page.click('[data-section="All"]')
        assert page.locator(".level-tile").count() == 20
        page.wait_for_timeout(100)
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "v2_02_level_select.png"))

        # Launch Chamber 01 -> Chamber Intro Screen -> Start
        page.click("#btn-launch-level")
        page.wait_for_selector("#intro-vessel-canvas")
        assert "Quiet the Fern Ripple" in page.locator("h1.screen-heading").inner_text()
        page.wait_for_timeout(120)
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "v2_03_chamber_intro.png"))
        page.click("#btn-intro-back")
        page.click("#btn-back-menu")

        # 3. Achievements screen with vessel canvas
        page.click("#btn-achievements")
        page.wait_for_selector("#ach-vessel-canvas")
        assert page.locator(".achievement-card").count() == 14
        page.click("#btn-ach-back")

        # 4. How To Play 2D spatial sandbox
        page.click("#btn-how-to-play")
        page.wait_for_selector("#sandbox-canvas")
        page.fill("#sandbox-amp", "1")
        page.dispatch_event("#sandbox-amp", "input")
        page.fill("#sandbox-phase", "180")
        page.dispatch_event("#sandbox-phase", "input")
        page.wait_for_timeout(140)
        badge_text = page.locator("#sandbox-status").inner_text()
        assert "Destructive Lock" in badge_text, f"Expected sandbox Destructive Lock, got: {badge_text}"
        page.click("#btn-help-back")

        # 5. Settings screen & persistence across reload
        page.click("#btn-settings")
        page.wait_for_selector("#btn-apply-settings")
        page.click("#toggle-mute")
        page.select_option("#select-graphics", "balanced")
        page.click("#toggle-motion")
        page.click("#btn-apply-settings")
        page.click("#btn-settings-back")

        page.reload(wait_until="networkidle")
        page.click("#btn-settings")
        assert page.locator("#toggle-mute").get_attribute("aria-checked") == "true"
        assert page.locator("#select-graphics").input_value() == "balanced"
        assert page.locator("#toggle-motion").get_attribute("aria-checked") == "true"

        page.click("#toggle-mute")
        page.select_option("#select-graphics", "high")
        page.click("#toggle-motion")
        page.click("#btn-settings-back")

        # 6. Responsive desktop/laptop/tablet/mobile overflow checks
        for vp in [
            {"width": 1920, "height": 1080},
            {"width": 1280, "height": 720},
            {"width": 768, "height": 1024},
            {"width": 390, "height": 844}
        ]:
            page.set_viewport_size(vp)
            page.wait_for_timeout(100)
            overflow = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
            assert not overflow, f"Horizontal overflow detected on Main Menu at {vp}"

        # 7. Guided Chamber 01 launch from How To Play
        page.set_viewport_size({"width": 1366, "height": 840})
        page.click("#btn-how-to-play")
        page.click("#btn-start-guided")
        page.wait_for_selector("#tutorial-callout")
        assert page.locator("#tutorial-callout").is_visible()

        browser.close()

    assert not console_errors, f"Console errors detected: {console_errors}"
    assert not page_errors, f"Page errors detected: {page_errors}"
    assert not failed_requests, f"Failed requests detected: {failed_requests}"
    print("E2E Navigation Suite PASSED cleanly.")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"E2E Navigation FAILED: {exc}", file=sys.stderr)
        sys.exit(1)
