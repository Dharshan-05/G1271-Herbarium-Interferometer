"""
Playwright E2E Navigation & UI Integrity Suite for G1271 - Herbarium Interferometer.
Verifies startup, zero console/page/network errors, all menu screens,
20 level cards, difficulty filters, interactive How-To-Play sandbox,
settings persistence, and responsive mobile layout.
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

        # 1. Verify Main Menu
        assert page.locator("h1.lab-title").inner_text().strip() == "HERBARIUM INTERFEROMETER"
        assert page.locator("#btn-play").is_visible()
        assert page.locator("#btn-levels").is_visible()
        assert page.locator("#menu-preview-canvas").is_visible()
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "01_main_menu.png"))

        # 2. Level Selection (20 cards + difficulty filtering)
        page.click("#btn-levels")
        page.wait_for_selector(".level-card")
        assert page.locator(".level-card").count() == 20, "Expected 20 level cards"
        page.click('[data-filter="Expert"]')
        assert page.locator(".level-card").count() == 5, "Expected 5 Expert level cards"
        page.click('[data-filter="All"]')
        assert page.locator(".level-card").count() == 20
        page.wait_for_timeout(120)
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "02_level_select.png"))
        page.click("#btn-back-menu")

        # 3. Achievements screen
        page.click("#btn-achievements")
        page.wait_for_selector(".achievement-card")
        assert page.locator(".achievement-card").count() == 14
        page.click("#btn-ach-back")

        # 4. How To Play interactive sandbox
        page.click("#btn-how-to-play")
        page.wait_for_selector("#sandbox-canvas")
        page.fill("#sandbox-amp", "1")
        page.dispatch_event("#sandbox-amp", "input")
        page.fill("#sandbox-phase", "180")
        page.dispatch_event("#sandbox-phase", "input")
        page.wait_for_timeout(120)
        badge_text = page.locator("#sandbox-status").inner_text()
        assert "Destructive Lock" in badge_text, f"Expected sandbox Destructive Lock, got: {badge_text}"
        page.click("#btn-help-back")

        # 5. Settings screen & persistence across reload
        page.click("#btn-settings")
        page.wait_for_selector("#toggle-mute")
        page.click("#toggle-mute")
        page.select_option("#select-graphics", "balanced")
        page.click("#toggle-motion")
        page.click("#btn-settings-back")

        page.reload(wait_until="networkidle")
        page.click("#btn-settings")
        assert page.locator("#toggle-mute").get_attribute("aria-checked") == "true"
        assert page.locator("#select-graphics").input_value() == "balanced"
        assert page.locator("#toggle-motion").get_attribute("aria-checked") == "true"

        # Restore motion/audio for subsequent tests
        page.click("#toggle-mute")
        page.select_option("#select-graphics", "high")
        page.click("#toggle-motion")
        page.click("#btn-settings-back")

        # 6. Responsive tablet (768x1024) and mobile (390x844) overflow checks
        page.set_viewport_size({"width": 768, "height": 1024})
        page.wait_for_timeout(100)
        assert not page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth"), \
            "Detected horizontal overflow on Main Menu at 768px tablet width"

        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(100)
        overflow = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
        assert not overflow, "Detected horizontal overflow on Main Menu at 390px mobile width"

        # 7. Guided Chamber 01 launch from How To Play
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
