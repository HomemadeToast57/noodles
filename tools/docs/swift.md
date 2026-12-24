# Swift

Read a `.noodle` on iPhone, iPad or Mac using only Foundation.

## Read the archive

Add `examples/ReadNoodle.swift` from the [starter kit](Noodles-Starter.zip) to your app. It assumes a trusted sample. Enforce the [validation limits](#validation) on uploads.

<!-- swift -->

## Show an emoji

Given a file URL and an image view, choose the still when someone has turned motion down.

```swift
let noodle = try readNoodle(Data(contentsOf: file))
let reduced = UIAccessibility.isReduceMotionEnabled
let media = reduced ? noodle.still : noodle.animation ?? noodle.still

imageView.accessibilityLabel = noodle.alt
```

`UIImage(data:)` shows the PNG. To play the WebP, read its frames with `CGImageSource` from ImageIO.
