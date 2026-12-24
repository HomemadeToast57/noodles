# Playback compatibility

Local tests on macOS. The hosted gallery runs on a loopback HTTP server. For remote deployment use HTTPS. These results cover the tested versions and examples. They are not a guarantee for embedded browsers, older releases or third-party players.

| Platform | Playback and synchronization | Method |
| --- | --- | --- |
| Chrome 159 | Passed | Playwright with installed Chrome |
| Safari 27.2 | Passed | Local test page in Safari |
| Edge 159 | Passed | Local test page in a separate Edge process |
| Firefox 162 | Passed | Local test page in Mozilla's release with a temporary profile |
| WebKit 26.5 | Passed | Playwright WebKit |
| Mobile WebKit 26.5 and Chromium 151 | Passed | Touch and 390 × 844 viewport emulation |

The checks compare canvas pixels of a late-opening preview with a running gallery copy, compare the three GIF sample sizes, check that the vector and both WebP variants advance, switch to PNG and load `:party_blob:`, `:blob_smiley:` and `:alert:`. Chrome and Playwright WebKit also opened the offline HTML, exercised a GIF download and checked reduced-motion mode. Mobile emulation cannot establish performance or compatibility on actual iOS or Android hardware.

Playwright startup failed with its bundled Firefox build and the Edge automation window failed to paint. The standalone checks in release Firefox and Edge passed. No native Slack or Linear workspace, Windows system, mobile device or multi-device phase accuracy was tested. The checks exercise representative reactions. The independent Python verifier covers the dimensions, formats, frame delays, size limits and hashes of all files.

## Rerun

Use a disposable checkout with a recent Node.js and Playwright installed. Install the relevant Playwright browser engines. Run `node tools/browser.cjs Chrome WebKit iPhone Android` from the kit root. The test creates screenshots in the working directory. Supply `OFFLINE` as a path to the optional standalone HTML to include those checks. `Firefox` and `Edge` are also accepted, with `EDGE_PATH` pointing to an Edge executable for the latter.

For manual testing, open the hosted gallery in a fresh profile with motion enabled. Search for dance and open the first tile while it moves. Compare the gallery and preview, then compare the three small copies. Try Pause all and Play all. Check automatic playback with and without Data Saver, scroll away and back, then background the tab and return. Test a still Blob and a moving Noto reaction. Finally enable reduced motion and check that no animation starts on a new page.

## Animation conversion

The offline Maker exported 24 Studio SVGs and 24 GIFs from the bundled Noto and animated Blob collections in Chrome. All 24 vector exports kept 86 sampled frames in 1,440 ms. The median WebP size for vector inputs was 237,908 bytes. Each GIF kept its frame count and duration. These are encoded samples. A device may display fewer frames under load.

Chrome and Playwright WebKit also exercised eight cases each, covering two saved archives, an existing smooth WebP, a larger non-square WebP, a variable-delay WebP, a 1,443 ms SVG, the sample SVG and a GIF. Reopened WebPs and compatible direct WebP inputs retained their bytes. Both browsers exported a separate Slack GIF. The independent Pillow checker decoded the 64 exported archives.

The hosted gallery playback tests passed again in Chrome and Playwright WebKit on desktop and with mobile viewports. The offline gallery passed in both desktop engines. This run did not repeat native-device or separate Firefox, Edge and Safari checks.

## Automatic sizing and stills

Headless Chrome and Playwright WebKit each ran 20 local Maker cases including PNG, JPEG, single-frame GIF, WebP, SVG, animations and previously saved archives. Both browsers reopened the 20 results. The tests checked preview motion, matching canvases, the absence of playback controls on stills, the separate Slack downloads and mobile layout. The browser tests made no HTTP requests. Independent image checks decoded the archives and Slack images.

The Maker retained a 45 px icon, scaled an 8000 × 6000 JPEG to a centered 256 × 192 image on a transparent square, and accepted a PNG over 22 MB. A 640 px animated GIF retained its 24 frames and 1,440 ms loop at 256 px. The Slack export preserved a qualifying 256 px GIF byte for byte. An oversized PNG export was downscaled independently of the archive. These checks cover file generation, not Slack's downstream processing or physical mobile hardware.
