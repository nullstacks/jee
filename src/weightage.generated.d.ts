/* Hand-written types for src/weightage.generated.js (produced by
   tools/build-weightage.py). Keep in step with src/lib/weightage.ts. */

export interface GeneratedWtSubtopic {
  name: string;
  questions: number | null;
}

export interface GeneratedWtTopic {
  name: string;
  share: number | null;
  questions: number | null;
  mostAsked: boolean;
  barWidth: number | null;
  subtopics: GeneratedWtSubtopic[];
}

export interface GeneratedWtRecurring {
  name: string;
  tag: string | null;
  lastAsked: number | null;
  papers: number | null;
  questions: number | null;
}

export interface GeneratedWtMix {
  label: string;
  pct: number | null;
  barWidth: number | null;
}

export interface GeneratedWtYear {
  year: number;
  marks: number;
  peak: boolean;
}

export interface GeneratedWeight {
  keys: string[];
  marksPerPaper: number;
  paperFrequency: number | null;
  subjectRank: number;
  subjectRankOf: number;
  rankSubjectLabel: string;
  topics: GeneratedWtTopic[];
  partial: boolean;
}

export const WEIGHTAGE_DATA: {
  generated: string;
  source: string;
  chapters: Record<string, GeneratedWeight>;
};
