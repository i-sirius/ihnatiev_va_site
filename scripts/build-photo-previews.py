"""Build activity photo previews with Pillow 13.0.0. Run from any directory."""

from hashlib import sha256
from html import escape
from io import BytesIO
import json
from pathlib import Path
import re
from urllib.parse import quote, unquote, urlsplit

from PIL import Image, ImageCms, ImageOps


ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "files/media"
OUTPUT = MEDIA / "previews"
HERO_SIZES = "(max-width: 900px) 270px, (max-width: 1024px) and (orientation: portrait) 270px, 233px"
BEGIN = "          <!-- activity-hero-preview -->"
END = "          <!-- /activity-hero-preview -->"
GENERATED = re.compile(r"[A-Za-z0-9_-]+-(?:[a-f0-9]{10}|[a-f0-9]{16})-(?:hero|tile)-\d+\.(?:jpg|png|webp)")


def original_path(url):
    parts = urlsplit(url)
    if parts.scheme or parts.netloc:
        raise ValueError(f"Expected a local photo: {url}")
    file = (ROOT / unquote(parts.path).lstrip("/")).resolve(strict=True)
    file.relative_to(MEDIA)
    return file


def public_url(file):
    return "/" + quote(file.relative_to(ROOT).as_posix())


def oriented_image(file):
    with Image.open(file) as original:
        image = ImageOps.exif_transpose(original)
        alpha = image.convert("RGBA").getchannel("A") if (
            "A" in image.getbands() or "transparency" in image.info
        ) else None
        profile = image.info.get("icc_profile")
        if profile:
            color = image.convert("RGB") if alpha else image
            image = ImageCms.profileToProfile(
                color, BytesIO(profile), ImageCms.createProfile("sRGB"), outputMode="RGB"
            )
        else:
            image = image.convert("RGB")
        if alpha:
            image.putalpha(alpha)
        return image


def build_preview(url, directory, kind, generated):
    original = original_path(url)
    data = original.read_bytes()
    image = oriented_image(BytesIO(data))
    width, height = image.size
    if kind == "hero":
        targets, fallback = (360, 720, 1080), 960
    else:
        # A portrait is contained in the 4:3 tile and only uses part of its width.
        scale = 0.75 * width / height if height > width else 1
        targets = tuple(max(1, round(size * scale)) for size in (192, 512, 832))
        fallback = 512
    stem = re.sub(r"[^A-Za-z0-9_-]+", "-", original.stem).strip("-")[:64] or "photo"
    fingerprint = sha256(public_url(original).encode())
    fingerprint.update(b"\0")
    fingerprint.update(data)
    key = fingerprint.hexdigest()[:16]

    def save(ext, target, **options):
        target = min(width, target)
        file = directory / f"{stem}-{key}-{kind}-{target}.{ext}"
        scaled = image if target == width else image.resize(
            (target, max(1, round(height * target / width))), Image.Resampling.LANCZOS
        )
        scaled.save(file, **options)
        generated.add(file)
        return public_url(file)

    webp = ", ".join(
        f"{save('webp', size, quality=84, method=6)} {size}w"
        for size in sorted({min(width, size) for size in targets})
    )
    jpeg = save("png", fallback, optimize=True) if image.mode == "RGBA" else save(
        "jpg", fallback, quality=83, optimize=True
    )
    return {"width": width, "height": height, "webp": webp, "fallback": jpeg}


def update_hero(id, url, preview):
    page = ROOT / f"activity{id}.html"
    html = page.read_text(encoding="utf-8")
    block = (
        f'{BEGIN}\n'
        f'          <picture data-activity-hero-preview="{escape(url)}">\n'
        f'            <source type="image/webp" srcset="{escape(preview["webp"])}" sizes="{HERO_SIZES}" />\n'
        f'            <img src="{escape(preview["fallback"])}" width="{preview["width"]}" height="{preview["height"]}"'
        f' alt="Фото" fetchpriority="high" data-activity-hero-image />\n'
        f'          </picture>\n'
        f'{END}'
    )
    pattern = re.escape(BEGIN) + r"[\s\S]*?" + re.escape(END)
    if BEGIN not in html:
        pattern = r'          <img [^>]* data-activity-hero-image\s*/>'
    html, count = re.subn(pattern, lambda _: block, html)
    if count != 1:
        raise ValueError(f"Expected one activity hero in {page}")
    page.write_text(html, encoding="utf-8", newline="\n")


def main():
    activities = json.loads((ROOT / "files/content/activities.json").read_text(encoding="utf-8"))
    for id in ("1", "2", "3"):
        name = "activity" + id
        directory = OUTPUT / name
        directory.mkdir(parents=True, exist_ok=True)
        photos = json.loads((MEDIA / name / "photos.json").read_text(encoding="utf-8"))
        images = photos if isinstance(photos, list) else photos.get("images", photos.get("photos", []))
        gallery_urls = dict.fromkeys(item["src"] for item in images if item.get("src"))
        hero_urls = dict.fromkeys(
            item[id]["heroImage"]["src"] for item in activities.values()
            if isinstance(item, dict) and id in item and item[id].get("heroImage", {}).get("src")
        )
        generated = set()
        manifest = {
            "gallery": {
                public_url(original_path(url)): build_preview(url, directory, "tile", generated)
                for url in gallery_urls
            },
            "heroes": {
                public_url(original_path(url)): build_preview(url, directory, "hero", generated)
                for url in hero_urls
            },
        }
        default_hero = public_url(original_path(activities["uk"][id]["heroImage"]["src"]))
        (OUTPUT / f"{name}.json").write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n"
        )
        update_hero(id, default_hero, manifest["heroes"][default_hero])
        for file in directory.iterdir():
            if file.is_file() and GENERATED.fullmatch(file.name) and file not in generated:
                file.unlink()
        print(f"{name}: {len(manifest['gallery'])} tiles, {len(manifest['heroes'])} hero records")


if __name__ == "__main__":
    main()
