# Show one Noodle in your app

Noodles is an open format for sharing still and animated emoji. A single `.noodle` holds one emoji, its description and image files. You can use your existing picker, storage and message model.

## JavaScript in your browser

Open [examples/index.html](examples/index.html) in a browser and choose `hype.noodle` or `fire.noodle` from the same folder. Everything runs offline. The [reader](examples/read-noodle.js) returns the shortcode, description and image blobs. The HTML uses a picture element to honor reduced motion and handle stills.

## Python in your terminal

From this folder, run `python3 examples/read_noodle.py` and open `examples/preview/index.html`. The example uses only the Python standard library. It reads one bundled file and produces a tiny page that works without network access.

Run `python3 examples/read_noodle.py examples/fire.noodle` to see the static sample. Both samples use the same reader.

The default result is a smiling star next to `:hype:`. Its loop lasts 1,440 ms. With reduced motion enabled, you should see a still star.

## Swift and Kotlin

Add [ReadNoodle.swift](examples/ReadNoodle.swift) or [ReadNoodle.kt](examples/ReadNoodle.kt) to your app. Each returns the shortcode, description, still and optional animation.

## Try a library

The two samples form a [library](SPEC.md). Read [index.json](examples/index.json) in their folder to see how an app finds both files.

## What an importer needs

1. Open the ZIP and read `manifest.json`. Check the version before interpreting the fields.
2. Check the [validation limits](VALIDATION.md). Keep the image bytes, description and shortcode in your app. Handle name collisions locally.
3. Display the WebP when present, supported and motion is enabled. Otherwise show the PNG. Use the description as alternative text.

The readers assume trusted files. For uploads, enforce the [archive and media limits](VALIDATION.md) before decoding. The example uses ordinary image playback. Reuse the same URL for copies on the page. For custom synchronized playback, derive the loop duration from the WebP frame delays and follow [Core timing](NOODLE.md#timing).
