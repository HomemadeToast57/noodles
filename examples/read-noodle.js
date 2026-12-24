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
