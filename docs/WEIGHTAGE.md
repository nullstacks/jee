# Published weightage (NextNotebook)

The chapter library and every report page carry a **Published weightage** panel
built from NextNotebook's JEE Main chapter data — the "marks a paper" figure,
the topic split, the recurring question shapes, the format mix and the
year-by-year marks.

Two sources:

| Source | What it gives |
|---|---|
| `https://www.nextnotebook.com/jee-main/weightage` | the ranked list: marks, frequency, rank |
| `https://www.nextnotebook.com/chapters/jee-main/<key>?tab=weightage&from=marks` | the per-chapter panel (needs a login cookie) |

## Rebuild

```bash
# 1. crawl (needs a cookies.json export from the browser; caches raw HTML)
pip install requests beautifulsoup4 lxml
python3 tools/scrape/fetch_weightage.py cookies.json
python3 tools/scrape/reparse_weightage.py       # → weightage.json

# 2. map onto this site's chapters and emit the bundle
cp weightage.json data/weightage.json
python3 tools/build-weightage.py                # → src/weightage.generated.js

# 3. verify
npx tsc --noEmit && npm test && npm run build
```

`reparse_weightage.py` never touches the network — it reads `raw_wt/*.html`, so
a parser fix costs nothing.

## The mapping is the hard part

This site has 92 chapter reports; NextNotebook has 71 chapters. They do not line
up one-to-one, and `tools/build-weightage.py` owns that difference:

- **Splits by topic.** NextNotebook's "Conic Sections" is four reports here
  (Circle, Parabola, Ellipse, Hyperbola); it is divided by each topic's share.
- **Splits by marks.** "Equilibrium" splits into Chemical and Ionic here, again
  by topic share. "Electrostatic Potential and Capacitance" gives up only its
  capacitor topics to Capacitor.
- **Merges.** Heat and Thermodynamics is three NextNotebook chapters
  (Thermodynamics + Kinetic Theory + Thermal Properties of Matter).
- **Even halves.** Complex Numbers and Quadratic Equations share one
  NextNotebook topic, so the marks are halved and the row is marked `partial`.
- **No source.** 16 chapters (p-Block, Salt Analysis, Solid State, …) were
  dropped from the NCERT syllabus and have no NextNotebook chapter. They show a
  notice instead of a number.

Every derived figure is flagged `partial: true` in the generated bundle.

## Two rules that keep the numbers honest

1. **Shares are re-based, never printed raw.** NextNotebook's topic shares are
   percentages of *its* chapter and its list truncates the tail ("2 more topics
   with no share of their own"). A merged chapter's slices therefore do not add
   to 100, so the whole list is normalised once in the generator. The printed
   percentage and the bar width must be the same number.
2. **A sliver is not a measurement.** Below one mark a paper, the derived figure
   is an artefact of how NextNotebook groups topics (Vector Algebra lives inside
   Motion in a Plane there, and works out to 0.4 marks against 37 real
   questions). Those chapters hide the published column and fall back to the
   archive's own recent share for their priority band. See
   `hasPublishedWeight()` in `src/lib/reports.ts`.

## Priority bands now come from the published share

`priorityOf()` in `src/lib/reports.ts` uses the published marks share of the
subject paper where one exists, and the archive's recent share otherwise. The
bands (4.5 % / 1.5 %) are unchanged, so a reader who already learned the scale
keeps it — but the band now agrees with the rank printed on the same row.
