# Validation

Check these limits before accepting a [Noodles Core](https://usenoodles.dev/docs/core.md) upload. The starter kit readers assume trusted files.

## Archive

- Limit the input to 2,000,000 bytes. Read ZIP32 in memory. Never extract paths from an upload to the filesystem.
- Accept two to five regular stored entries. Require `manifest.json` and `static.png` exactly once. Allow `animated.webp` once. Allow `fallback.gif` and `animated.svg` only alongside that WebP. Use exact ASCII names at the root. No directories, links, encryption, data descriptors, extra fields, comments, nested archives or duplicate names.
- Use a single disk, zero flags and contiguous local entries in central directory order. Check bounds before allocating, match local and central records and verify CRCs. A checksum cannot establish authorship.
- Limit `manifest.json` to 16,384 bytes. Reject invalid UTF-8, invalid JSON, non-object manifests, missing required fields, incorrect types and blank alt text. Count Unicode code points. Treat metadata as plain text. Require integer version `1`. Ignore extra keys and never use them for external lookups.

## Images

| Member | Maximum bytes | Validation |
| --- | ---: | --- |
| animated.webp | 393,216 | Square matching the PNG, infinite loop, 2–120 frames, at least 16 ms each, one loop totals 80–5,000 ms |
| static.png | 327,680 | One square PNG, 1–256 pixels per side, no APNG animation chunks |
| fallback.gif | 127,999 | Optional 128 × 128 looping GIF, 2–50 frames, 40 ms minimum delay, 5 s maximum loop |
| animated.svg | 1,048,576 | Optional self-contained vector version of the same loop |

For animated files, derive the loop length by adding the millisecond durations of the WebP animation frames. Reject invalid timing even if metadata claims a valid duration. For smooth vector exports, aim for 60 samples per second within the frame and byte limits. Round cumulative frame boundaries to whole milliseconds so the complete loop keeps its duration. Respect held poses and variable delays. Do not duplicate frames to claim a higher frame rate.

Decode the required images within resource limits. Check the actual canvas, frame bounds and timing. A production service should isolate decoders and bound memory, CPU time and concurrent work. Treat optional files as opaque and discard them unless explicitly supported. Validate them separately before use. Never inject SVG or metadata into app markup.

Apps may generate smaller delivery sizes or destination-specific exports after validation.

## Library URLs

For public libraries, use HTTPS except on loopback for local testing. Reject embedded credentials, queries, fragments and redirects. Omit credentials on every request. Server-side clients should restrict network destinations independently.

Set a client budget for the UTF-8 JSON index and enforce it while reading. Check the index before downloading any files. Accept only unique filenames matching `^[a-z][a-z0-9_-]{0,39}\.noodle$` beside the index. Reject paths and external URLs. Confirm each name against its file’s manifest. Limit concurrent requests and memory use. Keep the previous index if a refresh fails.
