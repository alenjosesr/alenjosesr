"""Keeps the Writing section of README.md in step with alenjoses.com.

- Draws profile/svg/featured-{dark,light}.svg from the newest article, with its cover image
  (like the site's featured card).
- Points the featured link at it, between the FEATURED markers.
- Lists the next articles between the WRITING markers.

Run by .github/workflows/latest-writing.yml once a day. Standard library only.
"""

from __future__ import annotations

import base64
import hashlib
import re
import sys
import textwrap
import urllib.parse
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
    root = ET.fromstring(fetch(FEED))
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


def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(request, timeout=20) as answer:
        return answer.read()


def cover(link: str) -> str | None:
    """The article's cover image as a data URI: the page's hero image, else its link-preview image."""
    try:
        page = fetch(link).decode("utf-8", "replace")
        found = re.search(r'<img[^>]*class="hero"[^>]*src="([^"]+)"', page) or re.search(r'property="og:image" content="([^"]+)"', page)
        if not found:
            return None
        url = urllib.parse.urljoin(link, found.group(1))
        if not url.startswith("https://alenjoses.com/"):
            return None
        data = fetch(url)
        kind = "image/jpeg" if url.lower().endswith((".jpg", ".jpeg")) else "image/webp" if url.lower().endswith(".webp") else "image/png"
        if len(data) > 600_000:  # keep the profile light
            return None
        return f"data:{kind};base64,{base64.b64encode(data).decode()}"
    except OSError as error:
        print(f"No cover for {link}: {error}")
        return None


def featured_svg(a: dict, t: dict, image: str | None) -> str:
    W, H = 1000, 280
    text_w = 560 if image else 960
    title = textwrap.wrap(a["title"], 30 if image else 50)[:2]
    desc = textwrap.wrap(a["description"], 62 if image else 100)[:3]
    title_svg = "".join(f'<text x="28" y="{98 + i * 38}" class="d" font-size="33" fill="{t["ink"]}">{escape(l)}</text>' for i, l in enumerate(title))
    dy = 98 + len(title) * 38 + 4
    desc_svg = "".join(f'<text x="28" y="{dy + i * 22}" class="b" font-size="15" fill="{t["muted"]}">{escape(l)}</text>' for i, l in enumerate(desc))
    x = 28
    tags = ""
    for i, tag in enumerate(a["tags"]):
        w = 26 + len(tag) * 7.6
        tags += (f'<g class="tg tg{i}"><rect x="{x}" y="{H - 62}" width="{w:.0f}" height="28" fill="none" stroke="{t["rule"]}"/>'
                 f'<text x="{x + 12}" y="{H - 43}" class="m" font-size="12.5" fill="{t["accent_ink"]}">#{escape(tag)}</text></g>')
        x += w + 10
    # 1200x630 covers, shown at 380x200 with a slow drift.
    ix, iy, iw, ih = W - 408, 60, 380, 200
    picture = "" if not image else f"""
<clipPath id="ci"><rect x="{ix}" y="{iy}" width="{iw}" height="{ih}"/></clipPath>
<g clip-path="url(#ci)"><image class="cover" href="{image}" x="{ix}" y="{iy}" width="{iw}" height="{ih}" preserveAspectRatio="xMidYMid slice"/></g>
<rect x="{ix}" y="{iy}" width="{iw}" height="{ih}" fill="none" stroke="{t["rule"]}" stroke-width="1.5"/>"""
    label = escape(f'Featured article: {a["title"]}. {a["description"]}', quote=True)
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{label}">
<style>{font("archivo-latin-800-normal.woff2", "Archivo", 800)}
{font("jetbrains-mono-latin-400-normal.woff2", "JB")}
{font("inter-latin-400-normal.woff2", "Inter")}
.d{{font-family:'Archivo',Arial,sans-serif;font-weight:800;letter-spacing:-.8px}} .m{{font-family:'JB',ui-monospace,monospace}} .b{{font-family:'Inter',-apple-system,sans-serif}}
@keyframes up{{from{{opacity:0;transform:translateY(10px)}}to{{opacity:1;transform:none}}}} .in{{animation:up .6s ease-out .2s both}}
.tg{{animation:up .5s ease-out both}} .tg0{{animation-delay:.5s}} .tg1{{animation-delay:.7s}} .tg2{{animation-delay:.9s}}
@keyframes drift{{0%,100%{{transform:scale(1)}}50%{{transform:scale(1.06)}}}} .cover{{transform-box:fill-box;transform-origin:center;animation:up .7s ease-out .3s both,drift 14s ease-in-out 1s infinite}}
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
<text x="{28 + text_w - 120 if image else W - 120}" y="{H - 43}" class="m" font-size="14" fill="{t["accent_ink"]}" text-decoration="underline">read it</text>
<text class="arrow m" x="{28 + text_w - 54 if image else W - 54}" y="{H - 43}" font-size="14" fill="{t["accent_ink"]}">→</text>
{picture}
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
    image = cover(top["link"])
    drawn = {mode: featured_svg(top, theme, image) for mode, theme in THEMES.items()}
    for mode, svg in drawn.items():
        (HERE / "svg" / f"featured-{mode}.svg").write_text(svg, "utf-8")
    # A new address whenever the card changes, so GitHub's image cache can't show the old one.
    v = hashlib.sha256("".join(drawn.values()).encode()).hexdigest()[:10]

    featured = (
        f'<a href="{top["link"]}"><picture>'
        f'<source media="(prefers-color-scheme: dark)" srcset="profile/svg/featured-dark.svg?v={v}">'
        f'<img src="profile/svg/featured-light.svg?v={v}" width="100%" alt="Featured article: {escape(top["title"], quote=True)}">'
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
