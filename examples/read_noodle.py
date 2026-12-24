"""Trusted sample only. See VALIDATION.md before accepting user uploads."""
import json
from pathlib import Path
from zipfile import ZipFile


def read_noodle(path):
    with ZipFile(path) as archive:
        meta = json.loads(archive.read("manifest.json"))
        if meta["version"] != 1:
            raise ValueError("Unsupported Noodles version")
        animation = archive.read("animated.webp") if "animated.webp" in archive.namelist() else None
        return meta, animation, archive.read("static.png")


if __name__ == "__main__":
    import html
    import sys

    here = Path(__file__).resolve().parent
    meta, animation, still = read_noodle(sys.argv[1] if len(sys.argv) > 1 else here / "hype.noodle")
    out = here / "preview"
    out.mkdir(exist_ok=True)
    source = ""
    if animation:
        (out / "animated.webp").write_bytes(animation)
        source = '<source media="(prefers-reduced-motion: no-preference)" type="image/webp" srcset="animated.webp">'
    (out / "static.png").write_bytes(still)
    (out / "index.html").write_text(f"""<!doctype html>
<html lang="en"><meta charset="utf-8"><title>Noodles Core</title>
<picture>
  {source}
  <img src="static.png" width="32" height="32" alt="{html.escape(meta['alt'])}">
</picture> :{html.escape(meta['name'])}:
</html>
""", encoding="utf-8")
    print(f":{meta['name']}: · {out / 'index.html'}")
