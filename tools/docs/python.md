# Python

Python’s standard library includes a ZIP reader, so you can inspect an emoji or extract its images without installing packages.

## Run the example

Unzip the [starter kit](Noodles-Starter.zip) and run either command from its root folder.

```sh
python3 examples/read_noodle.py
python3 examples/read_noodle.py examples/fire.noodle
```

Open `examples/preview/index.html` after each run. The first command shows the bouncing star and the second shows a still flame.

## Read the archive

This function returns the manifest, optional WebP bytes and PNG bytes. It assumes a trusted sample. Enforce the [validation limits](#validation) on uploads.

<!-- python -->

## Use the result

Store the images under your own ID. Use `meta["alt"]` for the accessible description and `meta["name"]` as a suggested shortcode. See [Core](#core) for all three fields.
