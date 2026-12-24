# Getting started

Noodles is an open format for custom emoji. Import one `.noodle` file and use it in your app’s picker, messages and reactions.

<!-- preview -->

## Why Noodles?

Slack, Discord, Teams, Google Chat and Notion all have custom emoji, and each has its own rules for size, format and motion. Moving one means converting it again. Its name, alt text and the still for people who turn motion off often get lost on the way.

These apps share no standard for this. Noodles is one. A single `.noodle` carries:

- the artwork, as a PNG and an optional looping WebP that sets its own timing
- a still for reduced motion
- alt text for screen readers
- a suggested shortcode
- a format version

Each app keeps its own picker, storage and permissions. Author, license, tags and file hashes are part of [Noodle Packs](#packs). A single `.noodle` does not carry them.

## Try it locally

[Download starter kit](Noodles-Starter.zip) [Read the standard](#core)

Unzip the kit and open `examples/index.html` in your browser. Choose `hype.noodle` for the bouncing star or `fire.noodle` for a still. Both work offline with no server or package install.

## Show an emoji

Load `read-noodle.js` from the kit. Given a file from the picker and an image element, this is enough to display a trusted sample.

```js
const { alt, still, animation } = readNoodle(await file.arrayBuffer())
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const media = animation && !reduced.matches ? animation : still

image.alt = alt
image.src = URL.createObjectURL(media)
```

See the [complete JavaScript example](#javascript) for URL cleanup and automatic motion preferences, or read a file with [Python](#python), [Swift](#swift) or [Kotlin](#kotlin).

## Import into your app

1. Check the [archive and image limits](#validation) before accepting uploads.
2. Read the suggested name and accessible description from `manifest.json`. Assign your own ID and store the images.
3. Render the PNG or looping WebP using your existing image component. Send only the image you need.

That’s the entire [Core standard](#core). [Hosting collections](#packs) and [agent search](#agents) are optional.
