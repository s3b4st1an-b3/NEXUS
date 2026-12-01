"""Fetch publisher artwork and metadata for the demonstration catalog."""

import concurrent.futures
import datetime
import html
import io
import json
import re
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "public" / "images"
DATA = ROOT / "src" / "infrastructure" / "data"
DATA.mkdir(parents=True, exist_ok=True)
MOVIES = json.loads((ROOT / "scripts" / "apple-movies.json").read_text(encoding="utf-8"))
STUDIO_POSTERS = {
    "avatar": "https://lumiere-a.akamaihd.net/v1/images/avatar_800x1200_208c9665.jpeg?region=0%2C0%2C800%2C1200",
    "spider-man-into-the-spider-verse": "https://www.sonypictures.com/sites/default/files/title-key-art/spidermanintothespiderverse_onesheet_1400x2100_2026.jpg",
}
XBOX_ART = {
    "2933620": ("call-of-duty-black-ops-6-standard-edition-windows", "9MZ1RZTJTZKB"),
    "minecraft": ("minecraft-java-bedrock-edition-for-pc", "9NXP44L49SHJ"),
    "alan-wake-2": ("alan-wake-2", "9PNZH065X7PV"),
}


def fetch(url):
    for attempt in range(2):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 NEXUS catalog demo"})
            with urllib.request.urlopen(request, timeout=12) as response:
                return response.read()
        except OSError:
            if attempt == 1:
                raise
            time.sleep(1)


def art(url, slug, name, width, height, refresh=False, portrait=False):
    target = MEDIA / slug / (name + ".webp")
    result = f"/images/{slug}/{name}.webp"
    if refresh or not target.is_file():
        try:
            with Image.open(io.BytesIO(fetch(url))) as image:
                if portrait and image.width >= image.height:
                    return None
                image.thumbnail((width, height))
                target.parent.mkdir(parents=True, exist_ok=True)
                image.convert("RGB").save(target, "WEBP", quality=83, method=4)
        except (OSError, ValueError):
            return None
    return result


def normalize(value):
    return re.sub(r"[^a-z0-9]+", " ", unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().lower()).strip()


def meta_value(page, key):
    for tag in re.findall(r"<meta[^>]+>", page):
        if re.search(r'(?:property|name)=["\']' + re.escape(key) + r'["\']', tag):
            value = re.search(r'content=["\']([^"\']+)', tag)
            if value:
                return html.unescape(value[1])
    return ""


def meta_images(url):
    try:
        page = fetch(url).decode(errors="replace")
        tags = re.findall(r'<meta[^>]+>', page)
        values = []
        for tag in tags:
            if not re.search(r'(?:property|name)=["\'](?:og:image|twitter:image)["\']', tag):
                continue
            value = re.search(r'content=["\']([^"\']+)', tag)
            if value:
                values.append(urllib.parse.urljoin(url, html.unescape(value[1])))
        return values
    except OSError:
        return []


def xbox_art(ident):
    slug, code = XBOX_ART[ident]
    url = f"https://www.xbox.com/en-US/games/store/{slug}/{code}"
    try:
        page = fetch(url).decode(errors="replace")
    except OSError:
        return {}
    decoder = json.JSONDecoder()
    for match in re.finditer(f'"{code}"\\s*:\\s*\\{{', page, re.I):
        try:
            data, _ = decoder.raw_decode(page[match.end() - 1:])
            if data.get("images"):
                return data["images"]
        except ValueError:
            continue
    return {}


SPECIAL = {
    "alan-wake-2": ("https://www.remedygames.com/games/alan-wake-2", "Remedy Entertainment", "Epic Games Publishing", "2023-10-27", ["PC (Windows)", "PlayStation 5", "Xbox Series X|S"], "Edición estándar"),
    "minecraft": ("https://www.minecraft.net/en-us/store/minecraft-java-bedrock-edition-pc", "Mojang Studios", "Xbox Game Studios", "2022-06-07", ["PC (Windows)"], "Java & Bedrock Edition para PC"),
}


