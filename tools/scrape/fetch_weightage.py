#!/usr/bin/env python3
"""Fetch nextnotebook weightage panels for every JEE Main chapter, caching raw HTML.

Writes:
  raw_wt/<key>.html        raw authenticated chapter page (tab=weightage)
  weightage_meta.json      per-key metadata from the public /jee-main/weightage list
Run reparse_weightage.py afterwards to build weightage.json.
"""
import json
import os
import re
import sys
import time

import requests

BASE = "https://www.nextnotebook.com"
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw_wt")
os.makedirs(RAW, exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml",
}


def session_with_cookies(cookiefile):
    s = requests.Session()
    s.headers.update(HEADERS)
    for c in json.load(open(cookiefile)):
        s.cookies.set(c["name"], c["value"], domain=c["domain"], path=c.get("path", "/"))
    return s


def main():
    cookiefile = sys.argv[1]
    rows = json.load(open(os.path.join(HERE, "wt_list.json")))["rows"]
    meta_path = os.path.join(HERE, "weightage_meta.json")
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    s = session_with_cookies(cookiefile)

    for i, row in enumerate(rows, 1):
        slug = row["href"].rstrip("/").split("/")[-1]
        subject = row["subj"]
        m = re.search(
            r"^(\d+)\s+(.*?)\s+(Mathematics|Physics|Chemistry)\s*·\s*in\s*(\d+)%\s*of papers\s*(\d+)\s*marks",
            row["text"],
        )
        listed = {
            "slug": slug,
            "subject": subject,
            "name": (m.group(2) if m else slug),
            "listRank": int(m.group(1)) if m else None,
            "listMarks": int(m.group(5)) if m else None,
            "listFrequency": int(m.group(4)) if m else None,
        }

        if any(
            v.get("slug") == slug
            and v.get("subject") == subject
            and os.path.exists(os.path.join(RAW, k + ".html"))
            for k, v in meta.items()
        ):
            print(f"[{i}/{len(rows)}] cached {slug}", flush=True)
            continue

        seo = s.get(f"{BASE}/jee-main/{subject}/{slug}", timeout=40)
        km = re.search(r"/chapters/jee-main/([a-z]{3,4}\d{3})", seo.text)
        if not km:
            print(f"[{i}/{len(rows)}] NO-KEY {slug} ({seo.status_code})", flush=True)
            continue
        key = km.group(1)

        url = f"{BASE}/chapters/jee-main/{key}?tab=weightage&from=marks"
        r = s.get(url, timeout=40)
        if r.status_code != 200 or 'id="cm-pane-weightage"' not in r.text:
            print(f"[{i}/{len(rows)}] BAD {slug} {key} {r.status_code}", flush=True)
            continue
        open(os.path.join(RAW, key + ".html"), "w", encoding="utf-8").write(r.text)
        listed["sourceUrl"] = url
        meta[key] = listed
        json.dump(meta, open(meta_path, "w"), indent=1, ensure_ascii=False)
        print(f"[{i}/{len(rows)}] {subject[:4]} {key} {listed['name'][:40]}", flush=True)
        time.sleep(0.4)

    print("keys", len(meta))


if __name__ == "__main__":
    main()
