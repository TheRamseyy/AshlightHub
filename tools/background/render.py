"""Paint the site background: python tools/background/render.py [quality 0-1]  ->  img/background.webp
Opens scene.html in Microsoft Edge without a window and saves the picture it draws."""
import base64, os, re, subprocess, sys, tempfile
here = os.path.dirname(os.path.abspath(__file__))
edge = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
url = "file:///" + os.path.join(here, "scene.html").replace("\\", "/") + "#" + (sys.argv[1] if len(sys.argv) > 1 else "0.82")
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
    r = subprocess.run([edge, "--headless=new", "--enable-unsafe-swiftshader", "--no-first-run", "--user-data-dir=" + d, "--virtual-time-budget=60000", "--dump-dom", url],
                       capture_output=True, timeout=240)
m = re.search(r'<pre id="out">(.*?)\|data:image/webp;base64,([^<]+)', r.stdout.decode("utf-8", "replace"), re.S)
if not m or m.group(1) != "OK":
    sys.exit("Could not paint it: " + (m.group(1) if m else r.stderr.decode("utf-8", "replace")[-800:]))
out = os.path.join(here, "..", "..", "img", "background.webp")
open(out, "wb").write(base64.b64decode(m.group(2)))
print("img/background.webp", os.path.getsize(out) // 1024, "KB")
