"""Almost: python first.py -> first.mp4. Put mouse.webp beside this file to add the toy."""
from pathlib import Path
from subprocess import Popen, PIPE

from PIL import Image, ImageDraw, ImageFont

W, H, FPS = 960, 540, 30
font = ImageFont.load_default(size=106)
file = Path(__file__).with_name("mouse.webp")
toy = Image.open(file).convert("RGBA").resize((400, 225)) if file.is_file() else None


def draw(f):
    image = Image.new("RGB", (W, H), "#0b1521")
    pen = ImageDraw.Draw(image)
    if toy is not None:
        image.paste(toy, (513, 148), toy)
    pen.text((65, 270), "Almost", font=font, anchor="lm", fill="#fff1cf")
    end = 65 + pen.textlength("Almost", font=font) + 20
    t = min(1, max(0, (f - 9) / (39 - 9)))
    x = round(20 + (end - 20) * (3 * t**2 - 2 * t**3))
    y = round(307 + 56 * 4 * t * (1 - t))
    pen.ellipse((x - 10, y - 10, x + 10, y + 10), fill="#ff493d")
    return image


if __name__ == "__main__":
    if Path("first.mp4").exists():
        raise SystemExit("first.mp4 already exists. Rename it before rerunning.")
    command = [
        "ffmpeg", "-v", "error", "-n", "-f", "rawvideo", "-pixel_format", "rgb24",
        "-video_size", f"{W}x{H}", "-framerate", str(FPS), "-i", "pipe:0",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "first.mp4",
    ]
    with Popen(command, stdin=PIPE) as encoder:
        for frame in range(2 * FPS):
            encoder.stdin.write(draw(frame).tobytes())
    if encoder.returncode:
        raise SystemExit(encoder.returncode)
