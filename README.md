<a href="https://usenoodles.dev/">
  <picture>
    <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="./artwork/noodles-dark.png">
    <source media="(prefers-reduced-motion: reduce)" srcset="./artwork/noodles-light.png">
    <source media="(prefers-color-scheme: dark)" srcset="./artwork/noodles-dark.gif">
    <img alt="Noodles" src="./artwork/noodles-light.gif" width="100%">
  </picture>
</a>

<p align="center">
  <strong>An open format for custom emoji.</strong><br>
  <sub>Made by <a href="https://jacksinger.dev/">Jack Singer</a></sub>
</p>

<p align="center">
  <a href="https://usenoodles.dev/gallery.html">Gallery</a> &nbsp;·&nbsp;
  <a href="https://usenoodles.dev/docs.html">Docs</a> &nbsp;·&nbsp;
  <a href="./NOODLE.md">Core</a> &nbsp;·&nbsp;
  <a href="./SPEC.md">Libraries</a> &nbsp;·&nbsp;
  <a href="https://usenoodles.dev/Noodles-Starter.zip">Starter kit</a> &nbsp;·&nbsp;
  <a href="./VALIDATION.md">Validation limits</a>
</p>

<!-- Rebuild the banner with node tools/banner.cjs and sharp 0.35+. -->

## Why

Emoji are how online teams feel human. But every app has its own rules for custom emoji, so people keep remaking the same ones. Some apps don’t support them at all.

[Core](NOODLE.md) defines one `.noodle` file. It carries the name, alt text, a still PNG and an optional looping WebP.

[Libraries](SPEC.md) lets you share a folder of those files with one URL. Add an [index.json](examples/index.json) alongside the files.

Your app handles names, duplicates, storage and permissions. The gallery, Maker and MCP server are examples.

I hope the companies behind these apps will support it and help shape it. [Open an issue](https://github.com/HomemadeToast57/noodles/issues) to join in.

## Add an emoji to your app

Import a single `.noodle` file and keep your own picker, storage and message model. [The Core standard](NOODLE.md) fits on one page.

Open [the docs](web/docs.html) in a browser after downloading the project, or unzip the starter kit and try either example offline.

**JavaScript** · Open [examples/index.html](examples/index.html) and choose `hype.noodle` or `fire.noodle` from the same folder. The [reader](examples/read-noodle.js) requires no packages or server.

**Python** · Run `python3 examples/read_noodle.py` and open `examples/preview/index.html`. This [example](examples/read_noodle.py) reads the packaged [sample](examples/hype.noodle) using the Python standard library. It works offline without a Noodles account, gallery or repository.

**Swift and Kotlin** · Add [ReadNoodle.swift](examples/ReadNoodle.swift) or [ReadNoodle.kt](examples/ReadNoodle.kt) to your app. Neither needs a package on iPhone, iPad, Mac or Android.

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

A [still](examples/fire.noodle) has only a manifest and PNG. Both still and animated Noodles use a square canvas up to 256 px. The [animated example](examples/hype.noodle) adds WebP. The WebP contains the loop timing. Use a single stable URL for repeated copies of each image. The maker keeps an optional SVG when available and offers a separate Slack GIF export. An app can also import an entire [library](SPEC.md) from one URL.

Run `python3 tools/starter.py` to rebuild the starter kit. To regenerate the docs from the standard and examples, use Node 22.13+ and run `npm install` followed by `npm run docs`.

## Make one .noodle offline

Open [Noodle Maker](web/make.html) directly or choose Make in the gallery. Drop a PNG, JPEG, GIF, WebP or self-contained SVG. The Maker centers the image with transparent padding and picks a size up to 256 px. The Maker preserves compatible WebP bytes. It targets 60 fps for vector motion within the [Core limits](VALIDATION.md). Download the archive and reopen it in the same page. Download for Slack exports a separate square PNG or GIF under 128 KB. The whole converter runs locally. See the [single-file format](NOODLE.md) and [build notes](tools/maker/README.md). Try [the sample archive](examples/hype.noodle).

## Share a library

Open **Add library → Create a library** in the gallery, name it and select files. Extract the ZIP on an HTTPS host that supports cross-origin reads. Connect from another gallery using the folder URL.

The gallery reads the index first and fetches emoji as they come into view. You can search by filename immediately. Descriptions and animation details become searchable as files load. The gallery accepts indexes up to 2 MiB and its ZIP builder accepts 40 MiB of input. Other clients choose their own limits. Refresh a connected library under **Add library**. Use **Details** for credits or a source link when available. The build converts community images to Core archives. The build reads each bundled archive with the Core reader and records the byte positions and hashes of its images. The gallery requests just the WebP or PNG from that same file with an HTTP range request. If the server returns the full archive, the gallery verifies it and extracts the image in memory. Downloads always use the complete archive. Connected libraries need only the standard index and files. The original artwork is available separately under **Details**. The project license covers code, not third-party artwork.

## Run locally

Use Node 22.13+ and Python 3.12+. Pillow and sharp are build dependencies for the community artwork. Run the build once and repeat it when the sources change.

```sh
npm install
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install Pillow==13.0.0
python3 tools/libraries.py
python3 tools/serve.py web 8080
```

Open the [gallery](http://127.0.0.1:8080/gallery.html). Paste `http://127.0.0.1:8080/libraries/community/` into **Add library** to try a small collection. To serve a second folder of public test files on another port, run `python3 tools/serve.py path/to/library`.

The generator verifies the original artwork and builds static libraries in web/libraries/. The historical `repository/` data and pinned community images are build inputs. Each community category has its own library folder. The site uses a generated search index for the built-in artwork to avoid downloading every file on first paint. Third-party hosts need only index.json and the emoji. The Pages workflow builds the libraries before copying web/.

## Documentation for agents

[llms.txt](https://usenoodles.dev/llms.txt) points to individual Markdown guides. [llms-full.txt](https://usenoodles.dev/llms-full.txt) includes all the guides and code examples. Run `npm run docs` to regenerate them along with the HTML docs, robots.txt and sitemap. After building the libraries, run `node tools/test-discovery.mjs` to check the published links and metadata.

## Development

- Run `npm test` after building the libraries to check Core archives, artwork, search data and library handling.
- Run `python3 tools/maker/build.py` to rebuild the standalone Maker.
- See [Noodles MCP](mcp/README.md) for optional local agent search.
- Read [CONTRIBUTING.md](CONTRIBUTING.md) before proposing changes.
