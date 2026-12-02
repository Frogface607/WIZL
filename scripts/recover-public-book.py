"""One-time recovery from WIZL's own public site. Requires requests and lxml.
Run from the repo root; the app/build never invokes this network importer.
"""
import json
import os
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import unquote, urlsplit

import requests
from lxml import etree, html

BASE = "https://www.wizl.space"
CACHE = Path(tempfile.gettempdir()) / "wizl-public-book-dec2026-v1"
TARGET = Path("src/data/published-book.json")
LOCAL = threading.local()


def get(url):
    if not hasattr(LOCAL, "session"):
        LOCAL.session = requests.Session()
    for attempt in range(3):
        try:
            res = LOCAL.session.get(url, timeout=(8, 18), allow_redirects=False)
            res.raise_for_status()
            if res.status_code != 200:
                raise ValueError(f"Unexpected status {res.status_code}")
            return res.content
        except requests.RequestException:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)


def recover(pair):
    import hashlib
    slug, url = pair
    path = CACHE / (hashlib.sha256(slug.encode()).hexdigest() + ".json")
    if path.is_file():
        return json.loads(path.read_text("utf8"))
    doc = html.fromstring(get(url).decode("utf8"))
    heading = doc.xpath("//section//h1")[0]
    name = heading.text_content().strip()
    types = heading.xpath("following-sibling::div[1]/span[1]/text()")
    kind = types[0].strip().lower() if types else ""
    if not name or kind not in {"sativa", "indica", "hybrid"}:
        raise ValueError("Not a published strain page: " + slug)

    def texts(query):
        return [" ".join(e.text_content().split()) for e in doc.xpath(query)]

    desc = texts('//section[h2[normalize-space()="About this strain"]]/p')
    effects = texts('//section[h2[normalize-space()="Effects"]]//span[not(contains(., "%"))]')
    flavors = texts('//section[h2[normalize-space()="Flavors"]]//span')
    genetics = texts('//p[normalize-space()="Parent Strains"]/following-sibling::p[1]')
    row = dict(id=slug, name=name, type=kind, description=desc[0] if desc else "",
               effects=effects, flavors=flavors, genetics=genetics[0] if genetics else "")
    path.write_text(json.dumps(row, ensure_ascii=False), encoding="utf8")
    return row


def main():
    CACHE.mkdir(exist_ok=True)
    sitemap = etree.fromstring(get(BASE + "/sitemap.xml"))
    pairs = []
    for loc in sitemap.xpath('//*[local-name()="loc"]/text()'):
        u = urlsplit(loc)
        if u.hostname not in {"wizl.space", "www.wizl.space"} or not u.path.startswith("/en/strains/"):
            continue
        slug = unquote(u.path[len("/en/strains/"):])
        if not slug or "/" in slug or slug in {".", ".."}:
            raise ValueError("Unexpected public strain path")
        pairs.append((slug, BASE + u.path))
    if len({slug for slug, _ in pairs}) != 3123 or len(pairs) != 3123:
        raise ValueError("Unexpected sitemap; refusing to overwrite the release snapshot")
    with ThreadPoolExecutor(max_workers=5) as pool:
        rows = list(pool.map(recover, pairs))
    rows.sort(key=lambda r: r["id"])
    tmp = TARGET.with_suffix(".tmp")
    tmp.write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows) + "\n]\n", encoding="utf8")
    os.replace(tmp, TARGET)
    print(f"Recovered {len(rows)} public WIZL references.", flush=True)


if __name__ == "__main__":
    main()
