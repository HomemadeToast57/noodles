# Kotlin

Read a `.noodle` on Android with the ZIP and JSON readers already built in.

## Read the archive

Add `examples/ReadNoodle.kt` from the [starter kit](https://usenoodles.dev/Noodles-Starter.zip) to your app. It assumes a trusted sample. Enforce the [validation limits](https://usenoodles.dev/docs.html#validation) on uploads. Outside Android, add the `org.json` package.

```kotlin
// For trusted samples only. Enforce VALIDATION.md before accepting uploads.
import java.io.InputStream
import java.util.zip.ZipInputStream
import org.json.JSONObject // Built into Android.

class Noodle(val name: String, val alt: String, val still: ByteArray, val animation: ByteArray?)

fun readNoodle(input: InputStream): Noodle {
    val files = mutableMapOf<String, ByteArray>()
    ZipInputStream(input).use { zip ->
        generateSequence { zip.nextEntry }.forEach { files[it.name] = zip.readBytes() }
    }

    val meta = JSONObject(files.getValue("manifest.json").decodeToString())
    require(meta.getInt("version") == 1) { "Unsupported Noodles version" }
    return Noodle(meta.getString("name"), meta.getString("alt"), files.getValue("static.png"), files["animated.webp"])
}
```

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
