"""Pack the supplied character sheets into aligned transparent game atlases."""

from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Nexus_Ascension_Assets_V3/Nexus_Ascension_Assets/skins"
OUTPUT = ROOT / "game/assets/images"
SIDE = 144


def transparent(frame, background):
    if background is None:
        alpha = frame.getchannel("A").point(lambda value: 0 if value < 12 else value)
    else:
        rgb = frame.convert("RGB").split()
        if background == "white":
            mask = ImageChops.darker(ImageChops.darker(*rgb[:2]), rgb[2])
            mask = mask.point(lambda value: 255 if value >= 220 else 0)
        else:
            mask = ImageChops.lighter(ImageChops.lighter(*rgb[:2]), rgb[2])
            mask = mask.point(lambda value: 255 if value <= 19 else 0)
        # Flood from the exterior to leave enclosed details such as teeth intact.
        padded = Image.new("L", (frame.width + 2, frame.height + 2), 255)
        padded.paste(mask, (1, 1))
        ImageDraw.floodfill(padded, (0, 0), 128)
        alpha = padded.crop((1, 1, frame.width + 1, frame.height + 1))
        alpha = alpha.point(lambda value: 0 if value == 128 else 255)
    frame.putalpha(alpha)
    bounds = alpha.getbbox()
    if bounds is None:
        raise ValueError("Empty sprite frame")
    return frame.crop(bounds)


def pack(file, name, rows, background=None, mapping=tuple(range(16))):
    sheet = Image.open(SOURCE / f"Gengar {file}.png").convert("RGBA")
    frames = []
    for top, bottom in rows:
        for col in range(4):
            frame = sheet.crop(
                (sheet.width * col // 4, top, sheet.width * (col + 1) // 4, bottom)
            )
            frames.append(transparent(frame, background))
    # Scale all poses by the same factor to keep the character from jumping
    # in size when a pose includes a long motion trail or an attack effect.
    scale = 120 / max(max(frame.size) for frame in frames)
    atlas = Image.new("RGBA", (4 * SIDE, 4 * SIDE))
    for index, source in enumerate(mapping):
        frame = frames[source]
        frame = frame.resize(
            tuple(round(dim * scale) for dim in frame.size), Image.Resampling.LANCZOS
        )
        atlas.alpha_composite(
            frame,
            ((index % 4) * SIDE + (SIDE - frame.width) // 2,
             (index // 4) * SIDE + 132 - frame.height),
        )
    atlas.save(OUTPUT / f"gengar-{name}.webp", lossless=True, method=6)


if __name__ == "__main__":
    regular = [(i * 256, (i + 1) * 256) for i in range(4)]
    pack("Venom", "venom", [(i * 1254 // 4, (i + 1) * 1254 // 4) for i in range(4)])
    pack("Blanco", "blanco", regular, "black")
    pack(
        "Akatsuki", "akatsuki", [(0, 410), (410, 821), (821, 1254)],
        mapping=(0, 0, 1, 0, 5, 3, 5, 3, 2, 7, 11, 7, 6, 9, 10, 8),
    )
    pack(
        "Negro", "sombra", [(39, 245), (284, 480), (520, 730), (780, 1024)],
        "white", mapping=(0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 10, 10, 12, 7, 14, 15),
    )
    pack("Gorra", "rapero", regular, "black")
