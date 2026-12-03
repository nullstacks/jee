#!/usr/bin/env python3
"""Re-parse cached weightage HTML into weightage.json (no network).

`scrape_weightage.py` saves raw pages under raw_wt/<key>.html; this module
turns them into the dataset the site consumes, so parser fixes never need a
second crawl.
"""
import json
import os
import re
import time

from bs4 import BeautifulSoup

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw_wt")
OUT = os.path.join(HERE, "weightage.json")


def txt(node):
    return re.sub(r"\s+", " ", node.get_text(" ", strip=True)).strip() if node else ""


def num(s):
    if s is None:
        return None
    s = str(s).replace("≈", "").replace("%", "").replace(",", "").strip()
    try:
        return float(s) if "." in s else int(s)
    except ValueError:
        return None


def parse(html, key, meta):
    soup = BeautifulSoup(html, "lxml")
    panel = soup.find(id="cm-pane-weightage")
    if not panel:
        return None
    out = dict(meta)
    out["key"] = key

    # headline facts ------------------------------------------------------
    facts = {}
    for fact in panel.select(".cm-facts .cm-fact"):
        facts[txt(fact.find("small"))] = txt(fact.find("b"))
    for label, value in facts.items():
        if label == "marks a paper":
            out["marksPerPaper"] = num(value)
        elif label == "of papers ask it":
            out["paperFrequency"] = num(value)
        elif label.startswith("rank in"):
            m = re.match(r"(\d+)\s*of\s*(\d+)", value)
            if m:
                out["subjectRank"] = int(m.group(1))
                out["subjectRankOf"] = int(m.group(2))
        elif label.startswith("a paper,"):
            # "<b>1.9</b><small>a paper, 2024–26 (up from 1.8)</small>"
            out["recentMarks"] = num(value)
            m = re.search(r"(\d{4})\s*[–-]\s*(\d{2,4})", label)
            if m:
                out["recentWindow"] = m.group(1) + "-" + m.group(2)
            m2 = re.search(r"(up|down|flat)\s*from\s*([\d.]+)", label)
            if m2:
                out["recentDirection"] = m2.group(1)
                out["recentPrev"] = float(m2.group(2))

    # headline line: "10 topics · 326 past questions · asked in 97% ..." ---
    m = re.search(
        r"(\d+)\s+topics\s*·\s*([\d,]+)\s+past questions\s*·\s*asked in\s*(\d+)%",
        txt(soup.find("main") or soup),
    )
    if m:
        out["topicCount"] = int(m.group(1))
        out["pastQuestions"] = int(m.group(2).replace(",", ""))
        out["paperShare"] = int(m.group(3))
    m = re.search(r"about\s*([\d.]+)\s*marks a paper", txt(soup.find("main") or soup))
    if m:
        out["aboutMarks"] = float(m.group(1))

    # topics by weightage -------------------------------------------------
    topics = []
    for li in panel.select("ol.wt-topics > li.wt-topic"):
        row = li.select_one(".wt-topic-row")
        name_el = row.select_one(".wt-name b") if row else None
        if not name_el:
            continue
        name = txt(name_el)
        tag = name_el.select_one(".wt-tag")
        if tag:
            name = txt(name_el).replace(txt(tag), "").strip()
        share_el = row.select_one(".wt-num b")
        go = row.select_one("a.wt-go")
        practise = None
        if go:
            mm = re.search(r"([\d,]+)", txt(go))
            if mm:
                practise = int(mm.group(1).replace(",", ""))
        bar = row.select_one(".wt-bar i")
        width = None
        if bar and bar.get("style"):
            mm = re.search(r"width:\s*([\d.]+)%", bar["style"])
            if mm:
                width = float(mm.group(1))
        subs = []
        for sub in li.select("details.wt-subs ul li"):
            sg = sub.select_one("a.wt-go")
            q = None
            if sg:
                mm = re.search(r"([\d,]+)", txt(sg))
                if mm:
                    q = int(mm.group(1).replace(",", ""))
            subs.append({"name": txt(sub.find("span")), "questions": q})
        topics.append(
            {
                "name": name,
                "share": num(txt(share_el)) if share_el else None,
                "questions": practise,
                "mostAsked": bool(tag),
                "barWidth": width,
                "subtopics": subs,
            }
        )
    out["topics"] = topics
    m = re.search(r"(\d+)\s+more topics? with no share", txt(panel))
    out["topicsWithoutShare"] = int(m.group(1)) if m else 0

    # question types that keep coming back ---------------------------------
    recurring = []
    for li in panel.select("ol.wt-types > li"):
        nm = li.select_one(".wt-name b")
        tag_small = li.select_one(".wt-name small")
        papers_el = li.select_one(".wt-num b")
        go = li.select_one("a.wt-go")
        tag, last = None, None
        if tag_small:
            t = txt(tag_small)
            parts = [p.strip() for p in t.split("·")]
            tag = parts[0] if parts else None
            mm = re.search(r"last asked\s*(\d{4})", t)
            if mm:
                last = int(mm.group(1))
        recurring.append(
            {
                "name": txt(nm),
                "tag": tag,
                "lastAsked": last,
                "papers": num(txt(papers_el)),
                "questions": (int(re.search(r"([\d,]+)", txt(go)).group(1).replace(",", "")) if go and re.search(r"([\d,]+)", txt(go)) else None),
            }
        )
    out["recurring"] = recurring

    # question mix ---------------------------------------------------------
    mix = []
    head = panel.find(id="wt-formats")
    sect = head.find_parent("section") if head else None
    if sect:
        sub = sect.select_one("p.wt-sub")
        if sub:
            mm = re.search(r"([\d,]+)", txt(sub))
            out["mixTotal"] = int(mm.group(1).replace(",", "")) if mm else None
        for row in sect.select(".dr-sh"):
            lab = txt(row.find("span"))
            pct = num(txt(row.find("b")))
            u = row.find("u")
            w = None
            if u and u.get("style"):
                mm = re.search(r"width:\s*([\d.]+)%", u["style"])
                if mm:
                    w = float(mm.group(1))
            mix.append({"label": lab, "pct": pct, "barWidth": w})
    out["questionMix"] = mix

    # year by year ---------------------------------------------------------
    years = []
    head = panel.find(id="wt-years")
    sect = head.find_parent("section") if head else None
    if sect:
        for div in sect.select(".dr-ybars > div"):
            marks = num(txt(div.find("span")))
            em = div.find("em")
            yy = txt(em)
            if marks is None or not yy.isdigit():
                continue
            years.append(
                {
                    "year": 2000 + int(yy),
                    "marks": marks,
                    "peak": "peak" in (div.get("class") or []),
                }
            )
        fine = sect.select_one("p.dr-fine")
        if fine:
            out["yearsNote"] = txt(fine)
    out["years"] = years

    foot = panel.select_one("p.dr-fine:last-of-type")
    if foot:
        out["footnote"] = txt(foot)
    return out


def main():
    meta = json.load(open(os.path.join(HERE, "weightage_meta.json")))
    data = {"generated": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "chapters": {}}
    for key, m in meta.items():
        path = os.path.join(RAW, key + ".html")
        if not os.path.exists(path):
            print("MISSING", key)
            continue
        rec = parse(open(path, encoding="utf-8").read(), key, m)
        if not rec:
            print("PARSE-FAIL", key)
            continue
        data["chapters"][key] = rec
    json.dump(data, open(OUT, "w"), indent=1, ensure_ascii=False)
    print("chapters", len(data["chapters"]))
    n_topics = sum(len(c["topics"]) for c in data["chapters"].values())
    n_rec = sum(len(c["recurring"]) for c in data["chapters"].values())
    print("topics", n_topics, "recurring", n_rec)
    miss = [k for k, c in data["chapters"].items() if not c.get("questionMix")]
    print("no questionMix:", len(miss), miss[:5])
    miss = [k for k, c in data["chapters"].items() if not c.get("years")]
    print("no years:", len(miss), miss[:5])
    miss = [k for k, c in data["chapters"].items() if not c.get("marksPerPaper")]
    print("no marks:", len(miss), miss[:5])


if __name__ == "__main__":
    main()
