"""Check snapshot validation and preservation using local Atom fixtures."""

import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory


CHANNEL = "UCexampleChannel"
FEED = f"""<feed xmlns="http://www.w3.org/2005/Atom"
 xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/">
 <yt:channelId>exampleChannel</yt:channelId>
 <entry>
  <id>yt:video:newUpload01</id><yt:videoId>newUpload01</yt:videoId><yt:channelId>{CHANNEL}</yt:channelId>
  <title>Ґ — Ѝ &amp; test</title><published>2020-12-21T13:42:49+00:00</published>
  <updated>2020-12-21T16:42:49+02:00</updated>
  <media:group><media:community><media:statistics views="42"/></media:community></media:group>
 </entry>
</feed>"""


def main():
    generator = Path(__file__).with_name("build-youtube-snapshot.py")
    with TemporaryDirectory() as directory:
        target = Path(directory) / "snapshot.json"

        def run(xml):
            return subprocess.run([sys.executable, str(generator), CHANNEL, str(target)],
                                  input=xml.encode("utf-8"), capture_output=True)

        result = run(FEED)
        assert result.returncode == 0, result.stderr
        saved = target.read_bytes()
        item = json.loads(saved)["items"][0]
        assert item == {
            "id": "newUpload01", "title": "Ґ — Ѝ & test",
            "publishedAt": "2020-12-21T13:42:49Z", "updatedAt": "2020-12-21T14:42:49Z", "views": 42,
        }
        for invalid in (
            "", FEED[:-3], "<html/>",
            FEED.replace("exampleChannel</yt:channelId>", "wrong</yt:channelId>", 1),
            FEED.replace(CHANNEL, "wrong"),
            FEED.replace("2020-12-21", "2020-02-31"),
            FEED.replace('views="42"', 'views="-1"'),
            FEED.replace("newUpload01", "short"),
            FEED[:FEED.index("<entry>")] + "</feed>",
            FEED.replace("</feed>", FEED[FEED.index("<entry>"):FEED.index("</entry>") + 8] + "</feed>"),
        ):
            assert run(invalid).returncode != 0, invalid
            assert target.read_bytes() == saved
        updated = run(FEED.replace('views="42"', ""))
        assert updated.returncode == 0, updated.stderr
        assert "views" not in json.loads(target.read_bytes())["items"][0]
    print("YouTube snapshot generator passed: valid Atom, optional views, rejected input and atomic preservation.")


if __name__ == "__main__":
    main()
