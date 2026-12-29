"""Rebuild the standalone Core starter ZIP using only the Python standard library."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
with ZipFile(root / 'web/Noodles-Starter.zip', 'w') as kit:
    for path in ['examples/START.md', 'examples/index.json', 'SPEC.md', 'NOODLE.md', 'VALIDATION.md', 'LICENSE',
                 'examples/index.html', 'examples/read-noodle.js',
                 'examples/read_noodle.py', 'examples/ReadNoodle.swift', 'examples/ReadNoodle.kt',
                 'examples/hype.noodle', 'examples/fire.noodle']:
        name = 'README.md' if path.endswith('START.md') else path
        kit.writestr(ZipInfo(name), (root / path).read_bytes(), compress_type=ZIP_DEFLATED)
