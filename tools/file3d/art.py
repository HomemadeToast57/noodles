"""Packs the frames from frames.cjs into web/<name>-big.webp and web/<name>-big.png. Needs Pillow."""
import sys
from pathlib import Path
from PIL import Image
web = Path(__file__).resolve().parents[2] / 'web'
for folder in sorted(p for p in Path(sys.argv[1]).iterdir() if p.is_dir()):
    frames = [Image.open(p).convert('RGBA') for p in sorted(folder.glob('*.png'))]
    frames[0].save(web / f'{folder.name}-big.png', optimize=True)
    frames[0].save(web / f'{folder.name}-big.webp', save_all=True, append_images=frames[1:], duration=1440 // len(frames), loop=0, quality=72, alpha_quality=90, method=4)