def game(task):
    index, row = task
    ident, title, description, story, genres = row
    slug = normalize(title.replace("’", "")).replace(" ", "-")
    sources = {}
    details = {}
    gallery = []
    if ident in SPECIAL:
        url, developer, publisher, release, platforms, edition = SPECIAL[ident]
        artwork = meta_images(url)
        if artwork:
            sources = {"banner": artwork[0]}
            if len(artwork) > 1:
                sources["cover"] = artwork[1]
        if ident == "alan-wake-2":
            base = "https://cdn.prod.website-files.com/64630b03551142e3347ae3da/"
            shots = ["6492b74f53eef670a1c040af_AlanWake2_00051.webp", "6492b74f34d50b30b53369c7_AlanWake2_DET_4K_020.webp", "6492b74fdac5954a759dda23_AlanWake2_DET_4K_026.webp"]
            sources = {"banner": base + shots[0], "cover": base + shots[1]}
            for number, shot in enumerate(shots, 1):
                path = art(base + shot, slug, f"screen-{number}", 1100, 680)
                if path:
                    gallery.append({"path": path, "source": base + shot})
    else:
        url = f"https://store.steampowered.com/app/{ident}/"
        api = f"https://store.steampowered.com/api/appdetails?appids={ident}&l=english&cc=us"
        try:
            details = json.loads(fetch(api))[ident].get("data", {})
        except (OSError, ValueError, KeyError):
            pass
        developer = ", ".join(details.get("developers", []))
        publisher = ", ".join(details.get("publishers", []))
        try:
            release = datetime.datetime.strptime(details["release_date"]["date"], "%b %d, %Y").date().isoformat()
        except (KeyError, ValueError):
            release = None
        platforms = [name for key, name in [("windows", "PC (Windows)"), ("mac", "macOS"), ("linux", "Linux")] if details.get("platforms", {}).get(key)]
        edition = {"3240220": "Enhanced para PC", "814380": "GOTY", "2531310": "Remastered", "2215430": "Director’s Cut"}.get(ident, "Edición digital")
        banner = details.get("header_image", "")
        base = f"https://cdn.akamai.steamstatic.com/steam/apps/{ident}"
        screens = [shot["path_full"] for shot in details.get("screenshots", [])[:3]]
        if screens:
            sources["banner"] = screens[0]
        else:
            sources["banner"] = banner or f"{base}/header.jpg"
        header_base = banner.rpartition("/")[0]
        for cover_url in dict.fromkeys([f"{base}/library_600x900.jpg", f"{header_base}/library_600x900.jpg"]):
            cover = art(cover_url, slug, "cover", 480, 720, refresh=True, portrait=True)
            if cover:
                sources["cover"] = cover_url
                break
        if "cover" not in sources:
            sources["cover"] = banner or f"{base}/header.jpg"
        for number, screenshot in enumerate(screens, 1):
            path = art(screenshot, slug, f"screen-{number}", 1100, 680)
            if path:
                gallery.append({"path": path, "source": screenshot})
    xbox = xbox_art(ident) if ident in XBOX_ART else {}
    for key, asset, width, height in [("cover", "poster", 480, 720), ("banner", "superHeroArt", 1600, 1000)]:
        image_url = xbox.get(asset, {}).get("url")
        if image_url and art(image_url, slug, key, width, height, refresh=True):
            sources[key] = image_url
    if ident == "minecraft":
        for number, screenshot in enumerate(xbox.get("screenshots", [])[:3], 1):
            path = art(screenshot["url"], slug, f"screen-{number}", 1100, 680)
            if path:
                gallery.append({"path": path, "source": screenshot["url"]})
    cover = art(sources["cover"], slug, "cover", 480, 720, refresh=not xbox and not sources["cover"].endswith("library_600x900.jpg")) if "cover" in sources else None
    banner = art(sources["banner"], slug, "banner", 1600, 1000) if "banner" in sources else None
    requirements = details.get("pc_requirements")
    minimum = requirements.get("minimum") if isinstance(requirements, dict) else None
    if minimum:
        minimum = html.unescape(re.sub(r"<[^>]+>", " ", minimum)).replace("Minimum:", "").strip()
        minimum = re.sub(r"\s+", " ", minimum)
    product = {
        "id": "game:" + ident, "slug": slug, "title": title, "kind": "game", "summary": description, "description": story,
        "genres": genres.split(" / "), "tags": [*genres.split(" / "), edition], "developer": developer, "publisher": publisher, "released": release,
        "platforms": platforms, "edition": edition, "source": url, "cover": cover, "banner": banner,
        "gallery": gallery, "artSources": sources, "requirements": minimum or None,
        "rating": details.get("content_descriptors", {}).get("required_age") or None,
        "price": [119900, 109900, 89900, 199900, 139900, 169900, 129900, 179900, 99900, 149900][index % 10] if index < 34 else [39900, 49900, 76900, 89900, 21900, 36900][index - 34],
        "previousPrice": {0: 179900, 1: 239900, 2: 179900, 4: 199900, 6: 189900, 10: 179900, 12: 179900, 18: 179900, 22: 179900, 27: 219900, 35: 89900, 38: 39900}.get(index),
        "featured": index in (0, 1, 2, 3, 5, 10, 14),
    }
    return product


