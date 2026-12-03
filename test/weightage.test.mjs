import test from "node:test";
import assert from "node:assert/strict";
import {
  SUBJECT_MARKS,
  hasWeight,
  marksShare,
  normalisedTopics,
  paperFrequency,
  recentTrend,
  subjectRank,
  weightOf,
  wtMix,
  wtRecurring,
  wtTopics,
  wtYears,
} from "../src/lib/weightage.ts";

/* The published weightage is scraped data, so these tests pin the invariants
   the UI relies on rather than the numbers themselves: a mapping that stops
   resolving, a topic list that loses its shares, or a subject paper whose
   marks no longer add up all have to fail here. */

test("a subject's mapped marks add up to roughly one paper", () => {
  /* Each subject paper is about 100 marks. A mapping that drifts far from
     that means chapters are double-counted or silently dropped. */
  for (const [subject, marks] of Object.entries(SUBJECT_MARKS)) {
    assert.ok(marks > 80, subject + " only absorbs " + marks.toFixed(1) + " marks");
    assert.ok(marks < 125, subject + " absorbs " + marks.toFixed(1) + " marks — over-claimed");
  }
});

test("published chapters carry the three facts the panel prints", () => {
  let count = 0;
  for (const id of ["physics/heat-and-thermodynamics", "chemistry/coordination-compounds", "mathematics/sequences-and-series"]) {
    assert.ok(hasWeight(id), id + " lost its published weightage");
    const rec = weightOf(id);
    assert.ok(rec.marksPerPaper > 0, id + " has no marks");
    assert.ok(paperFrequency(id) >= 0 && paperFrequency(id) <= 100, id + " has an impossible frequency");
    const rank = subjectRank(id);
    assert.ok(rank && rank.at >= 1 && rank.at <= rank.of, id + " has an impossible rank");
    count += 1;
  }
  assert.equal(count, 3);
});

test("every topic list keeps its shares inside 0-100", () => {
  for (const id of ["chemistry/coordination-compounds", "physics/current-electricity", "mathematics/matrices-and-determinants"]) {
    const topics = wtTopics(id);
    assert.ok(topics.length > 0, id + " lost its topic split");
    for (const topic of topics) {
      if (topic.share == null) continue;
      assert.ok(topic.share >= 0 && topic.share <= 100, id + " / " + topic.name + " has share " + topic.share);
    }
    /* The normalised split must consume the whole chapter, otherwise a bar
       chart silently draws a chapter that is 60 % accounted for. */
    const norm = normalisedTopics(topics);
    const total = norm.reduce((n, t) => n + t.shareNorm, 0);
    assert.ok(Math.abs(total - 100) < 0.5, id + " normalises to " + total.toFixed(2) + "%");
  }
});

test("the year-by-year series is contiguous and ordered", () => {
  for (const id of ["chemistry/coordination-compounds", "physics/electrostatics"]) {
    const years = wtYears(id);
    assert.ok(years.length >= 10, id + " lost its year series");
    for (let i = 1; i < years.length; i++) {
      assert.equal(years[i].year, years[i - 1].year + 1, id + " has a gap at " + years[i].year);
    }
    assert.ok(years.every((y) => y.marks >= 0), id + " has a negative year");
  }
});

test("recurring question types name a paper count and a last-asked year", () => {
  const items = wtRecurring("chemistry/coordination-compounds");
  assert.ok(items.length >= 5, "expected a recurring list");
  for (const item of items) {
    assert.ok(item.name.length > 0);
    assert.ok(item.papers == null || item.papers > 0, item.name + " has no papers");
  }
});

test("the question mix is a percentage split", () => {
  const mix = wtMix("chemistry/coordination-compounds");
  assert.ok(mix.length >= 3, "expected a format mix");
  const total = mix.reduce((n, row) => n + (row.pct ?? 0), 0);
  assert.ok(total > 90 && total <= 101, "mix sums to " + total);
});

test("recent trend reports a direction and a previous value", () => {
  const trend = recentTrend("chemistry/coordination-compounds");
  assert.ok(trend, "expected a recent trend");
  assert.ok(["up", "down", "flat"].includes(trend.direction));
  assert.ok(trend.value > 0);
});

test("a chapter with no published weightage reports none, not zero", () => {
  /* p-Block was dropped from the syllabus: it must be absent rather than
     present with a zero, or the library would print "0.0 marks" as fact. */
  assert.equal(hasWeight("chemistry/p-block-elements"), false);
  assert.equal(weightOf("chemistry/p-block-elements"), null);
  assert.equal(marksShare("chemistry/p-block-elements"), 0);
});

test("complex numbers and quadratics each take half the shared chapter", () => {
  /* NextNotebook files both under one chapter and does not split its topics,
     so the mapping divides the marks. If that ever becomes a real split, this
     test is the reminder to delete the halving. */
  const cx = weightOf("mathematics/complex-numbers");
  const qt = weightOf("mathematics/quadratic-equation-and-inequalities");
  assert.ok(cx && qt);
  assert.equal(cx.partial, true);
  assert.equal(qt.partial, true);
  assert.ok(Math.abs(cx.marksPerPaper - qt.marksPerPaper) < 0.01);
});
