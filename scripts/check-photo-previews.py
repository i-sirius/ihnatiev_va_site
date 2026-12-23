"""Verify stable photo output, content-addressed URLs and cleanup on a temporary tree."""

import importlib.util
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

from PIL import Image


def main():
    sys.dont_write_bytecode = True
    spec = importlib.util.spec_from_file_location("photo_previews", Path(__file__).with_name("build-photo-previews.py"))
    generator = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(generator)

    with TemporaryDirectory() as folder:
        generator.ROOT = Path(folder)
        generator.MEDIA = generator.ROOT / "files/media"
        generator.OUTPUT = generator.MEDIA / "previews"
        activities = {"uk": {}}
        for number in (1, 2, 3):
            activity = generator.MEDIA / f"activity{number}"
            activity.mkdir(parents=True)
            url = f"/files/media/activity{number}/hero.png"
            Image.new("RGB", (640, 480), "red").save(activity / "hero.png")
            (activity / "photos.json").write_text(json.dumps({"images": [{"src": url}]}), encoding="utf-8")
            activities["uk"][str(number)] = {"heroImage": {"src": url}}
            (generator.ROOT / f"activity{number}.html").write_text(
                '          <img src="original.png" alt="Фото" data-activity-hero-image />\n', encoding="utf-8"
            )
        content = generator.ROOT / "files/content"
        content.mkdir()
        (content / "activities.json").write_text(json.dumps(activities), encoding="utf-8")
        original = generator.MEDIA / "activity1/hero.png"
        before = original.read_bytes()

        def outputs():
            return {file: file.read_bytes() for file in generator.OUTPUT.rglob("*") if file.is_file()}

        generator.main()
        first = outputs()
        directory = generator.OUTPUT / "activity1"
        legacy = directory / "hero-1234567890-hero-360.webp"
        legacy.write_bytes(b"legacy")
        keep = directory / "manual.webp"
        keep.write_bytes(b"manual")
        generator.main()
        assert outputs() == {**first, keep: b"manual"}
        assert original.read_bytes() == before
        assert not legacy.exists()

        Image.new("RGB", (640, 480), "blue").save(original)
        replacement = original.read_bytes()
        generator.main()
        after = outputs()
        assert original.read_bytes() == replacement
        old_assets = {file for file in first if file.parent == directory}
        assert old_assets.isdisjoint(after)
        for file, data in first.items():
            if file.parent.name == "activity2":
                assert after[file] == data
        manifest = json.loads((generator.OUTPUT / "activity1.json").read_text(encoding="utf-8"))
        hero = manifest["heroes"]["/files/media/activity1/hero.png"]["fallback"]
        assert hero in (generator.ROOT / "activity1.html").read_text(encoding="utf-8")
        assert (generator.ROOT / hero.lstrip("/")).is_file()
        assert keep.read_bytes() == b"manual"
        generator.main()
        assert outputs() == after
    print("Photo previews passed: reproducible files, changed bytes at the same URL, obsolete outputs removed.")


if __name__ == "__main__":
    main()
