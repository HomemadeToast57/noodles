# Getting started

Noodles is an open format for custom emoji. Import one `.noodle` file and use it in your app’s picker, messages and reactions.

<!-- preview -->

## What to implement

[Core](#core) defines one `.noodle` file with a name, alt text, a PNG and an optional looping WebP. Start here to support individual emoji.

[Libraries](#libraries) lets an app import a whole folder of emoji from one URL. Add this only if you want to share collections.

Your app keeps its own picker, storage and permissions.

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

Check the [validation limits](#validation) before accepting uploads. The [Maker](make.html), [gallery](gallery.html) and [agent search](#agents) are examples of apps using the format.
