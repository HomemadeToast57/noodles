# Noodles Core

**Version 1 · One portable emoji, still or animated**

Import a `.noodle` once. Store the images under your own ID and use your existing picker. No service, SDK or network lookup is required.

## Two required files

A `.noodle` is a ZIP with stored entries (no compression) at the root.

| File | When | Contents |
| --- | --- | --- |
| `manifest.json` | Always | UTF-8 JSON describing the reaction |
| `static.png` | Always | Still image or representative pose |
| `animated.webp` | For animation | The same reaction, looping forever |
| `animated.svg` | Optional alongside WebP | Self-contained vector version of the loop |

Use a square PNG from 1 to 256 pixels per side. The WebP canvas must match it. Read dimensions from the images. The presence of `animated.webp` identifies an animated Noodle. A still needs only the first two files.

## Three fields

```json
{"version":1,"name":"hype","alt":"A smiling star bouncing"}
```

- **version** is the integer `1`. Reject unsupported versions.
- **name** is a suggested shortcode matching `^[a-z][a-z0-9_-]{0,39}$`. Resolve collisions locally.
- **alt** is a plain text description of 1–160 characters for accessibility.

## Import and display

1. Validate the archive and images against the [safety limits](VALIDATION.md). Ignore extra manifest keys.
2. Display the PNG by default. When motion is enabled and WebP is present, show the animation. A client may prefer a separately validated SVG. Serve only the chosen image. Return to the PNG when paused or animation is unavailable.
3. Expose the description to assistive technology. If no image can be shown, use the shortcode, such as `:hype:`.

## Timing

WebP frame delays define the loop. For web playback, reuse the same image URL and bytes for every copy in a document. For explicit synchronization, sum the delays and select the first frame whose cumulative end exceeds `sharedClockMs % loopDurationMs`. A late copy joins the current frame.

[Still](examples/fire.noodle) · [Animated](examples/hype.noodle) · [JavaScript](examples/index.html) · [Python](examples/read_noodle.py) · [Swift](examples/ReadNoodle.swift) · [Kotlin](examples/ReadNoodle.kt)