def movie(task):
    index, row = task
    slug, title, year, director, summary, genre = row
    source = MOVIES[slug]
    try:
        page = fetch(source).decode(errors="replace")
    except (OSError, ValueError, KeyError):
        page = ""
    identifiers = list(dict.fromkeys(re.findall(r'"externalId":"(\d{7,12})(?=["_])', page)))[:20]
    details = {}
    if identifiers:
        try:
            matches = json.loads(fetch("https://itunes.apple.com/lookup?id=" + ",".join(identifiers)))["results"]
            details = next((item for item in matches if normalize(item.get("trackName", "")) == normalize(title)), {})
        except (OSError, ValueError, KeyError):
            pass
    banner_url = meta_value(page, "og:image")
    poster = STUDIO_POSTERS.get(slug) or details.get("artworkUrl100", "") or banner_url
    poster = re.sub(r"/\d+x\d+bb\.", "/600x600bb.", poster)
    cover = art(poster, slug, "cover", 480, 720, refresh=slug in STUDIO_POSTERS) if poster else None
    banner = art(banner_url, slug, "banner", 1440, 810) if banner_url else None
    seconds = meta_value(page, "og:video:duration")
    time_label = re.search(r'"metadata":\["\d{4}","(?:(\d+)h )?(\d+)m"', page)
    duration = round(int(seconds) / 60) if seconds.isdigit() else None
    if not duration and time_label:
        duration = int(time_label[1] or 0) * 60 + int(time_label[2])
    if not duration and slug == "spider-man-into-the-spider-verse":
        duration = 117  # Apple TV lists 1h 57m in the film header.
    rating = re.search(r'"\$type":"rating","ariaLabel":"Rated ([^"]+)', page)
    return {
        "id": "movie:" + source.rsplit("/", 1)[1], "slug": slug, "title": title, "kind": "movie", "summary": summary, "description": summary,
        "genres": [genre], "tags": [genre, "HD digital", year], "director": director, "released": year, "edition": "HD digital · simulación",
        "platforms": ["Cine digital"], "duration": duration,
        "rating": details.get("contentAdvisoryRating") or (rating[1] if rating else None), "source": source, "cover": cover, "banner": banner,
        "artSources": {"cover": poster, "banner": banner_url}, "gallery": [],
        "price": [39900, 34900, 29900, 44900, 49900, 32900, 27900][index % 7],
        "previousPrice": 59900 if index in (0, 3, 5, 10, 15) else None,
        "featured": index in (0, 1, 3, 4, 5, 9, 14, 15),
    }


def main():
    games, movies = (ROOT / "scripts" / "catalog-seed.txt").read_text(encoding="utf-8").strip().split("\n\n")
    rows = lambda section: [line.split("|") for line in section.splitlines() if not line.startswith("#")]
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        catalog = list(pool.map(game, enumerate(rows(games)))) + list(pool.map(movie, enumerate(rows(movies))))
    (DATA / "catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for key in ("cover", "banner", "released"):
        print(key, [item["title"] for item in catalog if not item.get(key)])


if __name__ == "__main__":
    main()
