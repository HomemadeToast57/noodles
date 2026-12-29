# Getting started

Noodles is a proposed open standard for custom emoji. A `.noodle` file keeps an emoji’s name, alt text, still image and optional animation together so apps can import it without losing that information.

[Animated sample](https://usenoodles.dev/libraries/examples/hype.noodle) · [Still sample](https://usenoodles.dev/libraries/examples/fire.noodle)

## What to implement

[Core](https://usenoodles.dev/docs.html#core) defines one `.noodle` file with a name, alt text, a PNG and an optional looping WebP. Start here to support individual emoji.

[Libraries](https://usenoodles.dev/docs.html#libraries) lets an app import a whole folder of emoji from one URL. Add this only if you want to share collections.

Your app keeps its own picker, storage and permissions.

## Try it locally

[Download starter kit](https://usenoodles.dev/Noodles-Starter.zip) [Read the standard](https://usenoodles.dev/docs.html#core)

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

See the [complete JavaScript example](https://usenoodles.dev/docs.html#javascript) for URL cleanup and automatic motion preferences, or read a file with [Python](https://usenoodles.dev/docs.html#python), [Swift](https://usenoodles.dev/docs.html#swift) or [Kotlin](https://usenoodles.dev/docs.html#kotlin).

Check the [validation limits](https://usenoodles.dev/docs.html#validation) before accepting uploads. The [Maker](https://usenoodles.dev/make.html), [gallery](https://usenoodles.dev/gallery.html) and [agent search](https://usenoodles.dev/docs.html#agents) are examples of apps using the format.

## Common questions

### What’s inside a .noodle file?

It’s a ZIP archive containing `manifest.json` and `static.png`. Animated emoji also include `animated.webp`. The WebP stores the timing for each frame.

### Can I use a Noodle in Slack?

Use the Slack export in the [gallery](https://usenoodles.dev/gallery.html) or [Maker](https://usenoodles.dev/make.html). Upload the exported GIF or PNG as a custom emoji in Slack. The original `.noodle` keeps the description and still image together for apps that support the format.

### Can my team host its own emoji?

Yes. Put your files and an [index.json](https://usenoodles.dev/libraries/examples/index.json) in one folder on an HTTPS server. Share the folder URL with an app that supports [Libraries](https://usenoodles.dev/docs.html#libraries). The app controls storage and access. The Noodles gallery reads public libraries without signing in.
