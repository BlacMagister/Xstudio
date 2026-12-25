"""Test the installed release on a clean CI emulator, with no WebView debug bridge."""
import io
import subprocess
import time
from pathlib import Path

from PIL import Image

PACKAGE = "id.xstudio.android"
ACTIVITY = "id.xstudio.editor.EditorActivity"


def adb(*args):
    return subprocess.check_output(["adb", *args], timeout=45)


def take_screen(name, landscape):
    # A blank project covers the centre of both layouts in a pale blue gradient.
    # Reject a black canvas, a solid background or a renderer crash screen.
    # Wait past the system window animation, then require two good frames.
    time.sleep(5)
    passed = 0
    for _ in range(14):
        time.sleep(2)
        data = adb("exec-out", "screencap", "-p")
        Path(f"android-{name}.png").write_bytes(data)
        screen = Image.open(io.BytesIO(data)).convert("RGB")
        w, h = screen.size
        if (w > h) != landscape:
            continue
        centre = screen.crop((w // 5, h * 2 // 5, w * 3 // 5, h * 3 // 4))
        sample = centre.resize((40, 40))
        pixels = [sample.getpixel((x, y)) for x in range(40) for y in range(40)]
        sky = [r for r, g, b in pixels if 115 < r < g < b and b > 210]
        # The old portrait surface can occupy just the left half during rotation.
        # Require sky in the right half too, plus visible tools in the far-right dock.
        right = [sample.getpixel((x, y)) for x in range(32, 40) for y in range(40)]
        sky_right = sum(115 < r < g < b and b > 210 for r, g, b in right)
        dock = screen.crop((int(w * 0.79), h // 5, w, h * 4 // 5))
        has_panel = not landscape or dock.convert("L").getextrema()[1] > 140
        if (len(sky) > len(pixels) // 3 and max(sky) - min(sky) > 8
                and sky_right > len(right) // 3 and has_panel):
            passed += 1
            if passed >= 2:
                print(f"{name} viewport and controls rendered at {w}x{h}")
                return
        else:
            passed = 0
    raise AssertionError(f"No rendered viewport in {name}")


try:
    adb("shell", "settings", "put", "system", "accelerometer_rotation", "0")
    adb("shell", "settings", "put", "system", "user_rotation", "0")
    print(adb("shell", "am", "start", "-W", "-n", f"{PACKAGE}/{ACTIVITY}").decode())
    take_screen("portrait", False)
    adb("shell", "settings", "put", "system", "user_rotation", "1")
    take_screen("landscape", True)
    assert adb("shell", "pidof", PACKAGE).strip()
finally:
    print(adb("logcat", "-d", "-s", "AndroidRuntime:E", "chromium:E").decode(errors="replace")[-4000:])
