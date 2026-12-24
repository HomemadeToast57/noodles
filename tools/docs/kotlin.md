# Kotlin

Read a `.noodle` on Android with the ZIP and JSON readers already built in.

## Read the archive

Add `examples/ReadNoodle.kt` from the [starter kit](Noodles-Starter.zip) to your app. It assumes a trusted sample. Enforce the [validation limits](#validation) on uploads. Outside Android, add the `org.json` package.

<!-- kotlin -->

## Show an emoji

`ImageDecoder` plays the WebP on Android 9 and later. Set `reduced` from the system animation setting.

```kotlin
val noodle = readNoodle(contentResolver.openInputStream(uri)!!)
val media = if (reduced) noodle.still else noodle.animation ?: noodle.still

imageView.contentDescription = noodle.alt
val drawable = ImageDecoder.decodeDrawable(ImageDecoder.createSource(ByteBuffer.wrap(media)))
imageView.setImageDrawable(drawable)
(drawable as? AnimatedImageDrawable)?.start()
```
