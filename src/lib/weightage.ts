/* ═══════════════════════════════════════════════════════════════════
   Published weightage, from NextNotebook's JEE Main chapter pages.

   The archive in reports.ts answers "what appeared in the papers we read".
   This module answers a different question the same reader asks: "what does
   the exam board's own chapter weightage say, chapter by chapter, topic by
   topic". The numbers come from

     https://www.nextnotebook.com/jee-main/weightage
     https://www.nextnotebook.com/chapters/jee-main/<key>?tab=weightage&from=marks

   scraped once by tools/build-weightage.py and shipped as static data, so the
   site never calls the network at runtime.

   Two scales live here and they must never be mixed:

     marksPerPaper  — marks a single paper spends on the chapter (NN's scale)
     share          — percent of the chapter's own past questions a topic holds

   Priority is computed on marks-per-paper share of the subject, so the
   chapter library ranks chapters the way NextNotebook ranks them and the
   "2 of 19" fact on a chapter page can never contradict the list.
   ═══════════════════════════════════════════════════════════════════ */
import { WEIGHTAGE_DATA } from "../weightage.generated.js";

export interface WtSubtopic {
  name: string;
  questions: number | null;
}

export interface WtTopic {
  name: string;
  share: number | null;
  questions: number | null;
  mostAsked: boolean;
  barWidth: number | null;
  subtopics: WtSubtopic[];
}

export interface WtRecurring {
  name: string;
  tag: string | null;
  lastAsked: number | null;
  papers: number | null;
  questions: number | null;
}

export interface WtMix {
  label: string;
  pct: number | null;
  barWidth: number | null;
}

export interface WtYear {
  year: number;
  marks: number;
  peak: boolean;
}

export interface ChapterWeight {
  /** NextNotebook chapter keys this site chapter takes its weight from. */
  keys: string[];
  /** Marks a paper spends on it, on average, across every paper NN counts. */
  marksPerPaper: number;
  /** Percent of papers that ask it at least once. */
  paperFrequency: number | null;
  subjectRank: number;
  subjectRankOf: number;
  rankSubjectLabel: string;
  topics: WtTopic[];
  /** True when the marks are a pro-rated slice of a chapter NN files whole. */
  partial: boolean;
}

interface RawChapter extends ChapterWeight {
  recentMarks?: number;
  recentWindow?: string;
  recentDirection?: "up" | "down" | "flat";
  recentPrev?: number;
  topicCount?: number;
  pastQuestions?: number;
  paperShare?: number;
  topicsWithoutShare?: number;
  mixTotal?: number;
  questionMix?: WtMix[];
  recurring: WtRecurring[];
  years: WtYear[];
  yearsNote?: string;
  footnote?: string;
  name?: string;
  slug?: string;
  sourceUrl?: string;
}

export const WEIGHTAGE_GENERATED = WEIGHTAGE_DATA.generated;
export const WEIGHTAGE_SOURCE = WEIGHTAGE_DATA.source;

const RAW = WEIGHTAGE_DATA.chapters as unknown as Record<string, RawChapter>;

export function weightOf(id: string): RawChapter | null {
  return RAW[id] ?? null;
}

export function hasWeight(id: string): boolean {
  return !!RAW[id];
}

/* Total marks every mapped chapter of a subject absorbs in one paper. This is
   the denominator of "share of the subject", and it is a real number a reader
   can check: the mapped chapters should add up to roughly one subject paper
   (100 marks, 25 questions at 4 marks). */
export const SUBJECT_MARKS: Record<string, number> = (() => {
  const totals: Record<string, number> = {};
  for (const [id, rec] of Object.entries(RAW)) {
    const subject = id.split("/")[0];
    totals[subject] = (totals[subject] ?? 0) + rec.marksPerPaper;
  }
  return totals;
})();

/** Marks-per-paper as a percentage of the subject's whole paper. */
export function marksShare(id: string): number {
  const rec = RAW[id];
  if (!rec) return 0;
  const total = SUBJECT_MARKS[id.split("/")[0]] ?? 0;
  return total ? (rec.marksPerPaper / total) * 100 : 0;
}

