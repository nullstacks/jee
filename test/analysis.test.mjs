import test from "node:test";
import assert from "node:assert/strict";
import { ANALYSIS, ANALYSIS_SUBJECTS, analysisSubject, branchOf, filterPresence } from "../src/lib/analysis.ts";
import { parseRoute } from "../src/core.ts";
import { sectionForView, tabItems } from "../src/lib/nav.ts";
test("analysis routes and navigation", () => {
  for (const subject of ANALYSIS_SUBJECTS) {
    const route = parseRoute("#analysis/" + subject);
    assert.equal(route.view,"analysis");
    assert.equal(sectionForView(route.view),"analysis");
    assert.equal(analysisSubject(route.arg),subject);
  }
  assert.equal(analysisSubject("unknown"),"physics");
  assert.ok(tabItems().some(item => item.hash === "#analysis"));
});
test("report counts and ranges", () => {
  assert.deepEqual(ANALYSIS_SUBJECTS.map(s => ANALYSIS[s].targets.length),[19,12,11]);
  for (const subject of ANALYSIS_SUBJECTS) {
    const item = ANALYSIS[subject];
    assert.equal(item.presence.length,15);
    for (const row of item.presence) assert.ok([row.combined,...row.yearly].every(p => Number.isFinite(p) && p >= 0 && p <= 100));
  }
  assert.equal(ANALYSIS.physics.shifts.reduce((n,[met]) => n+met,0),55);
  assert.equal(ANALYSIS.chemistry.shifts.reduce((n,[met]) => n+met,0),47);
  assert.equal(ANALYSIS.mathematics.shifts,undefined);
});
test("every chemistry target carries a branch, nothing else does", () => {
  const branches = ANALYSIS.chemistry.targets.map((chapter) => branchOf("chemistry", chapter));
  assert.deepEqual(branches.filter(Boolean).length, ANALYSIS.chemistry.targets.length);
  assert.deepEqual([...new Set(branches)].sort(), ["Inorganic", "Organic", "Physical"]);
  assert.equal(branchOf("chemistry", "Coordination Compounds"), "Inorganic");
  assert.equal(branchOf("chemistry", "Hydrocarbons"), "Organic");
  assert.equal(branchOf("chemistry", "Structure of Atom"), "Physical");
  for (const subject of ["physics", "mathematics"]) {
    for (const chapter of ANALYSIS[subject].targets) assert.equal(branchOf(subject, chapter), undefined);
  }
});
test("search, threshold and sorting", () => {
  assert.equal(filterPresence("physics"," ray optics ","combined",90)[0].chapter,"Ray Optics");
  assert.deepEqual(filterPresence("mathematics","","combined",100).map(row => row.chapter),["Three Dimensional Geometry"]);
  const sorted = filterPresence("chemistry","","2026",0);
  assert.ok(sorted.every((row,index) => index === 0 || sorted[index-1].yearly[2] >= row.yearly[2]));
});
