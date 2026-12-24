# Noodle Maker source

Run `python3 tools/maker/build.py` from the kit root to regenerate web/make.html. Pass an optional path for a separate offline HTML file. Python's standard library is sufficient for the build. Test Core round trips and legacy imports with `node --test tools/maker/core.test.mjs`. Check the included example with `python3 tools/maker/test.py` using Pillow. The checker also accepts a list of .noodle paths and uses assertions, so run it without optimization.

The page includes the Allo font, sample media, WebP encoder WASM, GIF encoder and worker source. It does not contact a service, collect analytics, store the selected files in local storage or require an account. Offline HTML and the hosted page both use the same code. The page content security policy blocks network connections. If hosted, use HTTPS or a loopback origin for Web Crypto. Restrictive host policies must allow the bundled script, a blob worker, WebAssembly compilation and local blob images.

## Core compatibility

Exports use the three-field [Core manifest](../../NOODLE.md), a PNG still and an animated WebP only when motion is present. The Maker keeps the SVG when its original timing fits the loop limits. Download for Slack produces a separate square PNG or GIF below 128 KB. The Slack export keeps a compatible source GIF when available, otherwise it selects a size up to 256 px on demand. The Maker limits Slack GIFs to 50 frames. WebP frame delays determine animation timing.

## Automatic sizing

PNG, JPEG, single-frame GIF, still WebP and static SVG inputs become a PNG and manifest. The Maker fits the longest raster edge up to 256 px without enlarging it, centers the artwork on transparent padding and rasterizes SVG at 256 px. A 320 KiB PNG allowance accommodates a full RGBA square. PNG, JPEG and static WebP are decoded directly from a local file, independent of the output byte budget. Animated PNG is unsupported. The browser must be able to decode the original. To bound animation work the Maker accepts GIF and animated WebP up to 64 MB, 600 frames, 8192 px per side, 16 megapixels per canvas and about 145 million coded pixels in total. SVG input is limited to 1 MiB. These are import safeguards, separate from Core output constraints.

## Motion

Compatible animated WebP inputs keep their original bytes and millisecond delays. Other supported WebPs and GIFs are composited with frame disposal before fitting them to the same square. SVGs are sampled at approximately 60 fps, up to 120 frames. For a 384 KiB WebP budget, try the native capped size, then smaller candidates down to 64 px or the original size if smaller. Start at quality 82, trying 68 for near misses and at the final size. Reduce the frame count only as a last resort. The poster matches the selected WebP canvas. It starts on the first frame, or on the fullest one when the first is mostly empty. The Still slider lets people choose any other frame. The preview plays the exported WebP, shows the frame count and flags changes to loop length or sample count. Slack GIFs have a separate timing and size budget.

## Dependencies

- gifenc 1.0.3 by Matt DesLauriers, MIT. Vendored from https://registry.npmjs.org/gifenc/-/gifenc-1.0.3.tgz
- @jsquash/webp 1.5.0, Apache 2.0. Vendored from https://registry.npmjs.org/@jsquash/webp/-/webp-1.5.0.tgz
- libwebp inside the WASM encoder. See vendor/WEBP-COPYING and vendor/WEBP-PATENTS.
- Allo Latin subset included with the web gallery. See web/OFL.txt.

The bundler adapts the pinned ESM exports for a classic worker. Check the gifenc exports again when upgrading. The original MIT-licensed samples are from the included Noodles Studio collection. Notices are also available in How it works.
