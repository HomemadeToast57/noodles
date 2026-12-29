# Playback

A still Noodle only needs its PNG. An animated one also has a WebP that defines the loop, including the delay for each frame.

## Native playback

Use the same image URL and bytes for every copy in a document. Most pickers can use an ordinary image element. If motion is off or WebP is unavailable, display the PNG. The [JavaScript example](https://usenoodles.dev/docs.html#javascript) handles these choices with a picture element.

## Explicit synchronization

Native playback doesn’t guarantee frame alignment across renderers. If every copy must show the same frame, use one clock for the whole app. Sum the frame delays once and calculate the current position whenever you draw.

```js
// Frame end times in milliseconds, measured from the start.
function frameAt(clockMs, ends) {
  const position = clockMs % ends[ends.length - 1]
  return ends.findIndex(end => position < end)
}
```

For delays of 100, 200 and 100 ms, the end times are `[100, 300, 400]`. At 650 ms, the position is 250 ms into the loop. Every copy draws the second frame, including a new copy added at that instant.

## Respect motion settings

Show the PNG when paused. On resume, compute the current frame from the shared clock. Skip hidden copies and reuse decoded frames across identical emoji. See the [image limits](https://usenoodles.dev/docs.html#validation/images) for allowed delays and loop lengths.
