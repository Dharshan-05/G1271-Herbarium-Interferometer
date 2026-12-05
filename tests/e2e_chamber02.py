"""
Playwright E2E QA Verification for Chamber 02 — Twin Wave Introduction.
Verifies simultaneous Emitter A & Emitter B control panels, independent phase/amplitude
sliders, exact state sync, Target Zone RMS telemetry, invalid submit rejection,
Undo, Reset, and Chamber 02 completion with (110%, 220°) and (110%, 0°).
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

        page.evaluate("""() => {
            const raw = JSON.parse(localStorage.getItem('g1271_herbarium_interferometer_save') || '{}');
            raw.progress = raw.progress || {};
            raw.progress.unlockedLevel = 2;
            localStorage.setItem('g1271_herbarium_interferometer_save', JSON.stringify(raw));
        }""")
        page.reload(wait_until="networkidle")
        page.click("#btn-levels")
        page.click('[data-level-id="2"]')
        page.click("#btn-launch-level")
        page.click("#btn-intro-start")
        page.wait_for_selector("#chamber-canvas")
        page.wait_for_timeout(150)

        # 1. Verify both Emitter A and Emitter B panels are simultaneously visible
        assert page.locator('[data-emitter-panel="0"]').is_visible()
        assert page.locator('[data-emitter-panel="1"]').is_visible()
        assert page.locator('[data-phase-readout="0"]').inner_text().strip() == "80°"
        assert page.locator('[data-amp-readout="0"]').inner_text().strip() == "40%"
        assert page.locator('[data-phase-readout="1"]').inner_text().strip() == "355°"
        assert page.locator('[data-amp-readout="1"]').inner_text().strip() == "40%"
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "v3_chamber02_initial.png"))

        # 2. Invalid calibration must not complete Chamber 02
        page.fill('[data-phase-slider="1"]', "120")
        page.dispatch_event('[data-phase-slider="1"]', "input")
        page.dispatch_event('[data-phase-slider="1"]', "change")
        page.wait_for_timeout(100)
        page.click("#btn-hud-submit")
        page.wait_for_timeout(120)
        assert page.locator("#overlay-root.is-open").count() == 0

        # 3. Undo restores Emitter B phase back to 355°
        page.click("#btn-hud-undo")
        page.wait_for_timeout(80)
        assert page.locator('[data-phase-readout="1"]').inner_text().strip() == "355°"

        # 4. Reset restores initial state
        page.fill('[data-amp-slider="0"]', "0.9")
        page.dispatch_event('[data-amp-slider="0"]', "input")
        page.dispatch_event('[data-amp-slider="0"]', "change")
        page.click("#btn-hud-reset")
        page.wait_for_timeout(140)
        assert page.locator("#hud-moves").inner_text().strip() == "0"
        assert page.locator('[data-amp-readout="0"]').inner_text().strip() == "40%"

        # 5. Tune Emitter A (110%, 220°) and Emitter B (110%, 0°) simultaneously
        page.fill('[data-amp-slider="0"]', "1.1")
        page.dispatch_event('[data-amp-slider="0"]', "input")
        page.dispatch_event('[data-amp-slider="0"]', "change")
        page.fill('[data-phase-slider="0"]', "220")
        page.dispatch_event('[data-phase-slider="0"]', "input")
        page.dispatch_event('[data-phase-slider="0"]', "change")

        page.fill('[data-amp-slider="1"]', "1.1")
        page.dispatch_event('[data-amp-slider="1"]', "input")
        page.dispatch_event('[data-amp-slider="1"]', "change")
        page.fill('[data-phase-slider="1"]', "0")
        page.dispatch_event('[data-phase-slider="1"]', "input")
        page.dispatch_event('[data-phase-slider="1"]', "change")

        page.wait_for_timeout(800)
        cancel_val = int(page.locator("#hud-cancel").inner_text().replace("%", ""))
        assert cancel_val >= 85, f"Expected >=85% cancellation, got {cancel_val}%"
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "v3_chamber02_solved.png"))

        page.wait_for_selector("#btn-complete-next", timeout=8000)
        assert "Chamber 02 Stabilized" in page.locator(".modal-card h2").inner_text()

        browser.close()

    assert not console_errors, f"Console errors detected: {console_errors}"
    assert not page_errors, f"Page errors detected: {page_errors}"
    print("E2E Chamber 02 QA Suite PASSED cleanly.")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"E2E Chamber 02 QA FAILED: {exc}", file=sys.stderr)
        sys.exit(1)
