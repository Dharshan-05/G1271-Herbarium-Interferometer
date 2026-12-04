"""
Playwright E2E 2D Spatial Gameplay Suite for G1271 - Herbarium Interferometer.
Verifies 3-column spatial arena, Undo & Submit actions, Chamber 01 stabilization,
Victory glass cylinder, Chamber 02 progression, Pause/Resume, Reset, Chamber 03 save
preservation, mobile gameplay layout, and Chamber 14 Game Over recovery.
"""

import os
import sys
from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("GAME_URL", "http://127.0.0.1:4173")
SCREENSHOT_DIR = os.environ.get("SCREENSHOT_DIR", "")


def main():
    console_errors = []
    page_errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1366, "height": 840})
        page = context.new_page()

        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda err: page_errors.append(str(err)))

        page.goto(BASE_URL, wait_until="networkidle")

        # 1. Start Chamber 01
        page.click("#btn-play")
        page.wait_for_selector("#chamber-canvas")
        page.wait_for_selector("#mini-terrarium-canvas")
        page.wait_for_selector("#slider-phase")
        page.wait_for_timeout(150)
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "v2_04_gameplay.png"))

        # 2. Verify Undo functionality
        page.fill("#slider-phase", "110")
        page.dispatch_event("#slider-phase", "input")
        page.dispatch_event("#slider-phase", "change")
        page.wait_for_timeout(80)
        assert int(page.locator("#hud-moves").inner_text()) == 1
        page.click("#btn-hud-undo")
        page.wait_for_timeout(80)
        assert int(page.locator("#hud-moves").inner_text()) == 0

        # 3. Tune phase to 180° -> Submit Lock immediately (or wait for lock)
        page.fill("#slider-phase", "180")
        page.dispatch_event("#slider-phase", "input")
        page.dispatch_event("#slider-phase", "change")
        page.wait_for_timeout(120)
        page.click("#btn-hud-submit")

        page.wait_for_selector("#btn-complete-next", timeout=8000)
        assert "LEVEL COMPLETED!" in page.locator(".modal-card h2").inner_text()
        assert page.locator("#victory-vessel-canvas").is_visible()
        page.wait_for_timeout(120)
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "v2_05_victory.png"))

        # 4. Advance to Chamber 02 -> Pause -> Resume -> Reset
        page.click("#btn-complete-next")
        page.wait_for_timeout(150)
        assert "LEVEL 2 / 20" in page.locator(".gameplay-hud-top").inner_text()

        page.click("#btn-hud-pause")
        page.wait_for_selector("#btn-pause-resume")
        page.click("#btn-pause-resume")
        assert page.locator("#overlay-root.is-open").count() == 0

        page.click("#btn-hud-sound")
        page.fill("#slider-phase", "120")
        page.dispatch_event("#slider-phase", "input")
        page.dispatch_event("#slider-phase", "change")
        page.wait_for_timeout(80)
        assert int(page.locator("#hud-moves").inner_text()) >= 1
        page.click("#btn-hud-reset")
        page.wait_for_timeout(120)
        assert page.locator("#hud-moves").inner_text() == "0"

        # 5. Verify Chamber 03 continuation save preservation across reload
        page.evaluate("""() => {
            const raw = JSON.parse(localStorage.getItem('g1271_herbarium_interferometer_save') || '{}');
            raw.progress = raw.progress || {};
            raw.progress.unlockedLevel = 3;
            localStorage.setItem('g1271_herbarium_interferometer_save', JSON.stringify(raw));
        }""")
        page.reload(wait_until="networkidle")
        cont_btn = page.locator("#btn-continue")
        assert not cont_btn.is_disabled()
        assert "CHAMBER 03" in cont_btn.inner_text()

        # 6. Mobile viewport gameplay check (390x844) via Continue -> Chamber Intro -> Start
        page.set_viewport_size({"width": 390, "height": 844})
        page.click("#btn-continue")
        page.wait_for_selector("#btn-intro-start")
        page.click("#btn-intro-start")
        page.wait_for_selector("#chamber-canvas")
        page.wait_for_timeout(150)
        overflow = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
        assert not overflow, "Detected horizontal overflow in mobile spatial gameplay layout"
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "v2_07_mobile_gameplay.png"))

        # 7. Game Over test via Chamber 14 move limit exhaustion
        page.set_viewport_size({"width": 1366, "height": 840})
        page.evaluate("""() => {
            const raw = JSON.parse(localStorage.getItem('g1271_herbarium_interferometer_save') || '{}');
            raw.progress = raw.progress || {};
            raw.progress.unlockedLevel = 14;
            localStorage.setItem('g1271_herbarium_interferometer_save', JSON.stringify(raw));
        }""")
        page.reload(wait_until="networkidle")
        page.click("#btn-levels")
        page.click('[data-level-id="14"]')
        page.click("#btn-launch-level")
        page.click("#btn-intro-start")
        page.wait_for_selector("#chamber-canvas")

        for _ in range(8):
            if page.locator("#btn-over-retry").is_visible():
                break
            page.click('[data-phase-delta="5"]')
            page.wait_for_timeout(40)
            if page.locator("#btn-over-retry").is_visible():
                break
            page.click('[data-amp-delta="0.05"]')
            page.wait_for_timeout(40)

        page.wait_for_selector("#btn-over-retry", timeout=5000)
        assert "GAME OVER" in page.locator(".modal-card h2").inner_text()
        assert page.locator("#gameover-vessel-canvas").is_visible()
        page.wait_for_timeout(100)
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "v2_06_game_over.png"))

        # Retry recovers cleanly
        page.click("#btn-over-retry")
        page.wait_for_timeout(150)
        assert page.locator("#overlay-root.is-open").count() == 0

        # 8. Reset progress confirmation workflow
        page.click("#btn-hud-pause")
        page.click("#btn-pause-menu")
        page.click("#btn-settings")
        page.click("#btn-reset-progress")
        page.wait_for_selector("#btn-reset-confirm")
        page.click("#btn-reset-confirm")
        page.click("#btn-settings-back")
        assert page.locator("#btn-continue").is_disabled()

        browser.close()

    assert not console_errors, f"Console errors detected: {console_errors}"
    assert not page_errors, f"Page errors detected: {page_errors}"
    print("E2E Gameplay Suite PASSED cleanly.")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"E2E Gameplay FAILED: {exc}", file=sys.stderr)
        sys.exit(1)
