# JavaScript

Preview a trusted Noodle in a browser with two files and no dependencies.

## Run the example

[Download the starter kit](Noodles-Starter.zip), unzip it and open `examples/index.html`. Pick either sample from the same folder. The browser reads the file locally.

## Display an emoji

Load `read-noodle.js` before the example script. The picture element picks WebP when available and motion is enabled. Its PNG fallback works for every Noodle.

<!-- browser -->

## Read the archive

Core stores each file uncompressed. This small reader walks local ZIP headers and returns two image blobs, a suggested name and a description. For user uploads, use a full ZIP reader and enforce the [validation limits](#validation) first.

<!-- reader -->

## Reuse images

Keep one object URL per image while it’s on screen. Revoke it after the last copy is removed. See [Playback](#playback) for timing across copies.
