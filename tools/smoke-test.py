"""End-to-end smoke test for Kolveen Atlas.

    npm start &                     # serve the folder on :8000
    pip install playwright pillow && playwright install chromium
    python3 tools/smoke-test.py

Every check prints PASS or raises, so a silent run means everything works.
"""

import asyncio
import pathlib
import sys
import tempfile

from PIL import Image, ImageDraw
from playwright.async_api import async_playwright

BASE = "http://localhost:8000/"
TMP = pathlib.Path(tempfile.mkdtemp())
ERRORS: list[str] = []


def sample_image(name: str, colour: tuple[int, int, int]) -> str:
    path = TMP / name
    image = Image.new("RGB", (900, 560), colour)
    ImageDraw.Draw(image).text((60, 260), name, fill="white")
    image.save(path)
    return str(path)


def check(label: str, actual, expected):
    assert actual == expected, f"FAIL {label}: expected {expected!r}, got {actual!r}"
    print(f"PASS {label}")


async def main():
    pic_a, pic_b, pic_c = (
        sample_image("pic-a.png", (18, 90, 140)),
        sample_image("pic-b.png", (150, 40, 90)),
        sample_image("pic-c.png", (40, 130, 70)),
    )

    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch()
        page = await browser.new_page(viewport={"width": 1440, "height": 900})
        page.on("pageerror", lambda error: ERRORS.append(f"pageerror: {error}"))
        page.on("console", lambda msg: ERRORS.append(msg.text) if msg.type == "error" else None)
        await page.goto(BASE, wait_until="networkidle")
        await page.wait_for_timeout(400)

        colour = "n => getComputedStyle(n).getPropertyValue('--pin-color').trim()"

        # --- default state -------------------------------------------------
        check("one pinpoint per continent", await page.locator(".pin").count(), 7)

        # --- popup, tail orientation, lightbox -----------------------------
        await page.locator('.pin[title="Asia"]').click()
        await page.wait_for_timeout(250)
        bubble = page.locator(".bubble")
        check("popup title", await page.locator(".bubble__title").inner_text(), "ASIA")
        check("tail side (top-right pin)",
              (await bubble.get_attribute("data-vside"), await bubble.get_attribute("data-hside")),
              ("top", "right"))
        tail = await page.locator(".bubble__tail").bounding_box()
        pin = await page.locator('.pin[title="Asia"]').bounding_box()
        assert abs((tail["x"] + tail["width"] / 2) - (pin["x"] + pin["width"] / 2)) < 3, "FAIL tail does not point at the pin"
        print("PASS tail points at the pin")

        await page.locator(".gallery__img").click()
        await page.wait_for_timeout(300)
        check("lightbox opens", await page.locator(".lightbox").count(), 1)
        await page.locator(".lightbox__close").click()
        await page.wait_for_timeout(200)
        check("lightbox closes, popup stays",
              (await page.locator(".lightbox").count(), await page.locator(".bubble").count()), (0, 1))

        await page.mouse.click(200, 720)
        await page.wait_for_timeout(200)
        check("click outside closes the popup", await page.locator(".bubble").count(), 0)

        await page.locator('.pin[title="South America"]').click()
        await page.wait_for_timeout(250)
        check("tail side (bottom-left pin)",
              (await page.locator(".bubble").get_attribute("data-vside"),
               await page.locator(".bubble").get_attribute("data-hside")),
              ("bottom", "left"))
        await page.keyboard.press("Escape")

        # --- zoom + pin stickiness -----------------------------------------
        for _ in range(3):
            await page.locator('.toolbar--bottom .icon-btn[title="Zoom in"]').click()
            await page.wait_for_timeout(120)
        hidden = await page.evaluate("[...document.querySelectorAll('.pin')].filter(p => p.hidden).length")
        assert hidden > 0, "FAIL pins outside the zoomed view should be hidden"
        print(f"PASS {hidden} off-view pins hidden while zoomed")
        for _ in range(3):
            await page.locator('.toolbar--bottom .icon-btn[title="Zoom out"]').click()
            await page.wait_for_timeout(120)
        check("zoom returns to 1", await page.locator(".toolbar--bottom .toolbar__readout").first.inner_text(), "×1.0")

        # --- add a pinpoint: orange -> pink -> blue -------------------------
        await page.locator('.toolbar--top .icon-btn[title="Add pinpoint"]').click()
        await page.wait_for_timeout(200)
        await page.locator(".modal .input").fill("Test Point")
        async with page.expect_file_chooser() as chooser:
            await page.locator(".dropzone").click()
        await (await chooser.value).set_files(pic_a)
        await page.wait_for_timeout(400)
        await page.locator(".modal .btn--primary").click()
        await page.wait_for_timeout(300)
        new_pin = page.locator('.pin[title="Test Point"]')
        check("new pinpoint is orange", await new_pin.evaluate(colour), "#ff9a3c")

        box = await new_pin.bounding_box()
        await page.mouse.move(box["x"] + 14, box["y"] + 30)
        await page.mouse.down()
        await page.mouse.move(box["x"] + 150, box["y"] + 100, steps=10)
        await page.wait_for_timeout(120)
        check("pinpoint is pink while dragging", await new_pin.evaluate(colour), "#ff56b8")
        await page.mouse.up()
        await page.wait_for_timeout(250)
        check("pinpoint is blue after the drop", await new_pin.evaluate(colour), "#33a7ff")

        # --- pictures: add, browse, right-click ----------------------------
        await new_pin.click()
        await page.wait_for_timeout(200)
        await page.locator('.bubble__btn[title="Add another picture"]').click()
        await page.wait_for_timeout(200)
        async with page.expect_file_chooser() as chooser:
            await page.locator(".modal .dropzone").click()
        await (await chooser.value).set_files([pic_b, pic_c])
        await page.wait_for_timeout(700)
        check("three pictures on the pinpoint", await page.locator(".bubble .gallery__count").inner_text(), "3 / 3")
        await page.locator(".bubble .gallery__nav--prev").click()
        await page.wait_for_timeout(150)
        check("arrow steps back", await page.locator(".bubble .gallery__count").inner_text(), "2 / 3")
        await page.locator(".bubble .gallery__img").click(button="right")
        await page.wait_for_timeout(200)
        check("right-click menu", await page.locator(".ctx-menu__item").all_inner_texts(),
              ["Change picture", "Add another picture", "Delete picture"])
        await page.locator(".ctx-menu__item.is-danger").click()
        await page.wait_for_timeout(250)
        check("picture deleted", await page.locator(".bubble .gallery__count").inner_text(), "2 / 2")
        await page.keyboard.press("Escape")

        # --- edit tool: yellow highlight, rename ---------------------------
        async def drag_tool(selector, target):
            tool = await page.locator(selector).bounding_box()
            spot = await target.bounding_box()
            await page.mouse.move(tool["x"] + 19, tool["y"] + 19)
            await page.mouse.down()
            await page.mouse.move(spot["x"] + 14, spot["y"] + 18, steps=12)
            await page.wait_for_timeout(150)

        await drag_tool(".toolbar--top .tool--edit", new_pin)
        check("pinpoint turns yellow under the pencil", await new_pin.evaluate(colour), "#ffd23c")
        await page.mouse.up()
        await page.wait_for_timeout(300)
        check("edit dialog opens", await page.locator(".modal__title").inner_text(), "EDIT PINPOINT")
        await page.locator(".modal .input").fill("Renamed Point")
        await page.locator(".modal .btn--primary").click()
        await page.wait_for_timeout(250)
        check("pinpoint renamed", await page.locator('.pin[title="Renamed Point"]').count(), 1)

        # --- delete tool: red highlight, cancel, then delete ---------------
        renamed = page.locator('.pin[title="Renamed Point"]')
        await drag_tool(".toolbar--top .tool--delete", renamed)
        check("pinpoint turns red under the bin", await renamed.evaluate(colour), "#ff4d5e")
        await page.mouse.up()
        await page.wait_for_timeout(300)
        await page.locator(".modal .btn", has_text="Cancel").click()
        await page.wait_for_timeout(200)
        check("cancel keeps the pinpoint", await renamed.count(), 1)
        await drag_tool(".toolbar--top .tool--delete", renamed)
        await page.mouse.up()
        await page.wait_for_timeout(300)
        await page.locator(".modal .btn--danger").click()
        await page.wait_for_timeout(300)
        check("delete removes the pinpoint", await renamed.count(), 0)

        # --- maps: add, switch, persist, delete ----------------------------
        check("delete map is disabled with a single map",
              await page.locator('.toolbar--bottom .icon-btn[title="Delete this map"]').is_disabled(), True)
        await page.locator('.toolbar--bottom .icon-btn[title="Add full map"]').click()
        await page.wait_for_timeout(200)
        await page.locator(".modal .input").fill("Mars Colony")
        await page.locator(".modal .btn--primary").click()
        await page.wait_for_timeout(300)
        check("new map starts empty", await page.locator(".pin").count(), 0)
        await page.locator('.toolbar--bottom .icon-btn[title="Previous map"]').click()
        await page.wait_for_timeout(250)
        check("switching back restores the pinpoints", await page.locator(".pin").count(), 7)
        await page.locator('.toolbar--bottom .icon-btn[title="Next map"]').click()
        await page.wait_for_timeout(250)

        await page.reload(wait_until="networkidle")
        await page.wait_for_timeout(400)
        check("localStorage survives a reload",
              (await page.locator("#mapIdentity .identity__name").inner_text(), await page.locator(".pin").count()),
              ("Mars Colony", 0))

        await page.locator('.toolbar--bottom .icon-btn[title="Delete this map"]').click()
        await page.wait_for_timeout(200)
        assert "Mars Colony" in await page.locator(".modal__body").inner_text()
        await page.locator(".modal .btn--danger").click()
        await page.wait_for_timeout(300)
        check("map deleted", await page.locator("#mapIdentity .identity__name").inner_text(), "Earth")

        await browser.close()

    if ERRORS:
        print("\nConsole errors:", *ERRORS, sep="\n  ")
        sys.exit(1)
    print("\nAll checks passed.")


asyncio.run(main())
