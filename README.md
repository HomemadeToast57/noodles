<a href="https://usenoodles.dev/">
  <picture>
    <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="./artwork/noodles-dark.png">
    <source media="(prefers-reduced-motion: reduce)" srcset="./artwork/noodles-light.png">
    <source media="(prefers-color-scheme: dark)" srcset="./artwork/noodles-dark.gif">
    <img alt="Noodles" src="./artwork/noodles-light.gif" width="100%">
  </picture>
</a>

<p align="center">
  <strong>An open format for custom emoji, still or animated.</strong><br>
  <sub>Made by <a href="https://jacksinger.dev/">Jack Singer</a></sub>
</p>

<p align="center">
  <a href="https://usenoodles.dev/gallery.html">Gallery</a> &nbsp;·&nbsp;
  <a href="https://usenoodles.dev/docs.html">Docs</a> &nbsp;·&nbsp;
  <a href="./NOODLE.md">Core standard</a> &nbsp;·&nbsp;
  <a href="https://usenoodles.dev/Noodles-Starter.zip">Starter kit</a> &nbsp;·&nbsp;
  <a href="./VALIDATION.md">Validation limits</a>
</p>

<!-- Rebuild the banner with node tools/banner.cjs and sharp 0.35+. -->

## Why

Emoji are how online teams feel human. But every app has its own rules for custom emoji, so people keep remaking the same ones. Some apps don’t support them at all.

So I’m pitching a standard. A `.noodle` is one file with everything an app needs to show an emoji:

| In the file | What it’s for |
| --- | --- |
| Name | A suggested shortcode, like `:hype:` |
| Description | What screen readers say |
| Still | What people see when motion is off |
| Animation | An optional looping WebP |

