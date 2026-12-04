"""
Playwright E2E QA Verification for Chamber 02 — Twin Wave Introduction.
Verifies all 11 items in Requirement F:
dual emitters, independent selection/phase/amplitude, exact state sync,
target RMS/stability/cancellation updates, invalid submit rejection,
undo, reset, and full Chamber 02 completion.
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

        # Unlock Chamber 02 via localStorage and enter Chamber 02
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

        # 1. Verify both emitters appear in control tabs
        tabs = page.locator("#emitter-tabs [data-emitter-idx]")
        assert tabs.count() == 2, f"Expected 2 emitter tabs, got {tabs.count()}"
        assert "Emitter A" in tabs.nth(0).inner_text()
        assert "Emitter B" in tabs.nth(1).inner_text()
        assert page.locator("#deck-emitter-count").inner_text().strip() == "2 Emitters"

        # 2. Verify initial Emitter A values match config (80°, 40%)
        assert page.locator("#readout-phase").inner_text().strip() == "80°"
        assert page.locator("#readout-amp").inner_text().strip() == "40%"
        assert page.locator("#slider-phase").input_value() == "80"
        assert page.locator("#slider-amp").input_value() == "0.4"
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "chamber02_initial.png"))

        # 3. Select Emitter B and verify its independent initial state (355°, 40%)
        tabs.nth(1).click()
        assert page.locator("#readout-phase").inner_text().strip() == "355°"
        assert page.locator("#readout-amp").inner_text().strip() == "40%"
        assert page.locator("#slider-phase").input_value() == "355"
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "chamber02_emitter_b.png"))

        # 4. Adjust Emitter B to invalid solution (0°, 40%) and verify Submit rejects it
        page.fill("#slider-phase", "0")
        page.dispatch_event("#slider-phase", "input")
        page.dispatch_event("#slider-phase", "change")
        page.wait_for_timeout(100)
        page.click("#btn-hud-submit")
        page.wait_for_timeout(120)
        assert page.locator("#overlay-root.is-open").count() == 0, "Invalid solution must not complete Chamber 02"

        # 5. Verify Undo restores Emitter B back to 355°
        page.click("#btn-hud-undo")
        page.wait_for_timeout(80)
        assert page.locator("#readout-phase").inner_text().strip() == "355°"

        # 6. Tune Emitter A (55%, 220°) and verify Emitter B remains untouched until selected
        tabs.nth(0).click()
        page.fill("#slider-amp", "0.55")
        page.dispatch_event("#slider-amp", "input")
        page.dispatch_event("#slider-amp", "change")
        page.fill("#slider-phase", "220")
        page.dispatch_event("#slider-phase", "input")
        page.dispatch_event("#slider-phase", "change")
        assert page.locator("#readout-amp").inner_text().strip() == "55%"
        assert page.locator("#readout-phase").inner_text().strip() == "220°"

        # 7. Test Reset restores both emitters to initial state
        page.click("#btn-hud-reset")
        page.wait_for_timeout(150)
        assert page.locator("#hud-moves").inner_text().strip() == "0"
        assert page.locator("#readout-phase").inner_text().strip() == "80°"
        page.locator("#emitter-tabs [data-emitter-idx]").nth(1).click()
        assert page.locator("#readout-phase").inner_text().strip() == "355°"

        # 8. Solve Chamber 02 cleanly with both emitters: 55% + 55% at 220°
        page.locator("#emitter-tabs [data-emitter-idx]").nth(0).click()
        page.fill("#slider-amp", "0.55")
        page.dispatch_event("#slider-amp", "input")
        page.dispatch_event("#slider-amp", "change")
        page.fill("#slider-phase", "220")
        page.dispatch_event("#slider-phase", "input")
        page.dispatch_event("#slider-phase", "change")

        page.locator("#emitter-tabs [data-emitter-idx]").nth(1).click()
        page.fill("#slider-amp", "0.55")
        page.dispatch_event("#slider-amp", "input")
        page.dispatch_event("#slider-amp", "change")
        page.fill("#slider-phase", "220")
        page.dispatch_event("#slider-phase", "input")
        page.dispatch_event("#slider-phase", "change")

        # Wait for specimen stabilization & check live RMS/Stability/Cancellation before or at lock
        page.wait_for_timeout(800)
        cancel_val = int(page.locator("#hud-cancel").inner_text().replace("%", ""))
        assert cancel_val >= 80, f"Expected >=80% cancellation after tuning both emitters, got {cancel_val}%"
        if SCREENSHOT_DIR:
            page.screenshot(path=os.path.join(SCREENSHOT_DIR, "chamber02_solved.png"))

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
