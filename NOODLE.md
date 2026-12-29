# Noodles Core

One `.noodle` holds one custom emoji. It’s a ZIP with uncompressed files at the root.

| File | Contents |
| --- | --- |
| `manifest.json` | Name and alt text in UTF-8 JSON |
| `static.png` | A square still image, 1–256 pixels per side |
| `animated.webp` | For animated emoji only. Loops forever at the same dimensions as the PNG. |

## Manifest

```json
{"version":1,"name":"hype","alt":"A smiling star bouncing"}
```

Require version `1` as an integer. The suggested shortcode `name` must match `^[a-z][a-z0-9_-]{0,39}$`. Use 1–160 Unicode code points of nonblank plain text for `alt`. Ignore extra keys.

## Display

Check the [validation limits](VALIDATION.md) before importing. Use `alt` for accessibility. Show the PNG unless animation is available and motion is enabled. The app handles storage, duplicates and name conflicts.

## Timing

The WebP frame delays define the loop. To synchronize copies, use a shared clock and select the frame at `clockMs % loopDurationMs`.

[Still sample](examples/fire.noodle) · [Animated sample](examples/hype.noodle) · [JavaScript](examples/index.html) · [Python](examples/read_noodle.py) · [Swift](examples/ReadNoodle.swift) · [Kotlin](examples/ReadNoodle.kt)
