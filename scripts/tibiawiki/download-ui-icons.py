#!/usr/bin/env python3
"""Baixa do TibiaWiki os ícones de interface do Loot Ledger (menu, outfits das vocações, marcadores do minimapa e
indicadores), recorta a área útil e grava em public/icons/ui/*.webp, com o índice em data/tibiawiki/ui-icons.json.
GIFs animados viram dois arquivos: o animado e o primeiro quadro (-still), que o site mostra até o hover.
Arte do Tibia © CipSoft; imagens via TibiaWiki (CC-BY-SA).

Uso: python3 scripts/tibiawiki/download-ui-icons.py   (na raiz do repositório)
"""

import io
import json
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image, ImageSequence

API = "https://tibia.fandom.com/api.php"
UA = "LootLedger-importer/0.1 (community project)"
OUT = Path("public/icons/ui")

# chave -> arquivo no TibiaWiki
ICONS = {
    # menu: itens do jogo
    "nav.dashboard": "Chest.gif",
    "nav.import": "Scroll.gif",
    "nav.evolution": "Exercise Sword.gif",
    "nav.hunts": "Skull (Item).gif",
    "nav.routes": "Treasure Map.gif",
    "nav.community": "Golden Trophy of Excellence.gif",
    "nav.streamers": "Crystal Ball.gif",
    # conta e ações: botões da interface do cliente
    "ui.account": "ButtonVIP.png",
    "ui.moderation": "ButtonQuest.png",
    "ui.help": "ButtonHelp.png",
    "ui.options": "ButtonOptions.png",
    # outfits por vocação
    "outfit.knight": "Outfit Knight Male Addon 3.gif",
    "outfit.paladin": "Outfit Hunter Male Addon 3.gif",
    "outfit.sorcerer": "Outfit Mage Male Addon 3.gif",
    "outfit.druid": "Outfit Druid Male Addon 3.gif",
    "outfit.monk": "Outfit Monk Male Addon 3.gif",
    "outfit.none": "Outfit Citizen Male.gif",
    # indicadores
    "ind.xp": "Experience Icon.gif",
    "ind.gold": "Gold Coin.gif",
    "ind.platinum": "Platinum Coin.gif",
    "ind.crystal": "Crystal Coin.gif",
    "ind.hp": "Health Icon.gif",
    "ind.mana": "Mana Icon.gif",
}
MARKERS = [
    "Bag", "Blank", "Cross", "Exclamation", "Flag", "Green Down", "Green Up", "Lips", "Lock", "Money", "Number",
    "Plus", "Question", "Red Down", "Red Left", "Red Right", "Red Up", "Shovel", "Skull", "Star", "Sword", "Tick",
]
for m in MARKERS:
    ICONS[f"marker.{m.lower().replace(' ', '-')}"] = f"Map Marker {m}.png"
# Não recortar: os botões e marcadores já têm a moldura do cliente.
NO_TRIM = {"ui.", "marker."}
# GIFs que não são animação, e sim o item em pilhas de tamanhos diferentes: usa um quadro fixo.
FIXED_FRAME = {"nav.hunts": 0, "ind.gold": 2, "ind.platinum": 2, "ind.crystal": 2}
STARS_FILE = "Bestiary Level Medium.gif"  # 3 estrelas cheias e 2 vazias, 11 px cada

# Seta de "Sair" desenhada sobre o botão de pedra (o botão do cliente diz "Stop", em inglês).
LOGOUT_GLYPH = [
    "######......",
    "#....#......",
    "#....#..#...",
    "#....#..##..",
    "#..#######..",
    "#..########.",
    "#..#######..",
    "#....#..##..",
    "#....#..#...",
    "#....#......",
    "######......",
]


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req) as r:
        return r.read()


