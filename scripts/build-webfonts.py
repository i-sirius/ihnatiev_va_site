"""Convert the site's complete variable TTFs to WOFF2."""

from pathlib import Path

from fontTools.ttLib.woff2 import compress


def main():
    fonts = Path(__file__).resolve().parents[1] / "files/fonts"
    for filename in ("Literata-opsz-wght.ttf", "Manrope-wght.ttf"):
        source = fonts / filename
        target = source.with_suffix(".woff2")
        compress(source, target)
        print(f"{source.name} -> {target.name}: {source.stat().st_size} -> {target.stat().st_size} bytes")


if __name__ == "__main__":
    main()