/* Same three bands the archive used, applied to the published share so a
   reader who has already learned "high = 4.5 % of a paper" keeps the scale. */
export const WT_CUT = { H: 4.5, M: 1.5 } as const;

export function wtPriority(id: string): "H" | "M" | "L" {
  const share = marksShare(id);
  if (share >= WT_CUT.H) return "H";
  if (share >= WT_CUT.M) return "M";
  return "L";
}

export function paperFrequency(id: string): number | null {
  return RAW[id]?.paperFrequency ?? null;
}

export function subjectRank(id: string): { at: number; of: number } | null {
  const rec = RAW[id];
  if (!rec) return null;
  return { at: rec.subjectRank, of: rec.subjectRankOf };
}

/** Absolute URL of the NextNotebook page a chapter's weight came from. */
export function sourceUrl(id: string): string | null {
  return RAW[id]?.sourceUrl ?? null;
}

/* Charts need a scale that is comparable inside one subject, so bars are drawn
   against the heaviest chapter of that subject rather than against 100. */
export const SUBJECT_MARKS_MAX: Record<string, number> = (() => {
  const max: Record<string, number> = {};
  for (const [id, rec] of Object.entries(RAW)) {
    const subject = id.split("/")[0];
    max[subject] = Math.max(max[subject] ?? 0, rec.marksPerPaper);
  }
  return max;
})();

export function barShare(id: string): number {
  const rec = RAW[id];
  if (!rec) return 0;
  const max = SUBJECT_MARKS_MAX[id.split("/")[0]] || 1;
  return Math.min(100, (rec.marksPerPaper / max) * 100);
}

export function rankOf(id: string): number | null {
  return RAW[id]?.subjectRank ?? null;
}

/* ─────────────── per-chapter detail, for the report page ─────────────── */

export function wtTopics(id: string): WtTopic[] {
  return RAW[id]?.topics ?? [];
}

export function wtRecurring(id: string): WtRecurring[] {
  return RAW[id]?.recurring ?? [];
}

export function wtMix(id: string): WtMix[] {
  return RAW[id]?.questionMix ?? [];
}

export function wtYears(id: string): WtYear[] {
  return RAW[id]?.years ?? [];
}

export function recentTrend(
  id: string,
): { value: number; prev: number; direction: "up" | "down" | "flat"; window: string } | null {
  const rec = RAW[id];
  if (!rec || rec.recentMarks == null) return null;
  return {
    value: rec.recentMarks,
    prev: rec.recentPrev ?? rec.recentMarks,
    direction: rec.recentDirection ?? "flat",
    window: rec.recentWindow ?? "recent",
  };
}

/** The whole-paper figures NextNotebook prints above the topic split. */
export function wtHeadline(
  id: string,
): { marks: number; frequency: number | null; pastQuestions: number | null; topicCount: number | null } | null {
  const rec = RAW[id];
  if (!rec) return null;
  return {
    marks: rec.marksPerPaper,
    frequency: rec.paperFrequency,
    pastQuestions: rec.pastQuestions ?? null,
    topicCount: rec.topicCount ?? null,
  };
}

/* A topic's own share, re-based so the claimed topics add to 100. NN truncates
   its topic list ("2 more topics with no share of their own"), and a chapter
   we only partly claim would otherwise look like it has a thin topic split. */
export function topicShareTotal(topics: WtTopic[]): number {
  return topics.reduce((n, t) => n + (t.share ?? 0), 0);
}

export function normalisedTopics(topics: WtTopic[]): (WtTopic & { shareNorm: number })[] {
  const total = topicShareTotal(topics);
  return topics.map((t) => ({
    ...t,
    shareNorm: total ? ((t.share ?? 0) / total) * 100 : 0,
  }));
}

export const SOURCE_LABEL = "NextNotebook · JEE Main chapter weightage";
