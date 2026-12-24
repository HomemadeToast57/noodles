# Noodle Packs

**Optional collection profile for Noodles Core**

For one emoji, implement [Noodles Core](NOODLE.md). It supports still and animated images up to 256 px. This optional profile adds hosting, discovery and synchronized playback for collections using 128 px renditions. A pack can publish separate asset URLs for clients to fetch individually. Packs use GIF timing for animated entries. Core uses the timing in the WebP.

A team can publish a folder, paste its URL into a picker and use a reaction. A second team can mirror that folder without asking a registry for a namespace. A chat message can identify the exact artwork even if both teams use the same shortcode.

The format has three independent parts. A catalog tells a browser what is available. A pack describes an immutable release. An optional reference identifies one emoji in a message. An importer can implement the first two without changing its chat protocol.

## 1. A complete example

The included repository is the executable example. Open `repository/index.json`, follow `moods/1/pack.json` and look up `dance`. The first catalog record is

```json
{
  "path": "moods/1/pack.json",
  "bytes": 5035,
  "sha256": "0a44e3aa7f989cb8389f065e30596f0488268ebbe993f1c7d3e34e21052aea22"
}
```

An app that supports structured messages can put this object in a reaction field or an inline segment.

```json
{
  "version": 1,
  "pack": "0a44e3aa7f989cb8389f065e30596f0488268ebbe993f1c7d3e34e21052aea22",
  "id": "dance",
  "text": ":dance:"
}
```

Keep the text in the ordinary message body for legacy clients. A compatible receiver searches installed or attached manifests by digest, then looks up the ID within that manifest. If the receiver has neither, it displays the text. It never substitutes its own unrelated dance.

## 2. Publishing rules

MUST indicates a requirement. SHOULD is the recommended default. Catalogs and manifests MUST be UTF-8 JSON objects, without a byte order mark, with unique property names. All fields below are required unless marked optional. Producers MUST use integer version 1. Consumers MUST reject unsupported versions and ignore additional fields, including unfamiliar media variants. Extensions cannot change the meaning of existing fields. String limits count Unicode code points. Labels MUST contain visible text. Treat all labels as plain text.

| Object | Requirements |
| --- | --- |
| Catalog | At most 32,768 bytes. Integer `version`, `name` of 1–100 characters and `packs` array of 1–64 records with unique paths. |
| Catalog record | A file record plus `path` matching `^[a-z][a-z0-9-]{0,39}/[1-9][0-9]{0,7}/pack[.]json$`. The two directories denote a local slug and release number. |
| File record | `bytes` is a positive integer counting the file after HTTP content decoding. `sha256` is the 64 lowercase hex digits of SHA-256 of those exact bytes. |
| Pack | At most 131,072 bytes. Integer `version`, `name`, `author` and `license` strings of 1–100 characters each, and an `emoji` array of 1–128 entries. Use an SPDX license identifier where possible. A license applies to all artwork in a pack. Optional `notices` maps `LICENSE.txt` and/or `NOTICE.txt` to file records for siblings of pack.json, each up to 65,536 bytes. Verify and preserve notices when exporting. Ship all required notices with the repository. |
| Entry | Unique `id` matching `^[a-z][a-z0-9_-]{0,39}$`, `alt` of 1–160 characters describing the expression or action, `tags` array of 0–24 search terms of 1–40 characters each, and `files` object. |
| Files | `png` and `gif` file records, plus optional `webp`, `smooth` and `svg` records. The `smooth` key resolves to `{id}.smooth.webp` and all other supported keys to `{id}.{format}` beside the manifest. See section 3 for limits. No user-supplied asset URLs. A still-only entry sets `still: true` and supplies only PNG. |
| Reference | Integer `version`, `pack` equal to the manifest digest, `id` equal to an entry ID, and plain `text` equal to the ID wrapped in colons. Compare IDs and digests literally. |

