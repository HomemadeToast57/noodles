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
