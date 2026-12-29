# Swift

Read a `.noodle` on iPhone, iPad or Mac using only Foundation.

## Read the archive

Add `examples/ReadNoodle.swift` from the [starter kit](https://usenoodles.dev/Noodles-Starter.zip) to your app. It assumes a trusted sample. Enforce the [validation limits](https://usenoodles.dev/docs.html#validation) on uploads.

```swift
// For trusted samples only. Enforce VALIDATION.md before accepting uploads.
import Foundation

struct Noodle {
    let name: String
    let alt: String
    let still: Data
    let animation: Data?
}

enum NoodleError: Error { case invalid }

func readNoodle(_ data: Data) throws -> Noodle {
    // Core uses stored ZIP entries. Their bytes follow each local header.
    let bytes = [UInt8](data)
    func number(_ start: Int, _ count: Int) throws -> Int {
        guard start + count <= bytes.count else { throw NoodleError.invalid }
        return (0..<count).reduce(0) { $0 | Int(bytes[start + $1]) << (8 * $1) }
    }
    func slice(_ start: Int, _ count: Int) throws -> Data {
        guard start + count <= bytes.count else { throw NoodleError.invalid }
        return Data(bytes[start..<start + count])
    }

    var files: [String: Data] = [:]
    var offset = 0
    while try number(offset, 4) == 0x04034b50 {
        guard try number(offset + 6, 2) == 0, try number(offset + 8, 2) == 0 else { throw NoodleError.invalid }
        let size = try number(offset + 18, 4)
        let length = try number(offset + 26, 2)
        let name = String(decoding: try slice(offset + 30, length), as: UTF8.self)
        offset += 30 + length + (try number(offset + 28, 2))
        files[name] = try slice(offset, size)
        offset += size
    }

    struct Manifest: Decodable { let version: Int, name: String, alt: String }
    guard let manifest = files["manifest.json"], let still = files["static.png"] else { throw NoodleError.invalid }
    let meta = try JSONDecoder().decode(Manifest.self, from: manifest)
    guard meta.version == 1 else { throw NoodleError.invalid }
    return Noodle(name: meta.name, alt: meta.alt, still: still, animation: files["animated.webp"])
}
```

## Show an emoji

Given a file URL and an image view, choose the still when someone has turned motion down.

```swift
let noodle = try readNoodle(Data(contentsOf: file))
let reduced = UIAccessibility.isReduceMotionEnabled
let media = reduced ? noodle.still : noodle.animation ?? noodle.still

imageView.accessibilityLabel = noodle.alt
```

`UIImage(data:)` shows the PNG. To play the WebP, read its frames with `CGImageSource` from ImageIO.