Animated entries SHOULD include `loopMs`, an integer of 80–5000 milliseconds equal to the GIF cycle. Use section 3.2 to align all other variants. Optional `source` records in the examples identify upstream inputs by archive member or source URL and original SHA-256. Treat provenance as untrusted descriptive metadata. Never fetch it as part of playback. A hash confirms byte identity relative to the manifest. It does not prove permission.

The public entry point is a direct HTTPS URL ending in `/index.json`. A picker MAY append that filename to a directory URL. Loopback HTTP is for development. Public URLs omit credentials, queries and fragments. Resolve only the relative paths above, on the catalog origin. Clients MUST NOT follow redirects, send credentials or execute pack content. Fetch only user-selected repositories or sources explicitly configured by the app operator. Public web catalogs SHOULD allow anonymous cross-origin GET requests for JSON and media.

Publish images first, then their manifest, then atomically replace the catalog. Never overwrite an existing release. A mirror MUST preserve bytes, including line endings. Reformatting a manifest creates a new digest. Recognition of unchanged images across releases is a local optimization using file digests. A pack rename changes its release identity. A client MAY group revisions by catalog URL and slug, but MUST retain the original reference in message history. Favorites in the demo are pinned to a release.

## 3. Media and playback

The same reaction can be distributed at multiple frame rates. Every variant MUST have a 128 × 128 canvas. Animations MUST loop indefinitely with a cycle no longer than 5 seconds. All variants MUST communicate the same action. Use transparency, avoid flashing and keep the subject readable at 16px. Align loop timing across renditions as closely as their time bases allow.

| File key | Encoding | Frame count | Minimum frame delay | Maximum bytes |
| --- | --- | ---: | ---: | ---: |
| `png` | Single representative still | 1 | — | 127,999 |
| `gif` | Animated GIF for Slack and legacy clients | 2–50 | 40 ms | 127,999 |
| `webp` | Optional compact animated WebP | 2–50 | 40 ms | 127,999 |
| `smooth` | Optional high frame rate animated WebP | 2–120 | 16 ms | 393,216 |
| `svg` | Optional declarative SVG animation | Continuous | Timeline | 65,536 |

For smooth, fluid motion, authors SHOULD render from original poses or continuous curves. A 60 fps target uses alternating 16 and 17 ms delays by rounding each cumulative presentation timestamp, avoiding drift. For example, the included WebP has 87 frames over 1,450 ms. The GIF has 36 frames over 1,440 ms. Do not duplicate frames to advertise a higher rate. The time budget is independent of the host display refresh rate.