def image_urls(files):
    out = {}
    for i in range(0, len(files), 50):
        qs = urllib.parse.urlencode({
            "action": "query", "prop": "imageinfo", "iiprop": "url", "format": "json", "formatversion": "2",
            "titles": "|".join(f"File:{f}" for f in files[i:i + 50]),
        })
        data = json.loads(get(f"{API}?{qs}"))
        for p in data["query"]["pages"]:
            if p.get("imageinfo"):
                out[p["title"][5:]] = p["imageinfo"][0]
        time.sleep(1.5)
    return out


def frames_of(raw):
    im = Image.open(io.BytesIO(raw))
    frames, durations = [], []
    for f in ImageSequence.Iterator(im):
        frames.append(f.convert("RGBA"))
        durations.append(f.info.get("duration", 100) or 100)
    return frames, durations


def trim(frames):
    box = None
    for f in frames:
        b = f.getbbox()
        if b:
            box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    return [f.crop(box) for f in frames] if box else frames


def save(key, frames, durations, source):
    name = key.replace(".", "-")
    w, h = frames[0].size
    entry = {"w": w, "h": h, "source": source}
    if len(frames) > 1 and any(f.tobytes() != frames[0].tobytes() for f in frames[1:]):
        frames[0].save(OUT / f"{name}.webp", save_all=True, append_images=frames[1:], duration=durations, loop=0, lossless=True)
        frames[0].save(OUT / f"{name}-still.webp", lossless=True)
        entry |= {"src": f"/icons/ui/{name}.webp", "still": f"/icons/ui/{name}-still.webp"}
    else:
        frames[0].save(OUT / f"{name}.webp", lossless=True)
        entry["src"] = f"/icons/ui/{name}.webp"
    return entry


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    urls = image_urls(list(ICONS.values()) + [STARS_FILE])
    manifest = {}
    for key, file in ICONS.items():
        ii = urls.get(file)
        if not ii:
            raise SystemExit(f"sem imagem no TibiaWiki: {file}")
        frames, durations = frames_of(get(ii["url"]))
        if key in FIXED_FRAME:
            frames, durations = [frames[FIXED_FRAME[key]]], [0]
        if not any(key.startswith(p) for p in NO_TRIM):
            frames = trim(frames)
        manifest[key] = save(key, frames, durations, ii["descriptionurl"])
        time.sleep(0.3)

    stars = frames_of(get(urls[STARS_FILE]["url"]))[0][0]
    src = urls[STARS_FILE]["descriptionurl"]
    manifest["ind.star"] = save("ind.star", [stars.crop((1, 0, 12, 12))], [0], src)
    manifest["ind.star-empty"] = save("ind.star-empty", [stars.crop((45, 0, 56, 12))], [0], src)

    # botão "Sair": botão de pedra sem o "?" e com a seta
    button = frames_of(get(urls[ICONS["ui.help"]]["url"]))[0][0]
    face = button.getpixel((4, 4))
    light = (201, 201, 201, 255)
    for y in range(3, 17):
        for x in range(3, 17):
            if sum(button.getpixel((x, y))[:3]) > 3 * 110:
                button.putpixel((x, y), face)
    for dy, row in enumerate(LOGOUT_GLYPH):
        for dx, c in enumerate(row):
            if c == "#":
                button.putpixel((4 + dx, 4 + dy), light)
    manifest["ui.logout"] = save("ui.logout", [button], [0], urls[ICONS["ui.help"]]["descriptionurl"])

    Path("data/tibiawiki/ui-icons.json").write_text(json.dumps({
        "source": "https://tibia.fandom.com",
        "license": "Imagens do TibiaWiki (CC-BY-SA). Arte do Tibia © CipSoft GmbH.",
        "fetchedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "icons": dict(sorted(manifest.items())),
    }, indent=1, ensure_ascii=False) + "\n")
    total = sum(p.stat().st_size for p in OUT.iterdir())
    print(f"OK: {len(manifest)} ícones, {total / 1024:.0f} KB em {OUT}")


if __name__ == "__main__":
    main()
