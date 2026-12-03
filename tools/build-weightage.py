#!/usr/bin/env python3
"""Map the site's 92 chapter reports onto NextNotebook's 70 JEE Main chapters.

The two lists do not line up one-to-one:

  * NextNotebook keeps NCERT's chapter list, so it has one "Conic Sections"
    where the site has four reports (Circle, Parabola, Ellipse, Hyperbola).
  * It merges chemical and ionic equilibrium into one "Equilibrium", while the
    site splits them.
  * It splits physics into "Thermodynamics" / "Kinetic Theory" / "Thermal
    Properties of Matter" where the site has one "Heat and Thermodynamics".
  * 22 of the site's chapters have no NextNotebook chapter at all (p-Block,
    Salt Analysis, Solid State, ...) because NCERT dropped them from the JEE
    syllabus after 2023 while the site still carries their PYQ archive.

So a mapping is either

    {"chapters": [{"key": "kemh110"}]}                       whole chapter
    {"chapters": [{"key": "kemh110", "topics": ["Circle:"]}]} only some topics

and the marks for a site chapter are that chapter's marks-per-paper pro-rated
by the share of NextNotebook's topics it claims. A chapter that claims none of
another chapter's topics gets nothing from it.

Run: python3 tools/build-weightage.py   (writes src/weightage.generated.js)
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "data", "weightage.json")
OUT = os.path.join(ROOT, "src", "weightage.generated.js")

# ── site chapter id  →  nextnotebook chapter(s) ──────────────────────────
# `topics` entries are case-insensitive prefixes of NextNotebook topic names;
# omitting `topics` claims the whole chapter.
MAP = {
    # ─────────────── Physics ───────────────
    "physics/units-and-measurements": [{"key": "keph101"}],
    "physics/motion-in-a-straight-line": [{"key": "keph102"}],
    "physics/motion-in-a-plane": [{"key": "keph103"}],
    "physics/vector-algebra": [{"key": "keph103", "topics": ["Position Vector", "Velocity and Acceleration in Plane", "Relative Velocity in Two"]}],
    "physics/laws-of-motion": [{"key": "keph104"}],
    "physics/circular-motion": [{"key": "keph104", "topics": ["Non-inertial frames"]}],
    "physics/work-power-and-energy": [{"key": "keph105"}],
    "physics/center-of-mass": [{"key": "keph106", "topics": ["Centre of Mass", "Motion of the Centre of Mass"]}],
    "physics/rotational-motion": [
        {"key": "keph106", "topics": ["Moment of inertia", "Torque and fixed-axis", "Angular momentum", "Rotational work", "Rigid-body motion", "Rigid-body equilibrium"]}
    ],
    "physics/gravitation": [{"key": "keph107"}],
    "physics/properties-of-matter": [{"key": "keph201"}, {"key": "keph202"}],
    "physics/heat-and-thermodynamics": [{"key": "keph204"}, {"key": "keph205"}, {"key": "keph203"}],
    "physics/simple-harmonic-motion": [{"key": "keph206"}],
    "physics/waves": [{"key": "keph207"}],
    "physics/electrostatics": [{"key": "leph101"}],
    "physics/capacitor": [{"key": "leph102", "topics": ["Combination and Redistribution of Capac", "Energy Stored in Capac", "Capacitance and Standard", "Effect of Dielectrics on Capacitance", "Dielectrics and Polarisation"]}],
    "physics/current-electricity": [{"key": "leph103"}],
    "physics/magnetics": [{"key": "leph104"}],
    "physics/magnetic-properties-of-matter": [{"key": "leph105"}],
    "physics/electromagnetic-induction": [{"key": "leph106"}],
    "physics/alternating-current": [{"key": "leph107"}],
    "physics/electromagnetic-waves": [{"key": "leph108"}],
    "physics/geometrical-optics": [{"key": "leph201"}],
    "physics/wave-optics": [{"key": "leph202"}],
    "physics/dual-nature-of-radiation": [{"key": "leph203"}],
    "physics/atoms-and-nuclei": [{"key": "leph204"}, {"key": "leph205"}],
    "physics/electronic-devices": [{"key": "leph206"}],
    "physics/communication-systems": [],

    # ─────────────── Chemistry ───────────────
    "chemistry/some-basic-concepts-of-chemistry": [{"key": "kech101"}],
    "chemistry/structure-of-atom": [{"key": "kech102"}],
    "chemistry/periodic-table-and-periodicity": [{"key": "kech103"}],
    "chemistry/chemical-bonding-and-molecular-structure": [{"key": "kech104"}],
    "chemistry/thermodynamics": [{"key": "kech105"}],
    "chemistry/chemical-equilibrium": [{"key": "kech106", "topics": ["Chemical Equilibrium", "Le Chatelier", "Physical Equilibrium"]}],
    "chemistry/ionic-equilibrium": [{"key": "kech106", "topics": ["Ionic Equilibrium", "Buffer Solutions", "Salt Hydrolysis", "Acid–Base Theories"]}],
    "chemistry/redox-reactions": [{"key": "kech201"}],
    "chemistry/basics-of-organic-chemistry": [{"key": "kech202"}],
    "chemistry/hydrocarbons": [{"key": "kech203"}],
    "chemistry/solutions": [{"key": "lech101"}],
    "chemistry/electrochemistry": [{"key": "lech102"}],
    "chemistry/chemical-kinetics-and-nuclear-chemistry": [{"key": "lech103"}],
    "chemistry/d-and-f-block-elements": [{"key": "lech104"}],
    "chemistry/coordination-compounds": [{"key": "lech105"}],
    "chemistry/haloalkanes-and-haloarenes": [{"key": "lech201"}],
    "chemistry/alcohols-phenols-and-ethers": [{"key": "lech202"}],
    "chemistry/aldehydes-ketones-and-carboxylic-acids": [{"key": "lech203"}],
    "chemistry/compounds-containing-nitrogen": [{"key": "lech204"}],
    "chemistry/biomolecules": [{"key": "lech205"}],
    # dropped from the JEE syllabus — no NextNotebook chapter exists
    "chemistry/hydrogen": [],
    "chemistry/s-block-elements": [],
    "chemistry/p-block-elements": [],
    "chemistry/isolation-of-elements": [],
    "chemistry/surface-chemistry": [],
    "chemistry/gaseous-state": [],
    "chemistry/solid-state": [],
    "chemistry/polymers": [],
    "chemistry/chemistry-in-everyday-life": [],
    "chemistry/practical-organic-chemistry": [],
    "chemistry/environmental-chemistry": [],
    "chemistry/salt-analysis": [],

    # ─────────────── Mathematics ───────────────
    "mathematics/sets-and-relations": [{"key": "kemh101"}, {"key": "lemh101", "topics": ["Types and Properties of Relations"]}],
    # NextNotebook files these two under one chapter ("Complex Numbers and
    # Quadratic Equations") and its topic panel does not split them, so the
    # marks are divided evenly and flagged as such in the UI.
    "mathematics/complex-numbers": [{"key": "kemh104", "split": 0.5}],
    "mathematics/quadratic-equation-and-inequalities": [{"key": "kemh104", "split": 0.5}],
    "mathematics/sequences-and-series": [{"key": "kemh108"}],
    "mathematics/binomial-theorem": [{"key": "kemh107"}],
    "mathematics/permutations-and-combinations": [{"key": "kemh106"}],
    "mathematics/mathematical-induction": [],
    "mathematics/mathematical-reasoning": [],
    "mathematics/logarithm": [],
    "mathematics/functions": [
        {"key": "kemh102", "topics": ["Domain, range", "Classification and composition", "Algebra of real functions", "Functions: definition"]},
        {"key": "lemh101", "topics": ["Types and Classification of Functions", "Operations and Composition", "Invertible Functions"]},
        {"key": "kemh102", "topics": ["Inverse functions"]},
    ],
    "mathematics/matrices-and-determinants": [{"key": "lemh103"}, {"key": "lemh104"}],
    "mathematics/trigonometric-ratio-and-identites": [
        {"key": "kemh103", "topics": ["Trigonometric Ratios of Sums", "Multiple- and Submultiple", "Trigonometric Expressions", "Trigonometric Identities", "Introduction to Trigonometry"]}
    ],
    "mathematics/trigonometric-functions-and-equations": [
        {"key": "kemh103", "topics": ["Trigonometric Equations", "Trigonometric Graphs", "Trigonometric Functions: Signs"]}
    ],
    "mathematics/inverse-trigonometric-functions": [{"key": "lemh102"}],
    "mathematics/properties-of-triangle": [{"key": "kemh103", "topics": ["Trigonometry in Triangle Geometry"]}],
    "mathematics/height-and-distance": [{"key": "kemh103", "topics": ["Applications of Trigonometry to Heights"]}],
    "mathematics/straight-lines-and-pair-of-straight-lines": [{"key": "kemh109"}],
    "mathematics/circle": [{"key": "kemh110", "topics": ["Circle:"]}],
    "mathematics/parabola": [{"key": "kemh110", "topics": ["Parabola"]}],
    "mathematics/ellipse": [{"key": "kemh110", "topics": ["Ellipse"]}],
    "mathematics/hyperbola": [{"key": "kemh110", "topics": ["Hyperbola", "Rectangular Hyperbola", "Conic Sections: Definitions"]}],
    "mathematics/vector-algebra": [{"key": "lemh204"}],
    "mathematics/3d-geometry": [{"key": "lemh205"}],
    "mathematics/limits-continuity-and-differentiability": [
        {"key": "lemh105", "topics": ["Continuity of functions", "Limits and methods", "Indeterminate forms"]},
        {"key": "kemh112", "topics": ["Meaning of a Limit", "Algebra and Standard Results", "Exponential, Logarithmic", "L’Hôpital", "Trigonometric Limits", "Limits at Infinity", "Indeterminate Forms"]},
    ],
    "mathematics/differentiation": [
        {"key": "lemh105", "topics": ["Rules and standard derivatives", "Special methods of differentiation", "Differentiability and the derivative", "Second-order derivatives"]},
        {"key": "kemh112", "topics": ["Derivative at a Point", "Differentiation Rules"]},
    ],
    "mathematics/application-of-derivatives": [{"key": "lemh106"}],
    "mathematics/indefinite-integrals": [{"key": "lemh201", "topics": ["Introduction to Indefinite", "Fundamental Integration Formulae", "Integration by Partial Fractions", "Special and Miscellaneous Forms"]}],
    "mathematics/definite-integration": [
        {"key": "lemh201", "topics": ["Substitution and Trigonometric", "Evaluation of Definite", "Definite Integrals, Limits", "Integration by Parts", "Fundamental Theorem", "Meaning and Geometric Interpretation"]}
    ],
    "mathematics/area-under-the-curves": [{"key": "lemh202"}],
    "mathematics/differential-equations": [{"key": "lemh203"}],
    "mathematics/statistics": [{"key": "kemh113"}],
    "mathematics/probability": [{"key": "lemh207"}, {"key": "kemh114"}],
}


def norm(s):
    return re.sub(r"\s+", " ", s.replace("’", "'").replace("–", "-")).strip().lower()


def claim(nn_chapter, entry):
    """Topics claimed from one NextNotebook chapter → (share %, topics, partial).

    A chapter's topic shares do not always add to 100: the panel prints the
    topics that carry the chapter and then says "N more topics with no share
    of their own". When we claim a subset, the shares are normalised against
    the chapter's own listed total, so the split always consumes the whole
    chapter instead of quietly losing the tail.

    `split` is the escape hatch for a chapter NextNotebook does not divide at
    all (Complex Numbers vs Quadratic Equations share one topic in its data):
    it hands over that fraction of the marks and carries the whole topic list
    so the reader can still see what the marks are made of.
    """
    topics = nn_chapter.get("topics", [])
    if entry.get("split"):
        return entry["split"] * 100.0, topics, True
    if not entry.get("topics"):
        return 100.0, topics, False
    wanted = [norm(t) for t in entry["topics"]]
    picked = []
    for t in topics:
        name = norm(t["name"])
        if any(name.startswith(w) or w.startswith(name) for w in wanted):
            picked.append(t)
    share = sum((t.get("share") or 0) for t in picked)
    listed = sum((t.get("share") or 0) for t in topics)
    if not listed:
        return 0.0, picked, True
    return min(100.0, (share / listed) * 100.0), picked, True


def _scaled_topics(nn_chapter, picked, fraction):
    """Re-base a subset of one chapter's topics onto this site chapter's pool.

    NextNotebook's shares are percentages of *its own* chapter. When we claim
    only part of it (or merge three chapters into one), the shares have to be
    multiplied by the fraction of the marks we took and divided by the listed
    total, so the merged list still adds up to 100 % of what we are showing.
    """
    listed = sum((t.get("share") or 0) for t in nn_chapter.get("topics", []))
    if not listed:
        return []
    out = []
    for t in picked:
        copy = dict(t)
        copy["share"] = round(((t.get("share") or 0) / listed) * fraction * 100, 1)
        out.append(copy)
    return out


def _recent_marks(entries, nn, prev=False):
    """Marks a paper in the recent window, summed over the claimed chapters.

    `prev` reads the same window's earlier value, so the trend arrow compares
    like with like: a merged chapter must not compare its 2024-26 total to one
    constituent's older figure.
    """
    total = 0.0
    for entry in entries:
        ch = nn.get(entry["key"])
        if not ch:
            continue
        value = ch.get("recentPrev") if prev else ch.get("recentMarks")
        if value is None:
            continue
        share, _picked, is_partial = claim(ch, entry)
        total += value * (share / 100.0 if is_partial else 1.0)
    return round(total, 2) if total else None


def _detail(entries, nn, picked_topics):
    """The panels below the topic list: recurring shapes, format mix, years.

    A site chapter can be built from several NextNotebook chapters, so these
    are merged. Recurring types are concatenated and trimmed to the strongest
    dozen; the format mix is folded together by label; the year series is
    summed, because a reader asking "what did 2024 spend on this" wants the
    whole chapter we are showing, not one constituent of it.
    """
    recurring, mix, years = [], {}, {}
    mix_total = None
    note = None
    for entry in entries:
        ch = nn.get(entry["key"])
        if not ch:
            continue
        for item in ch.get("recurring") or []:
            recurring.append(item)
        # A format's share of the merged pool is weighted by how many questions
        # that chapter actually has. Averaging the percentages instead lets a
        # chapter with 40 questions outvote one with 300 and pushes the column
        # past 100 %.
        ch_total = ch.get("mixTotal") or ch.get("pastQuestions") or 0
        for row in ch.get("questionMix") or []:
            label = row["label"]
            bucket = mix.setdefault(label, {"label": label, "pct": 0.0, "count": 0.0, "weight": 0.0})
            bucket["pct"] += (row.get("pct") or 0) * ch_total
            bucket["count"] += ch_total
            bucket["weight"] += ch_total
        for y in ch.get("years") or []:
            slot = years.setdefault(y["year"], {"year": y["year"], "marks": 0.0, "peak": False})
            slot["marks"] = round(slot["marks"] + y["marks"], 2)
            slot["peak"] = slot["peak"] or bool(y.get("peak"))
        if mix_total is None and ch.get("mixTotal"):
            mix_total = ch["mixTotal"]
        if note is None and ch.get("yearsNote"):
            note = ch["yearsNote"]

    # Only keep a chapter's own peak flag when this site chapter is that one
    # chapter; otherwise the tallest bar of the merged series is the peak.
    merged_years = [years[y] for y in sorted(years)]
    top_year = None
    if merged_years:
        # Ties go to the most recent year: a reader planning next season cares
        # about the latest peak, not the oldest.
        top_year = max(merged_years, key=lambda y: (y["marks"], y["year"]))["year"]
    for y in merged_years:
        y["peak"] = y["year"] == top_year

    recurring.sort(key=lambda i: (i.get("papers") or 0), reverse=True)
    mix_rows = [
        {
            "label": v["label"],
            "pct": round(v["pct"] / v["weight"]) if v["weight"] else 0,
            "barWidth": round(v["pct"] / v["weight"], 1) if v["weight"] else 0,
        }
        for v in mix.values()
    ]
    mix_rows.sort(key=lambda r: r["pct"], reverse=True)
    # NextNotebook's own format rows do not always add to exactly 100 (it
    # rounds each one), and merging several chapters multiplies that drift. The
    # panel draws these on a 0-100 track, so re-base the column once here.
    total_pct = sum(r["pct"] for r in mix_rows)
    if mix_rows and total_pct > 0:
        for r in mix_rows:
            r["pct"] = round(r["pct"] / total_pct * 100)
            r["barWidth"] = round(r["pct"], 1)

    return {
        "recurring": recurring[:12],
        "questionMix": mix_rows,
        "mixTotal": mix_total,
        "years": merged_years,
        "yearsNote": note,
    }


def main():
    data = json.load(open(SRC, encoding="utf-8"))
    nn = data["chapters"]
    out = {}

    for site_id, entries in MAP.items():
        marks = 0.0
        freq = 0
        picked_all = []
        keys = []
        partial = False
        for entry in entries:
            ch = nn.get(entry["key"])
            if not ch:
                continue
            share, picked, is_partial = claim(ch, entry)
            per_paper = ch.get("marksPerPaper") or 0
            fraction = share / 100.0 if is_partial else 1.0
            marks += per_paper * fraction
            partial = partial or is_partial
            if picked:
                freq = max(freq, ch.get("paperFrequency") or 0)
                keys.append(entry["key"])
            picked_all.extend(_scaled_topics(ch, picked, fraction))

        if not entries:
            continue  # no NextNotebook source at all

        # A site chapter built from several NextNotebook chapters concatenates
        # their topic lists, each scaled to the slice of marks we took. Those
        # slices do not add to 100 on their own, so re-base the whole list once
        # here: the printed percentage and the bar width must be the same
        # number, or a 47 % topic draws a 15 % bar.
        picked_all.sort(key=lambda t: (t.get("share") or 0), reverse=True)
        total_share = sum((t.get("share") or 0) for t in picked_all)
        if total_share > 0:
            for t in picked_all:
                t["share"] = round(((t.get("share") or 0) / total_share) * 100, 1)

        rec_now = _recent_marks(entries, nn)
        rec_prev = _recent_marks(entries, nn, prev=True)

        out[site_id] = {
            "keys": sorted(set(keys)),
            "marksPerPaper": round(marks, 2),
            "paperFrequency": freq or None,
            "topics": picked_all,
            "partial": partial,
            "sourceUrl": next(
                (nn[e["key"]].get("sourceUrl") for e in entries if nn.get(e["key"], {}).get("sourceUrl")),
                None,
            ),
            "recentMarks": rec_now,
            "recentPrev": rec_prev,
            "recentWindow": next((nn[e["key"]].get("recentWindow") for e in entries if nn.get(e["key"], {}).get("recentWindow")), None),
            # Derived from the merged figures, not copied from the first
            # chapter: a merged chapter's arrow must compare its own total to
            # its own previous total.
            "recentDirection": (
                "flat"
                if rec_now is None or rec_prev is None or abs(rec_now - rec_prev) < 0.05
                else ("up" if rec_now > rec_prev else "down")
            ),
            **_detail(entries, nn, picked_all),
        }

    # The subject rank is recomputed on our own mapped set so the four
    # "2 of 19" style facts always agree with the list on the same page.
    by_subject = {}
    for site_id, rec in out.items():
        by_subject.setdefault(site_id.split("/")[0], []).append(site_id)
    for subject, ids in by_subject.items():
        ids.sort(key=lambda i: (-out[i]["marksPerPaper"], i))
        for rank, site_id in enumerate(ids, 1):
            nn_named = {
                "physics": "Physics",
                "chemistry": "Chemistry",
                "mathematics": "Mathematics",
            }[subject]
            out[site_id]["subjectRank"] = rank
            out[site_id]["subjectRankOf"] = len(ids)
            out[site_id]["rankSubjectLabel"] = nn_named

    payload = {
        "generated": data["generated"],
        "source": "https://www.nextnotebook.com/jee-main/weightage",
        "chapters": out,
    }
    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write("/* Generated by tools/build-weightage.py from data/weightage.json - do not edit. */\n")
        fh.write("export const WEIGHTAGE_DATA = ")
        json.dump(payload, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")

    mapped = len(out)
    total = len(MAP)
    print(f"mapped {mapped}/{total} site chapters")
    for subject in ("physics", "chemistry", "mathematics"):
        rows = sorted(
            ((v["marksPerPaper"], k) for k, v in out.items() if k.startswith(subject)),
            reverse=True,
        )
        print(f"\n{subject} ({len(rows)}):")
        for marks, k in rows:
            print(f"  {marks:5.2f}  {k}")
    missing = [k for k in MAP if k not in out]
    if missing:
        print("\nno weightage data:", len(missing), missing)


if __name__ == "__main__":
    main()
