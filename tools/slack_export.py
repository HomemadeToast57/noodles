"""Build a Slack GIF from a 128px animated WebP without changing the web asset."""
from bisect import bisect_right
from io import BytesIO
from PIL import Image

def read_webp(path):
    if not 0 < path.stat().st_size <= 393216:
        raise ValueError("Expected a WebP of at most 393216 bytes")
    with Image.open(path) as source:
        if (source.format != 'WEBP' or source.size != (128,128)
                or not 2 <= source.n_frames <= 120 or source.info.get('loop') != 0):
            raise ValueError("Expected a looping 128px WebP with 2–120 frames")
        frames, delays = [], []
        for i in range(source.n_frames):
            source.seek(i)
            source.load()
            frames.append(source.convert("RGBA"))
            delays.append(source.info.get("duration",0))
        if min(delays) < 16 or not 80 <= sum(delays) <= 5000:
            raise ValueError("Expected WebP frames of at least 16ms and an 80–5000ms loop")
        return frames, delays

def _sample(delays, count):
    # Sample the actual source timeline, including held poses, and quantize
    # cumulative end times to GIF centiseconds to avoid accumulating drift.
    ends = []
    elapsed = 0
    for d in delays:
        elapsed += d
        ends.append(elapsed)
    ticks = (elapsed + 5) // 10
    if count == len(delays) and min(delays) >= 40:
        samples = [(i, (end+5)//10) for i,end in enumerate(ends)]
    else:
        samples = [(bisect_right(ends, i*elapsed/count), round((i+1)*ticks/count))
                   for i in range(count)]
    indexes, times = [], []
    last = 0
    for index,stop in samples:
        delta = (stop-last)*10
        if indexes and indexes[-1] == index:
            times[-1] += delta
        else:
            indexes.append(index)
            times.append(delta)
        last = stop
    return indexes, times

def _indexed(rgba, colors):
    # Reserve a separate transparency index. GIF can only express binary alpha.
    image = rgba.convert("RGB").quantize(colors-1, dither=Image.Dither.NONE)
    image.paste(colors-1,mask=rgba.getchannel("A").point(lambda a: 255 if a<128 else 0))
    image.info["transparency"] = colors-1
    return image

def slack_gif(frames, delays):
    maximum = min(50, len(frames), ((sum(delays)+5)//10)//4)
    for colors, budgets in [(128,[maximum,40,32,24,18,12]),(64,[16,12,8,5,3,2])]:
        cache = {}
        for count in dict.fromkeys(min(maximum,n) for n in budgets):
            indexes,times = _sample(delays,count)
            if len(indexes) < 2:
                continue
            for i in indexes:
                if i not in cache:
                    cache[i] = _indexed(frames[i],colors)
            images = [cache[i] for i in indexes]
            data = BytesIO()
            images[0].save(data,format="GIF",save_all=True,append_images=images[1:],
                           duration=times,loop=0,disposal=2,transparency=colors-1,optimize=False)
            if data.tell() >= 128000:
                continue
            with Image.open(data) as result:
                if 2 <= result.n_frames <= 50:
                    return data.getvalue()
    raise ValueError("Could not make a moving Slack GIF within budget. Supply a matching .gif.")
