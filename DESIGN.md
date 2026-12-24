# What should a Noodle guarantee?

A person should be able to move an emoji from a self-hosted pack to a chat and see the same artwork, on the same beat, with the correct credit. A basic client should be able to show it with a JSON reader and an image view.

## Where to draw the boundaries

1. **Identify the artwork.** Shortcodes are aliases scoped to a workspace. Use a portable, immutable reference and plain fallback text in messages. Two repositories can both have `:dance:`. A mirror can move servers and keep its identity. The pack profile pins the manifest digest and ID.
2. **Publish once.** Allow a folder on any HTTPS server. Publish static JSON, assets, provenance and license notices. No accounts, central naming authority or runtime service. Keep original SVG, Lottie or other editable files in the creator’s workflow. A build tool can generate safe renditions. Keep scripts and untrusted active document features out of the picker.
3. **Deliver for the actual host.** Every emoji needs a meaningful still, alt text and text fallback. Allow optional restricted vector animation for crisp scalable loops. Expose frame count, encoded bytes, MIME type, dimensions and digest per variant. Keep GIF exports in a Slack compatibility profile. Core uses an animated WebP. The optional pack profile requires a GIF for animated entries.
4. **Define timing independently of format.** Share one loop length in milliseconds. Use elapsed time to seek into the loop, even when another copy appears halfway through. Different actions keep their own rhythms. Reduced motion wins. The browser, native app or embed must implement sync. A bare file cannot coordinate other players.
5. **Leave discovery open.** Basic clients fetch a catalog. Larger catalogs should offer optional small, cacheable search indexes and fetch individual packs on demand. An MCP server can federate searches across explicitly connected repos, deduplicate mirrors and return a verified file for a named destination. Keep posting privileges separate.

## Why preserve multiple renditions?

Median file size in decimal KB across the same 24 Noodles Studio designs.

| Rendition | Typical size | What it buys |
| --- | ---: | --- |
| Restricted animated SVG | 3.1 KB | Curves and continuous interpolation for simple shapes |
| Still PNG | 5.7 KB | Reduced motion and immediate preview |
| Compact WebP | 44.5 KB | 36 raster frames |
| GIF | 58.6 KB | 36 frames for chat compatibility |
| Smooth WebP | 107.2 KB | 87 frames for smoother motion |

These are file sizes before transport compression. The two WebP rows have different frame budgets. Size alone says little about CPU, decoder memory or perceived quality. A 120-frame 128px raster atlas can take 7.5 MiB even when the transfer was under 200 KB. The gallery currently loads visible media and all 25 pack manifests, about 921 KB of JSON before HTTP compression. The standalone HTML is for offline use only.

The [WebP FAQ](https://developers.google.com/speed/webp/faq) covers browser support and decode tradeoffs. [Slack’s upload rules](https://slack.com/help/articles/206870177-Add-custom-emoji-and-aliases-to-your-workspace) explain the GIF export. [Google’s Noto collection](https://googlefonts.github.io/noto-emoji-files/?view=docs) illustrates one publisher offering multiple representations.
