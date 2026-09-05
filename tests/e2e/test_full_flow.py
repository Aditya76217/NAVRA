"""RailPulse — End-to-End Playwright UI Test.

Automates the complete dynamic prediction verification flow across the web interface:
1. Load overview
2. Search and select train
3. Inspect current state & live ETAs
4. Apply simulation adjustments
5. Verify dynamic ETA update in real time
"""

import pytest


@pytest.mark.skip(reason="Requires running frontend & backend dev servers")
def test_playwright_full_flow(page):
    # 1. Open NAVRA Overview
    page.goto("http://localhost:5173")
    assert page.inner_text("h1") == "NAVRA"

    # 2. Verify active train list
    page.wait_for_selector("text=12301")
    page.click("text=12301")

    # 3. Verify train details loaded
    page.wait_for_url("**/train/12301")
    assert page.is_visible("text=Howrah Rajdhani Express")

    # 4. Open Simulation and change speed / signal
    page.click("text=Simulation")
    page.select_option("select:near(:text('Signal'))", "RED")
    page.click("text=Apply Changes & Regenerate ETA")

    # 5. Check updated ETA reflects in UI
    page.wait_for_selector("text=Updated")
    assert page.is_visible("text=Simulation")
