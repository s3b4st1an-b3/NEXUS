"""Validate the supplied Ascension V3 manifest and build runtime textures.

Keeps frames separate even when downsampling, so neighbouring poses cannot
bleed into one another. Large UI spell strips remain at their authored size.
"""
import json
from pathlib import Path
from shutil import copyfile

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / "Nexus_Ascension_Assets_V3/Nexus_Ascension_Assets"
OUT = ROOT / "game/assets/images/ascension"
MANIFEST = json.loads((PACK / "manifest.json").read_text(encoding="utf-8-sig"))

WORLDS = ["bosque", "cementerio", "castillo", "cavernas", "infernal", "dimension"]
ENEMIES = ["fantasma", "murcielago", "esqueleto", "hechicero", "slime", "golem", "armadura", "demonio"]
BOSSES = ["guardian_bosque", "rey_muertos", "caballero_sombras", "coloso_cristal", "senor_abismo", "emperador_vacio"]
POWERS = ["bola_sombra", "garra_umbria", "hipnosis", "agujero_dimensional", "pulso_umbrio", "dash_fantasmal", "nexus_rage"]
LOOT = ["cristal_xp", "moneda", "cofre", "corazon", "escudo", "botas", "cristal_furia",
        "iman", "reloj", "bomba", "rayo", "doble_xp", "bendicion", "congelacion"]
EFFECTS = ["impacto", "implosion", "curacion", "escudo", "bomba_dimensional", "level_up",
           "congelacion", "telegraph", "portal", "cofre_apertura", "aturdimiento", "muerte", "fuego"]
STATES = ["idle", "move", "attack", "hurt", "death"]


def read(key):
    data = MANIFEST[key]
    with Image.open(PACK / key) as image:
        if image.size != (data["width"], data["height"]):
            raise ValueError(f"Manifest dimensions do not match file: {key}")
        return image.convert("RGBA")


def strips(keys, cell, count, out):
    texture = Image.new("RGBA", (count * cell, len(keys) * cell))
    for row, key in enumerate(keys):
        im = read(key)
        m = MANIFEST[key]
        side = m["frame_width"]
        if (m["frames"] != count or m["frame_height"] != side or
                im.size != (count * side, side) or m["anchor"] != "center"):
            raise ValueError(f"Unsupported strip layout for {key}")
        for col in range(count):
            frame = im.crop((col*side, 0, (col+1)*side, side))
            if side != cell:
                frame = frame.resize((cell, cell), Image.Resampling.NEAREST)
            texture.paste(frame, (col*cell, row*cell))
    texture.save(OUT / out, optimize=True)


def make():
    OUT.mkdir(exist_ok=True, parents=True)
    for folder in ["ui", "backgrounds", "icons", "powers"]:
        (OUT / folder).mkdir(exist_ok=True)
        for file in sorted((PACK / folder).glob("*.png")):
            read(f"{folder}/{file.name}")
            copyfile(file, OUT / folder / file.name)
    strips([f"enemies/{name}_{s}.png" for name in ENEMIES for s in STATES],
           48, 12, "enemies.png")
    for j, (world, boss) in enumerate(zip(WORLDS, BOSSES)):
        strips([f"bosses/{boss}_{s}.png" for s in ["idle", "attack", "hurt", "death"]],
               96, 16, f"boss_{j}.png")
        for src, name in [("suelo", "floor"), ("objetos", "props")]:
            read(f"tilesets/{world}_{src}.png").save(OUT / f"{name}_{j}.png", optimize=True)
    strips([f"powers/{p}{suffix}.png" for p in POWERS for suffix in ["", "_avanzado", "_evolucion"]],
           72, 16, "spells.png")
    strips([f"effects/{e}.png" for e in EFFECTS], 64, 16, "effects.png")
    strips([f"powerups/{e}.png" for e in LOOT], 32, 12, "loot.png")
    light = Image.new("RGBA", (64, 64))
    for y in range(64):
        for x in range(64):
            d = ((x-31.5)**2+(y-31.5)**2)**.5/31.5
            a = max(0, 1 - d*d)**3
            light.putpixel((x, y), (255, 255, 255, round(255*a)))
    light.save(OUT / "glow.png")


if __name__ == "__main__":
    make()