The [Slack upload guide](https://slack.com/help/articles/206870177-Add-custom-emoji-and-aliases-to-your-workspace) recommends transparent square images under 128 KB and allows up to 50 GIF frames. The exact canvas, frame delays, duration and separate smooth rendition are Noodle Packs decisions. No single FPS is required of all apps.

1. Reserve display space. Use the alt label for assistive technology. Prefer PNG for reduced motion or explicit pause.
2. In vector mode, compatible clients SHOULD try a verified `svg` first. If absent, unsupported or rejected, fall back to raster images. A client with WebP support SHOULD select `smooth` if its bandwidth and decode budget allow. In Compact mode or after a failure, prefer the smaller supported base animation and try another available base format before PNG, then text. A low-data client MAY go straight to PNG. Only request visible animations and cache them by digest. Clients that do not recognize the `smooth` key ignore it.
3. Check byte limits, exact lengths and hashes before exposing media. Publishers MUST validate format, canvas, timing and frame count. Consumers of untrusted media SHOULD revalidate before decoding and impose decoded memory and time budgets. An 87-frame 128px RGBA animation can occupy 5.44 MiB when fully decoded. Prefer streaming decode and bounded caches. The web demo checks the headers and relies on browser decoding. Use the separate verifier for publishing.
4. A failed variant MUST NOT be displayed. A bad manifest invalidates that pack. Apps MAY reject a whole catalog on import failure. Keep previously verified releases if the source goes offline.

The checksums detect changed files relative to the catalog. They do not prove who authored a catalog. Never grant an origin trust because it claims an author's name. Repositories can observe image requests. Do not resolve arbitrary links embedded in messages. A production service accepting uploads needs independent moderation, isolated media validation and network controls.

### 3.1. Animated SVG profile

A publisher MAY include an optional `files.svg` record with the same byte length and SHA-256 fields as the raster entries. It identifies a sibling file named `{id}.svg`. Use the media type `image/svg+xml`. The included `dance.svg` is an example. The image defines its own timeline. A browser can interpolate continuously at its available refresh rate. This profile uses a strict subset of [SVG animation](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/animateTransform), also called SMIL. It requires no JavaScript animation runtime.

* A file MUST be an ASCII subset of UTF-8 XML using double-quoted attributes, with no XML declaration, entity references, comments, DTDs, text content except whitespace, namespace prefixes or processing instructions. The only namespace is the root default SVG namespace. No external references, links, styles, scripts, handlers, fonts, filters or embedded media.
* The root MUST be `svg` with `xmlns="http://www.w3.org/2000/svg"`, `width="128"`, `height="128"` and `viewBox="0 0 128 128"`. Root `stroke-linecap` and `stroke-linejoin` may be `round`. A root or group may contain `g`, `path` and `ellipse`. Groups may carry one translate, rotate or scale transform. Shapes use path data `d` or the ellipse coordinates `cx cy rx ry`, plus optional `fill`, `stroke` and `stroke-width`. Colors are six-digit hex or `none`.
* Use at least one and at most 32 animation elements. A group may contain `animateTransform` targeting its own `transform`, with type `translate`, `rotate` or `scale`. A shape may contain `animate` targeting its own path geometry or ellipse coordinates. Each track MUST supply `attributeName`, `dur` in integer milliseconds from 200ms through 5000ms, `repeatCount="indefinite"` and `values` with 2–121 semicolon-separated values. Interpolate between compatible poses and align loop endpoints. Use decimal numbers without exponents. Limit the tree to 256 elements and depth 24. Unlisted elements and attributes are outside this profile.
* Check the byte limit, digest and restricted grammar before rendering. Use an [isolated image context](https://developer.mozilla.org/en-US/docs/Web/SVG/Guides/SVG_as_an_image) such as an img element. Never inject third-party markup into the application DOM. Use the still PNG when motion is disabled. Clients unable to validate SVG MUST skip it. Applications accepting public uploads should add independent review, processing limits and sandboxing.

The entries in `web/reader.js` and `mcp/vector.py` check this subset. The checks are deliberately restrictive and do not replace a complete XML or path syntax validator. A conforming pack MUST also retain the GIF and PNG for clients without SVG animation support.

### 3.2. Synchronized playback

A client claiming synchronized playback MUST present all animated copies of a given reference in one scene at the same normalized phase. Use one time sample per presentation tick. Playing a new copy, returning to the viewport, unpausing, resuming a background tab or switching quality MUST join the current phase. A missed frame must not delay later frames. Respect reduced motion and explicit pause first.

Use Unix milliseconds as the common epoch. Let `D` be the entry's `loopMs` or, if omitted, the sum of the verified GIF delays. Use `p = ((now % D) + D) % D / D`. An implementation MAY advance a monotonic clock from an epoch sample and resample after sleep or clock changes. Avoid network requests to a shared time service. Hosts with clock skew, differing refresh rates or delayed presentation can disagree. Matching phase across separate machines is best effort. The guarantee is local to a synchronized presentation.

For a rendition with intrinsic length T use p × T as the playhead. Pick the first frame whose cumulative end time is strictly greater than the playhead. Use fractional time for vector interpolation. All tracks in the synchronized SVG profile share one loop. Publishers MUST align the starting pose and key beats across renditions. A static poster has no playhead. A basic image viewer or exported GIF has no synchronization obligation.

| Test | Expected presentation |
| --- | --- |
| D = 1440, time = 360 or 1800 | 25% of the cycle for every copy |
| Same phase on a 1450 ms WebP | 362.5 ms into the WebP |
| D = 1440, time = 1440 | First frame, including a copy just added |
| Delays of 40, 40, 80 ms, time = 80 | Third frame |
| Motion disabled | Verified poster, then text on failure |

The example player in `web/player.js` shares a decoded source per visible rendition and one clock across the page. It draws verified vector geometry through Canvas, without inserting pack markup. It decodes GIF and WebP subframes, applies disposal rules and retains an atlas while visible. A 120-frame 128px atlas can use 7.5 MiB of RGBA memory before overhead. Mobile implementations should bound concurrent decodes and atlas memory, drop offscreen data and use a poster under load. Frame selection is normative for this profile. Canvas, atlases and JavaScript are implementation choices.

### 3.3. Slack interoperability

Authoring and distribution are separate. A creator MAY supply an animated WebP and an optional matching restricted SVG. The reference publisher creates the required GIF and PNG at build time if the creator provides only the WebP. A compatible existing GIF MAY be supplied directly. The gallery keeps the original WebP bytes. A Slack upload MUST use the GIF for motion or the PNG for a still. A recipient needs no Noodles software to view the uploaded file in Slack.

The GIF MUST meet the limits in section 3. Derive the GIF from the source timeline, preserving held poses and the loop length to the nearest 10 ms. Recheck encoded bytes, frame count and delays after conversion. If conversion cannot meet the profile, report it to the creator and allow an authored GIF. Never silently label a still as an animation.

Shortcodes are local to the Slack workspace. An uploader can choose a different name. A client MUST NOT claim the reaction is installed until the target workspace confirms it. Slack controls playback of uploaded files. The synchronized player guarantee applies only to clients implementing section 3.2.

## 4. Interchange beyond one app

For transport without a shared repository, a sender SHOULD attach the exact manifest and selected media through the chat system's native attachment mechanism, subject to distribution rights. Attachments are matched by digest. Recipients verify the manifest against the reference, then the chosen file against its record. Do not attach an entire pack by default. The transport, moderation, consent and retention policy belong to the host app. This profile does not define a message envelope or require a new URI scheme.

| Target | Minimal adapter |
| --- | --- |
| Web | Load one catalog, open the needed pack, display verified bytes as an image and revoke unused object URLs. See web/reader.js for basic display and web/player.js for sync. |
| iOS | Decode the JSON in Swift. Play the verified GIF with [Image I/O](https://developer.apple.com/documentation/imageio/cganimateimageaturlwithblock(_:_:_:)). Use the PNG for reduced motion. |
| Android | On API 28+ use [ImageDecoder](https://developer.android.com/reference/android/graphics/ImageDecoder) and start or stop the animated drawable with visibility. |
| Windows | A XAML client can use [BitmapImage playback](https://learn.microsoft.com/en-us/uwp/api/windows.ui.xaml.media.imaging.bitmapimage.play) with the GIF. |
| Slack | Download the GIF or still PNG, then [add a workspace emoji](https://slack.com/help/articles/206870177-Add-custom-emoji-and-aliases-to-your-workspace) if permitted. Preserve the chosen local alias. |
| Matrix | Import bytes into Matrix media, map IDs and descriptions into [image packs](https://spec.matrix.org/v1.20/changelog/v1.19/), and retain the digest mapping locally. |
| Mastodon | Map the ID to a local shortcode and publish the animation and [static counterpart](https://docs.joinmastodon.org/entities/CustomEmoji/). |

These are implementation directions. The included readers implement web and local file workflows. A client has to opt in for inline rendering or native reactions. Installing a pack does not extend Unicode or an operating system keyboard.

## 5. Conformance

A conforming importer can resolve the positive fixture, reject a changed file and a duplicate ID, honor reduced motion, and preserve a reference across a byte-for-byte mirror. See the JavaScript and Python tests in the kit.
