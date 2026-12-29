# Noodles Libraries

A library is a folder of [Core files](https://usenoodles.dev/docs/core.md) and one `index.json`. Share the folder URL.

## Publish

Save this UTF-8 JSON as `index.json` in the same folder as `hype.noodle` and `fire.noodle`.

```json
{
  "version": 1,
  "name": "Team emoji",
  "noodles": ["hype.noodle", "fire.noodle"]
}
```

Use integer version `1` and a nonblank library name of up to 80 Unicode code points. Each filename must match the emoji’s manifest name plus `.noodle`. List unique filenames in display order.

A library can list any number of emoji. Each client decides how large an index to accept and how many files to fetch or cache. Each emoji has [its own size limits](https://usenoodles.dev/docs/validation.md).

## Import

Read `index.json` from the folder URL or use its direct URL. Ignore extra keys. Check the filenames before making requests. Fetch only listed files from that folder, as needed, and [validate each one](https://usenoodles.dev/docs/validation.md) before use. The app handles duplicates, name conflicts and updates.

For public hosting, use HTTPS and allow cross-origin reads for browser clients that need them.

## How a browser displays an emoji

1. The app requests `https://example.org/emoji/index.json`. The filenames are enough to search by name.
2. When `hype` scrolls into view, the app resolves `hype.noodle` relative to the index URL. It calls `fetch("https://example.org/emoji/hype.noodle")` and reads the ZIP entries in memory.
3. It uses `manifest.json` for the name and alt text. It passes the bytes of `animated.webp` to the browser as an image, or uses `static.png` for a still.

Both images travel inside `hype.noodle`. The browser needs no separate WebP request. If the app already knows the file URL, it can skip the index.
