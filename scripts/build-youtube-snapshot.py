"""Validate YouTube Atom from stdin and atomically replace the JSON snapshot."""

from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import re
import sys
from tempfile import NamedTemporaryFile
from xml.etree import ElementTree


NS = {
    "atom": "http://www.w3.org/2005/Atom",
    "yt": "http://www.youtube.com/xml/schemas/2015",
    "media": "http://search.yahoo.com/mrss/",
}
VIDEO_ID = re.compile(r"[A-Za-z0-9_-]{11}")
TIMESTAMP = re.compile(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})")


def iso(date):
    return date.isoformat(timespec="seconds").replace("+00:00", "Z")


def parse_date(value, now):
    if not TIMESTAMP.fullmatch(value):
        raise ValueError("Invalid RSS timestamp")
    date = datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc)
    if date > now + timedelta(minutes=5):
        raise ValueError("RSS timestamp in the future")
    return date


def build_snapshot(xml, channel, now):
    if len(xml) > 262144 or b"<!DOCTYPE" in xml.upper() or not xml:
        raise ValueError("Unexpected RSS body")
    feed = ElementTree.fromstring(xml.decode("utf-8-sig"))
    feed_channels = {channel, channel.removeprefix("UC")}
    if (feed.tag != "{" + NS["atom"] + "}feed"
            or feed.findtext("yt:channelId", namespaces=NS) not in feed_channels):
        raise ValueError("Unexpected YouTube channel or feed namespace")
    entries = feed.findall("atom:entry", NS)
    if not 1 <= len(entries) <= 50:
        raise ValueError("Unexpected YouTube entry count")

    items = []
    ids = set()
    for entry in entries:
        video_id = entry.findtext("yt:videoId", "", NS)
        title = entry.findtext("atom:title", "", NS).strip()
        if (not VIDEO_ID.fullmatch(video_id) or video_id in ids or not title or len(title) > 500
                or entry.findtext("atom:id", namespaces=NS) != "yt:video:" + video_id
                or entry.findtext("yt:channelId", namespaces=NS) != channel):
            raise ValueError("Invalid or duplicate YouTube entry")
        ids.add(video_id)
        published = parse_date(entry.findtext("atom:published", "", NS), now)
        updated = parse_date(entry.findtext("atom:updated", "", NS), now)
        item = {"id": video_id, "title": title, "publishedAt": iso(published), "updatedAt": iso(updated)}
        stats = entry.find("media:group/media:community/media:statistics", NS)
        views = stats.get("views") if stats is not None else None
        if views is not None:
            if not re.fullmatch(r"[0-9]{1,16}", views) or int(views) > 9007199254740991:
                raise ValueError("Invalid YouTube view count")
            item["views"] = int(views)
        items.append(item)
    items.sort(key=lambda item: item["publishedAt"], reverse=True)
    return {"schema": 1, "channelId": channel, "fetchedAt": iso(now), "items": items}


def main():
    channel, filename = sys.argv[1:]
    target = Path(filename)
    snapshot = build_snapshot(sys.stdin.buffer.read(262145), channel, datetime.now(timezone.utc))
    data = json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")) + "\n"
    temporary = None
    try:
        with NamedTemporaryFile(dir=target.parent, delete=False) as file:
            temporary = Path(file.name)
            file.write(data.encode("utf-8"))
        os.replace(temporary, target)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)
    print(snapshot["items"][0]["id"])


if __name__ == "__main__":
    try:
        main()
    except (ValueError, ElementTree.ParseError, OSError) as error:
        sys.exit(str(error))