I hope the companies behind these apps will support it and help shape it. [Open an issue](https://github.com/HomemadeToast57/noodles/issues) to join in.

## Add an emoji to your app

Import a single `.noodle` file and keep your own picker, storage and message model. [The Core standard](NOODLE.md) fits on one page.

Open [the docs](web/docs.html) in a browser after downloading the project, or unzip the starter kit and try either example offline.

**JavaScript** · Open [examples/index.html](examples/index.html) and choose `hype.noodle` or `fire.noodle` from the same folder. The [reader](examples/read-noodle.js) requires no packages or server.

**Python** · Run `python3 examples/read_noodle.py` and open `examples/preview/index.html`. This [example](examples/read_noodle.py) reads the packaged [sample](examples/hype.noodle) using the Python standard library. It works offline without a Noodles account, gallery or repository.

**Swift and Kotlin** · Add [ReadNoodle.swift](examples/ReadNoodle.swift) or [ReadNoodle.kt](examples/ReadNoodle.kt) to your app. Neither needs a package on iPhone, iPad, Mac or Android.

| If your app needs to… | Start here |
| --- | --- |
| Import one emoji | [The .noodle file](NOODLE.md) |
| Discover collections on another host | [Noodle Packs](SPEC.md) |
| Keep the exact emoji in messages | [Message reference](examples/message.json) and [resolution rules](SPEC.md#4-interchange-beyond-one-app) |

The gallery, maker, Slack export and agent server are optional tools. The format is independent of any particular interface or programming language.

## What an app implements

Load `examples/read-noodle.js` with a script tag. Given a trusted sample from a file input, the browser can use its PNG directly.

```js
const { alt, still } = readNoodle(await file.arrayBuffer())
image.alt = alt
image.src = URL.createObjectURL(still)
```

The full example adds motion support and releases old URLs. In Python the standard library handles ZIP files directly.

```python
import json
from zipfile import ZipFile

with ZipFile("examples/hype.noodle") as z:
    meta = json.loads(z.read("manifest.json"))
    animation = z.read("animated.webp") if "animated.webp" in z.namelist() else None
    still = z.read("static.png")
```

Read two required entries once at upload. Use the optional WebP when present and motion is enabled. Use `name` as a suggestion, keep `alt`, then pass the WebP or PNG bytes to your own image component. A service accepting uploads must enforce the [validation limits](VALIDATION.md). The example only handles a trusted fixture.

A [still](examples/fire.noodle) has only a manifest and PNG. Both still and animated Noodles use a square canvas up to 256 px. The [animated example](examples/hype.noodle) adds WebP. The WebP contains the loop timing. Use a single stable URL for repeated copies of each image. The maker keeps an optional SVG when available and offers a separate Slack GIF export. The requirements for [publishing packs](SPEC.md) are separate.

Run `python3 tools/starter.py` to rebuild the starter kit. To regenerate the docs from the standard and examples, use Node 22.13+ and run `npm install` followed by `npm run docs`.

## Make one .noodle offline

Open [Noodle Maker](web/make.html) directly or choose Make in the gallery. Drop a PNG, JPEG, GIF, WebP or self-contained SVG. The Maker centers the image with transparent padding and picks a size up to 256 px. The Maker preserves compatible WebP bytes. It targets 60 fps for vector motion within the [Core limits](VALIDATION.md). Download the archive and reopen it in the same page. Download for Slack exports a separate square PNG or GIF under 128 KB. The whole converter runs locally. See the [single-file format](NOODLE.md) and [build notes](tools/maker/README.md). Try [the sample archive](examples/hype.noodle).

## Smooth playback and Slack export

The following sections describe the separate 128 px Noodle Packs profile. Convert Core images to pack dimensions before publishing them with the pack tools.

The [gallery](https://usenoodles.dev/gallery.html) shows 1,707 emoji from 21 bundled packs and 11,539 community images in 29 folders. Each bundled pack includes its own license. The MIT license does not cover images marked Community. We don’t own those images. They belong to their original owners. If you want one removed, [ask for a takedown](https://usenoodles.dev/terms.html#takedown). The older Studio character and lettering packs remain available as development fixtures outside the gallery.

Explore opens on **Popular**, a handpicked selection of 40 favorites. Search covers the whole library from this tab. Clearing the search brings the picks back. **All** opens the full collection. The offline gallery opens on **All**.

Use a card’s download arrow to make a `.noodle` on your device. Open the card for a Slack preview and a separate GIF or PNG export. Details includes the source and alternate formats. The gallery loads visible images from its own host and checks their size and SHA-256 digest. The offline edition uses the bundled packs only. Community images are a gallery feature. Implementing Noodles Core requires no connection to Noodles.

For bundled packs, the gallery tries verified SVG, then smooth WebP, then the smaller base animation (WebP or GIF). Imported timing varies. When the browser reports Data Saver, the gallery goes straight to the smaller base animation. WebP downloads always use the smooth rendition when available. Pause or reduced motion selects a still. Devices and decoders determine actual playback.

The Slack preview uses the verified GIF or static PNG, with approximate 16px reaction, 22px inline and 36px standalone views. Click the reaction to try adding or removing your vote. On Slack desktop, open the emoji picker, choose Add Emoji and upload an individual GIF or PNG. The suggested lowercase name comes from the downloaded filename. Choose another name if it is taken. The Slack export is a normal file upload. Slack controls its own animation timing.

### Publishing packs for two destinations

For each animation in source.json, supply a 128 × 128 looping `name.webp` or `name.gif`. An optional restricted `name.svg` adds continuous vector playback. A vector-only file needs a matching raster export for compatibility. Stills use a PNG with `still` set to true.

- **WebP input.** The publisher retains the supplied animation bytes. It creates a PNG poster and a Slack GIF. It samples by elapsed time, reserves transparency, and reduces the frame count or palette if needed. The GIF loop is rounded to the nearest 10 ms. If it cannot preserve motion within the budget, publishing fails with an error.
- **GIF input.** An existing GIF that meets the pack limits is preserved byte for byte. You can include an optional matching `name.smooth.webp` alongside it. The publisher never invents motion by interpolating extra frames.
- **Both inputs.** The supplied GIF wins for Slack. WebP stays available for the gallery. Make sure the first pose and beats match across variants.

WebP input supports 2–120 frames with at least 16 ms per frame, loops of 80–5000 ms and at most 393,216 bytes. The publisher records it as compact `webp` when it meets the smaller budget and as `smooth` otherwise. Compatible GIF inputs have 2–50 frames, at least 40 ms per frame, a loop of at most 5 seconds and a file size under 128,000 bytes. These are publisher limits. Slack can also accept other uploads. See [Slack's instructions](https://slack.com/help/articles/206870177-Add-custom-emoji-and-aliases-to-your-workspace).

## Run locally

From the extracted noodles folder, run

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [the gallery](http://127.0.0.1:8080/web/gallery.html). Use the slash key to search, heart an emoji, preview at chat size or download a GIF. Under Packs, open a pack and choose Get pack to export a self-contained public directory. Unzip before hosting.

## Publish your own collection

Use a current Python with Pillow and WebP support. For an isolated setup, install with

```sh
python3 -m venv .venv
.venv/bin/python -m pip install Pillow
```

On Windows use `.venv/Scripts/python.exe`. Copy the example folder, edit its source.json and add your own 128 × 128 animated WebP or GIF files named by shortcode. Set the actual author and license for your art. For the original 24, keep the MIT notice. Imported artwork keeps the license in its own pack. Provide LICENSE.txt and NOTICE.txt alongside source.json to include verified notices. For a static PNG, set the source entry’s `still` field to true and include its 128px PNG instead of a GIF. Run these commands from the kit root.

```sh
.venv/bin/python tools/publish.py examples/input my-repo dance 1
.venv/bin/python tools/verify.py my-repo
python3 tools/serve.py my-repo
```

Choose Add repo in the gallery and paste `http://127.0.0.1:8091/index.json`. Search for dance to see the newly connected pack. Use release 2 to update your catalog. Publishing preserves the old directory. Only feed trusted local files to the publisher. Validate in staging before deploying.

GitHub Pages publishes the site on pushes to `main`. The [workflow](.github/workflows/pages.yml) places the web files at the site root and the [sample catalog](https://usenoodles.dev/repository/index.json) under `repository/`. Rebuild and commit the docs and starter kit when changing their sources.

To self-host, publish just web/ and repository/ as siblings on a static HTTPS host. Serve JavaScript modules as text/javascript or application/javascript. Open /web/. The default catalog path in web/gallery.html points to ../repository/index.json. Replace the repository or change that path to use another catalog. The featured words depend on the bundled IDs and disappear if they are absent. To host just a repository, upload its contents and share the index.json URL. Enable anonymous cross-origin reads on public catalog, pack and media files. Do not expose private folders through this server.

Suggested caching for immutable releases is `Cache-Control: public, max-age=31536000, immutable`. Revalidate index.json and unversioned web files. Use gzip or Brotli for JS, CSS and JSON. Preserve the original bytes during deployment. The standalone HTML includes every file for offline use. Deploy the folder version for on-demand loading.

## Synchronized embedding

Create one player per page and one canvas per visible copy. Pass a verified Blob, a rendition key, a format and the common loop duration to the player. Use a 128 × 128 backing surface and size in CSS. For the complete selection, reduced-motion, visibility and error handling see web/app.js. This sample assumes a visible animated entry with loopMs and motion enabled.

```js
import { createPlayer } from './web/player.js'
import { asset } from './web/reader.js'
const player = createPlayer()
async function mount(canvas, entry, format) {
  canvas.width = canvas.height = 128
  canvas.setAttribute('role', 'img')
  canvas.setAttribute('aria-label', entry.alt)
  const media = await asset(entry, format)
  await player.attach(canvas, entry.key + '.' + format, format, entry.loopMs, media)
  return () => player.detach(canvas)
}
```

## Basic embedding with native image timing

```js
import { catalog, openPack, asset, formats, reference } from './web/reader.js'
const repo = await catalog(new URL('./repository/', location.href))
const pack = await openPack(repo.packs[0])
const emoji = pack.emoji[0]
const img = document.createElement('img')
img.alt = emoji.alt
img.width = img.height = 32
const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches
for (const format of formats(emoji, animate, true, true, "SVGAnimateTransformElement" in window)) {
  let url
  try {
    url = URL.createObjectURL(await asset(emoji, format))
    img.src = url
    await img.decode()
    break
  } catch {
    if (url) URL.revokeObjectURL(url)
    img.removeAttribute('src')
  }
}
document.body.append(img.hasAttribute('src') ? img : reference(emoji).text)
// Call URL.revokeObjectURL(img.src) when removing the image.
```

## Check interoperability

```sh
node --test tools/maker/core.test.mjs
node tools/test.mjs
.venv/bin/python tools/maker/test.py
.venv/bin/python tools/verify.py repository examples/message.json
.venv/bin/python tools/test_publish.py
```

These are local functional tests. The Swift and Kotlin readers were tested on a Mac, not on a phone. An external Slack workspace has not been tested. The JavaScript checks use a modern Node runtime with Web Crypto. Python independently decodes each frame of the sample. See [Core](NOODLE.md) for one file and [Packs](SPEC.md) for hosted collections. The template, example code, original assets and spec use the MIT license in LICENSE. The locally bundled Latin subset of [Josh Puckett’s Allo](https://allo.joshpuckett.me/) 1.2.5 uses the SIL Open Font License in web/OFL.txt. Its weight varies, roundness is 85 and optical size is 20. Fallback fonts cover additional languages.

## Recreate the sample art

The original code in tools/draw.cjs uses sharp 0.35.6 to draw 36 GIF frames and 87 smooth frames per emoji. The optional development command below regenerates fixtures in a disposable copy of the kit. It replaces the bundled art, manifests and sample message. Encoder versions can change the digests. Never use it to replace an already published release.

```sh
npm install --no-save sharp@0.35.6
.venv/bin/python tools/pack.py --draw
.venv/bin/python tools/smooth.py
node tools/vector.cjs
```

## Agent integration

The mcp folder contains a read-only stdio server. It indexes the bundled repository by default. Add additional local folders or public HTTPS catalogs to mcp/sources.json. See [the MCP guide](mcp/README.md) for setup, workspace mappings and tests.

## Adding SVG animation

Supply a matching `name.svg` alongside `name.gif` in a source folder. See `examples/input/dance.svg` and SPEC.md section 3.1. The publisher checks the restricted SVG profile and records the file hash. The full gallery exports SVG separately and in pack downloads. GIF stays available for Slack and the Slack preview. A typical SVG editor may include unsupported metadata or styles. Export simple paths and local SMIL tracks.

For the sample set, run tools/vector.cjs last. It uses the original drawing functions to sample poses and builds native animation tracks. Regenerating any pack changes its key. Update example references and workspace aliases accordingly.
