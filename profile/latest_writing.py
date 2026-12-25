"""Keeps the Writing section of README.md in step with alenjoses.com.

- Draws profile/svg/featured-{dark,light}.svg from the newest article (like the site's featured card).
- Points the featured link at it, between the FEATURED markers.
- Lists the next articles between the WRITING markers.

Run by .github/workflows/latest-writing.yml once a day. Standard library only.
"""

import base64
import re
import sys
import textwrap
import urllib.request
import xml.etree.ElementTree as ET  # the feed is our own site
from email.utils import parsedate_to_datetime
from html import escape
from pathlib import Path

FEED = "https://alenjoses.com/rss.xml"
HERE = Path(__file__).resolve().parent
README = HERE.parent / "README.md"
LISTED = 4  # articles listed under the featured one
# A named client: the site turns away anonymous scripts.
AGENT = "Mozilla/5.0 (compatible; alenjosesr-profile/1.0; +https://github.com/alenjosesr/alenjosesr)"

THEMES = {
    "dark": dict(surface="#0d110f", rule="#26302a", ink="#f2f5ec", muted="#8f9b90", accent="#b6ff4a", accent_ink="#b6ff4a", on_accent="#0a0c0b"),
    "light": dict(surface="#ffffff", rule="#c8cec4", ink="#0f1210", muted="#4c564e", accent="#b6ff4a", accent_ink="#2f6b00", on_accent="#0a0c0b"),
}


def font(name: str, family: str, weight: int = 400) -> str:
    data = base64.b64encode((HERE / "fonts" / name).read_bytes()).decode()
    return f"@font-face{{font-family:'{family}';font-weight:{weight};src:url(data:font/woff2;base64,{data}) format('woff2')}}"


def articles() -> list[dict]:
    request = urllib.request.Request(FEED, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(request, timeout=20) as answer:
        root = ET.fromstring(answer.read())
    found = []
    for item in root.iter("item"):
        link = (item.findtext("link") or "").strip()
        title = (item.findtext("title") or "").strip()
        if not title or not link.startswith("https://alenjoses.com/"):
            continue
        found.append({
            "title": title,
            "link": link,
            "description": (item.findtext("description") or "").strip(),
            "date": parsedate_to_datetime(item.findtext("pubDate")).strftime("%b %-d, %Y"),
            "tags": [c.text.strip() for c in item.findall("category") if c.text][:3],
        })
    return found


def featured_svg(a: dict, t: dict) -> str:
    W, H = 1000, 236
    title = textwrap.wrap(a["title"], 34)[:2]
    desc = textwrap.wrap(a["description"], 64)[:3]
    title_svg = "".join(f'<text x="28" y="{100 + i * 38}" class="d" font-size="34" fill="{t["ink"]}">{escape(l)}</text>' for i, l in enumerate(title))
    dy = 100 + len(title) * 38 + 2
    desc_svg = "".join(f'<text x="28" y="{dy + i * 22}" class="b" font-size="15" fill="{t["muted"]}">{escape(l)}</text>' for i, l in enumerate(desc))
    tags = "".join(
        f'<g class="tg tg{i}"><rect x="{W - 214}" y="{66 + i * 40}" width="186" height="30" fill="none" stroke="{t["rule"]}"/>'
        f'<text x="{W - 200}" y="{86 + i * 40}" class="m" font-size="12.5" fill="{t["accent_ink"]}">#{escape(tag)}</text></g>'
        for i, tag in enumerate(a["tags"])
    )
    label = escape(f'Featured article: {a["title"]}. {a["description"]}', quote=True)
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{label}">
<style>{font("archivo-latin-800-normal.woff2", "Archivo", 800)}
{font("jetbrains-mono-latin-400-normal.woff2", "JB")}
{font("inter-latin-400-normal.woff2", "Inter")}
.d{{font-family:'Archivo',Arial,sans-serif;font-weight:800;letter-spacing:-.8px}} .m{{font-family:'JB',ui-monospace,monospace}} .b{{font-family:'Inter',-apple-system,sans-serif}}
@keyframes up{{from{{opacity:0;transform:translateY(10px)}}to{{opacity:1;transform:none}}}} .in{{animation:up .6s ease-out .2s both}}
.tg{{animation:up .5s ease-out both}} .tg0{{animation-delay:.5s}} .tg1{{animation-delay:.7s}} .tg2{{animation-delay:.9s}}
@keyframes nudge{{0%,100%{{transform:translateX(0)}}50%{{transform:translateX(6px)}}}} .arrow{{animation:nudge 1.4s ease-in-out infinite}}
@keyframes pulse{{0%,100%{{opacity:1}}50%{{opacity:.3}}}} .pulse{{animation:pulse 1.6s ease-in-out infinite}}
@media (prefers-reduced-motion: reduce){{*{{animation:none!important}}}}</style>
<rect x="1" y="1" width="{W - 2}" height="{H - 2}" fill="{t["surface"]}" stroke="{t["accent_ink"]}" stroke-width="2"/>
<rect x="1" y="1" width="{W - 2}" height="40" fill="{t["accent"]}"/>
<circle class="pulse" cx="26" cy="21" r="4.5" fill="{t["on_accent"]}"/>
<text x="40" y="26" class="m" font-size="14" fill="{t["on_accent"]}">featured article</text>
<text x="{W - 24}" y="26" text-anchor="end" class="m" font-size="14" fill="{t["on_accent"]}">{escape(a["date"])} · newest on alenjoses.com</text>
<g class="in">{title_svg}{desc_svg}</g>
{tags}
<text x="{W - 214}" y="{H - 24}" class="m" font-size="14" fill="{t["accent_ink"]}" text-decoration="underline">read it</text>
<text class="arrow m" x="{W - 148}" y="{H - 24}" font-size="14" fill="{t["accent_ink"]}">→</text>
</svg>"""


def replace(text: str, marker: str, body: str) -> str:
    block = f"<!-- {marker}:START -->\n{body}\n<!-- {marker}:END -->"
    return re.sub(rf"<!-- {marker}:START -->.*?<!-- {marker}:END -->", lambda _: block, text, flags=re.S)


def main() -> int:
    found = articles()
    if not found:
        print("The feed had no articles; leaving everything as it is.")
        return 0
    top = found[0]
    for mode, theme in THEMES.items():
        (HERE / "svg" / f"featured-{mode}.svg").write_text(featured_svg(top, theme), "utf-8")

    featured = (
        f'<a href="{top["link"]}"><picture>'
        '<source media="(prefers-color-scheme: dark)" srcset="profile/svg/featured-dark.svg">'
        f'<img src="profile/svg/featured-light.svg" width="100%" alt="Featured article: {escape(top["title"], quote=True)}">'
        "</picture></a>"
    )
    listed = "\n".join(
        f'- [{a["title"].replace("|", "·")}]({a["link"]}) · <sub>{a["date"]}</sub>' for a in found[1 : 1 + LISTED]
    )
    text = README.read_text("utf-8")
    new = replace(replace(text, "FEATURED", featured), "WRITING", listed)
    if new != text:
        README.write_text(new, "utf-8")
    print(f"Featured: {top['title']}. Listed {len(found[1:1 + LISTED])} more.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
