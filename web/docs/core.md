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

Check the [validation limits](https://usenoodles.dev/docs/validation.md) before importing. Use `alt` for accessibility. Show the PNG unless animation is available and motion is enabled. The app handles storage, duplicates and name conflicts.

## Timing

The WebP frame delays define the loop. To synchronize copies, use a shared clock and select the frame at `clockMs % loopDurationMs`.

[Still sample](https://usenoodles.dev/libraries/examples/fire.noodle) · [Animated sample](https://usenoodles.dev/libraries/examples/hype.noodle) · [JavaScript](https://github.com/HomemadeToast57/noodles/blob/main/examples/index.html) · [Python](https://github.com/HomemadeToast57/noodles/blob/main/examples/read_noodle.py) · [Swift](https://github.com/HomemadeToast57/noodles/blob/main/examples/ReadNoodle.swift) · [Kotlin](https://github.com/HomemadeToast57/noodles/blob/main/examples/ReadNoodle.kt)
