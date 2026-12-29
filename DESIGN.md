# What should a Noodle guarantee?

A person should be able to move an emoji from a self-hosted library to a chat and see the same artwork, on the same beat, with the correct credit. A basic client should be able to show it with a ZIP reader, a JSON reader and an image view.

## Where to draw the boundaries

1. **Keep the artwork.** Two libraries can both have `:dance:`. Resolve names in the workspace and retain the bytes used in past messages, even after the library changes.
2. **Publish once.** Serve an index and the listed Core files from a single HTTPS folder. Keep original editable files in the creator’s workflow. Include the required artwork credits and licenses alongside the files.
3. **Deliver for the host.** Use the still PNG, the looping WebP or a validated optional SVG. Generate destination-specific exports such as a Slack GIF when needed.
4. **Share a clock.** Use the WebP frame delays and a shared clock to start late copies in sync. Respect reduced motion.
5. **Leave discovery open.** Apps can import an entire library. Search, tags, filters, permissions and interface design belong to each app. A read-only agent can search several explicitly connected libraries.

## Why preserve multiple renditions?

Median file size in decimal KB across the same 24 Noodles Studio designs.

| Rendition | Typical size | What it buys |
| --- | ---: | --- |
| Restricted animated SVG | 3.1 KB | Curves and continuous interpolation for simple shapes |
| Still PNG | 5.7 KB | Reduced motion and immediate preview |
| Compact WebP | 44.5 KB | 36 raster frames |
| GIF | 58.6 KB | 36 frames for chat compatibility |
| Smooth WebP | 107.2 KB | 87 frames for smoother motion |

These are file sizes before transport compression. The two WebP rows have different frame budgets. Size alone says little about CPU, decoder memory or perceived quality. A 120-frame 128px raster atlas can take 7.5 MiB even when the transfer was under 200 KB. The gallery keeps a search cache for bundled libraries and loads artwork as it enters the viewport.

The [WebP FAQ](https://developers.google.com/speed/webp/faq) covers browser support and decode tradeoffs. [Slack’s upload rules](https://slack.com/help/articles/206870177-Add-custom-emoji-and-aliases-to-your-workspace) explain the GIF export. [Google’s Noto collection](https://googlefonts.github.io/noto-emoji-files/?view=docs) illustrates one publisher offering multiple representations.
