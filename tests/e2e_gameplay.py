"""
Playwright E2E Gameplay & Physics Suite for G1271 - Herbarium Interferometer.
Verifies live wave simulation, phase manipulation solving Chamber 01,
Victory overlay, Next Chamber progression, Pause/Resume, Reset,
save persistence across reload, Game Over failure state, and mobile gameplay layout.
"""

import json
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
        page.wait_for_selector("#slider-phase")
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "03_gameplay_chamber01.png"))

        # 2. Tune phase to 180 degrees to cancel Disturbance alpha
        page.fill("#slider-phase", "180")
        page.dispatch_event("#slider-phase", "input")
        page.dispatch_event("#slider-phase", "change")

        # Wait for real physics stabilization lock (~1.7s) -> Level Complete Overlay
        page.wait_for_selector("#btn-complete-next", timeout=8000)
        heading = page.locator(".modal-card h2").inner_text()
        assert "Chamber 01 Stabilized" in heading, f"Unexpected completion heading: {heading}"
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "04_level_complete.png"))

        # 3. Advance to Chamber 02
        page.click("#btn-complete-next")
        page.wait_for_timeout(150)
        assert "CHAMBER 02" in page.locator(".gameplay-hud-top").inner_text()

        # 4. Test Pause & Resume
        page.click("#btn-hud-pause")
        page.wait_for_selector("#btn-pause-resume")
        page.click("#btn-pause-resume")
        assert page.locator("#overlay-root.is-open").count() == 0

        # 5. Test Sound Mute toggle & Reset
        page.click("#btn-hud-sound")
        page.fill("#slider-phase", "120")
        page.dispatch_event("#slider-phase", "input")
        page.dispatch_event("#slider-phase", "change")
        page.wait_for_timeout(100)
        assert int(page.locator("#hud-moves").inner_text()) >= 1
        page.click("#btn-hud-reset")
        page.wait_for_timeout(120)
        assert page.locator("#hud-moves").inner_text() == "0"

        # 6. Verify progression persisted across reload
        page.reload(wait_until="networkidle")
        cont_btn = page.locator("#btn-continue")
        assert not cont_btn.is_disabled(), "Expected Continue button enabled after clearing Chamber 01"
        assert "Chamber 02" in cont_btn.inner_text()

        # 7. Test mobile gameplay layout (390x844) & touch-ready controls
        page.set_viewport_size({"width": 390, "height": 844})
        page.click("#btn-continue")
        page.wait_for_selector("#chamber-canvas")
        page.wait_for_timeout(150)
        overflow = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
        assert not overflow, "Detected horizontal overflow in mobile gameplay layout"
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "05_mobile_gameplay.png"))

        # 8. Test Game Over screen via Chamber 14 move limit exhaustion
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
        page.wait_for_selector("#chamber-canvas")

        # Burn >6 moves intentionally to trigger Calibration Fault Game Over overlay
        for i in range(8):
            if page.locator("#btn-over-retry").is_visible():
                break
            page.click('[data-phase-delta="5"]')
            page.wait_for_timeout(40)
            if page.locator("#btn-over-retry").is_visible():
                break
            page.click('[data-amp-delta="0.05"]')
            page.wait_for_timeout(40)
        page.wait_for_selector("#btn-over-retry", timeout=5000)
        assert "Resonance Lost" in page.locator(".modal-card h2").inner_text()
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "06_game_over.png"))

        # Retry recovers cleanly
        page.click("#btn-over-retry")
        page.wait_for_timeout(150)
        assert page.locator("#overlay-root.is-open").count() == 0

        # 9. Test Reset Progress confirmation flow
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
