# JavaScript

Preview a trusted Noodle in a browser with two files and no dependencies.

## Run the example

[Download the starter kit](https://usenoodles.dev/Noodles-Starter.zip), unzip it and open `examples/index.html`. Pick either sample from the same folder. The browser reads the file locally.

## Display an emoji

Load `read-noodle.js` before the example script. The picture element picks WebP when available and motion is enabled. Its PNG fallback works for every Noodle.

```html
<h1>Preview a Noodle</h1>
<label>Choose <b>hype.noodle</b> or <b>fire.noodle</b> from this folder.<br>
  <input type="file" accept=".noodle">
</label>
<p aria-live="polite">
  <picture hidden>
    <source type="image/webp" media="(prefers-reduced-motion: no-preference)">
    <img width="64" height="64" alt="">
  </picture>
  <span>Waiting for a sample…</span>
</p>
<script src="read-noodle.js"></script>
<script>
  const picture = document.querySelector('picture')
  const source = document.querySelector('source')
  const image = document.querySelector('img')
  const label = document.querySelector('span')

  document.querySelector('input').onchange = async event => {
    const [file] = event.target.files
    if (!file) return
    try {
      const { name, alt, still, animation } = readNoodle(await file.arrayBuffer())
      URL.revokeObjectURL(image.src)
      URL.revokeObjectURL(source.srcset)
      source.srcset = animation ? URL.createObjectURL(animation) : ''
      image.src = URL.createObjectURL(still)
      image.alt = alt
      label.textContent = ':' + name + ':'
      picture.hidden = false
    } catch {
      picture.hidden = true
      label.textContent = 'Could not read this sample. Try one from the starter kit.'
    }
  }
</script>
</html>
```

## Read the archive

Core stores each file uncompressed. This small reader walks local ZIP headers and returns two image blobs, a suggested name and a description. For user uploads, use a full ZIP reader and enforce the [validation limits](https://usenoodles.dev/docs.html#validation) first.

```js
// For trusted samples only. Enforce VALIDATION.md before accepting uploads.
function readNoodle(buffer) {
  // Core uses stored ZIP entries. Their bytes follow each local header.
  const view = new DataView(buffer)
  const text = new TextDecoder('utf-8', { fatal: true })
  const files = new Map()
  let offset = 0
  while (view.getUint32(offset, true) === 0x04034b50) {
    if (view.getUint16(offset + 6, true) || view.getUint16(offset + 8, true)) {
      throw new Error('Expected a stored ZIP entry with zero flags')
    }
    const size = view.getUint32(offset + 18, true)
    const length = view.getUint16(offset + 26, true)
    const name = text.decode(new Uint8Array(buffer, offset + 30, length))
    offset += 30 + length + view.getUint16(offset + 28, true)
    files.set(name, new Uint8Array(buffer, offset, size))
    offset += size
  }

  const { version, name, alt } = JSON.parse(text.decode(files.get('manifest.json')))
  if (version !== 1 || !files.has('static.png')) throw new Error('Invalid Noodle')
  const still = new Blob([files.get('static.png')], { type: 'image/png' })
  const animation = files.has('animated.webp')
    ? new Blob([files.get('animated.webp')], { type: 'image/webp' })
    : null
  return { name, alt, still, animation }
}
```

## Reuse images

Keep one object URL per image while it’s on screen. Revoke it after the last copy is removed. See [Playback](https://usenoodles.dev/docs.html#playback) for timing across copies.
