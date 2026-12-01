// Source: supplied JEE Main 2027 — MathonGo Analysis Report (58 shifts, 2024–2026).
// Values are transcribed, including rounding. Presence is not marks or weightage.
import { REPORTS } from "./reports.ts";

export const YEARS = [2024, 2025, 2026] as const;

/* Chemistry splits into three strands, and a revision list is far easier to
   act on when each target says which one it belongs to. The strand is not
   retyped by hand: it is read from the unit the chapter report declares, so a
   target and its own report page can never disagree.

   Names are matched loosely because the analysis report and the PYQ archive
   word the same chapter differently ("Some Basic Concepts (Mole Concept)" vs
   "Some Basic Concepts of Chemistry", "Aldehydes & Ketones" vs "Aldehydes,
   Ketones and Carboxylic Acids"). Parentheticals are dropped, then an exact
   match is tried, then a prefix match. A target neither finds stays
   unlabelled rather than guessed at. Only chemistry is mapped: the other
   subjects' units are strands of a different kind, not these. */
const BRANCH_LABEL: Record<string, ChemistryBranch> = {
  "physical chemistry": "Physical",
  "inorganic chemistry": "Inorganic",
  "organic chemistry": "Organic",
};
const SQUASH = (name: string) =>
  name.toLowerCase().replace(/&/g, "and").replace(/\(.*?\)/g, "").replace(/[^a-z0-9]/g, "");
const ALIAS: Record<string, string> = {
  generalorganicchemistry: "basics of organic chemistry",
  aldehydesandketones: "aldehydes, ketones and carboxylic acids",
  periodicityofproperties: "periodic table and periodicity",
  thermodynamics: "thermodynamics",
};
const CHEM_UNITS = REPORTS.filter((r) => r.subject === "chemistry").map((r) => ({ key: SQUASH(r.chapter), unit: r.unit }));
function chemistryBranch(chapter: string): ChemistryBranch | undefined {
  const wanted = SQUASH(ALIAS[SQUASH(chapter)] ?? chapter);
  const hit = CHEM_UNITS.find((r) => r.key === wanted) ?? CHEM_UNITS.find((r) => r.key.startsWith(wanted));
  return hit ? BRANCH_LABEL[hit.unit.toLowerCase()] : undefined;
}
export function branchOf(subject: AnalysisSubject, chapter: string): ChemistryBranch | undefined {
  return subject === "chemistry" ? chemistryBranch(chapter) : undefined;
}
export type AnalysisSubject = "physics" | "chemistry" | "mathematics";
export type ChemistryBranch = "Physical" | "Inorganic" | "Organic";
export type Presence = { rank: number; chapter: string; yearly: [number, number, number]; combined: number };
type SubjectAnalysis = { label: string; marks: number; coverage: number; average?: number; shifts?: [number, number][]; targets: string[]; presence: Presence[] };
function rows(source: string): Presence[] {
  return source.trim().split("\n").map((line, index) => {
    const [chapter, a, b, c, combined] = line.split("|");
    return { rank: index + 1, chapter, yearly: [Number(a), Number(b), Number(c)], combined: Number(combined) };
  });
}
export const ANALYSIS: Record<AnalysisSubject, SubjectAnalysis> = {
  physics: {
    label: "Physics", marks: 72, coverage: 95, average: 77,
    shifts: [[19,20],[19,19],[17,19]],
    targets: ["Ray Optics","Electrostatics","Current Electricity","Units, Dimensions & Measurement","Rotational Motion","Magnetic Effects of Current","Mechanical Properties of Fluids","Wave Optics","Semiconductor Electronics","Dual Nature of Radiation & Matter","Thermodynamics","Electromagnetic Waves","Kinetic Theory of Gases","Capacitance","Electromagnetic Induction","Atomic Physics","Alternating Current","Work, Energy & Power","Thermal Properties of Matter"],
    presence: rows(`Semiconductor Electronics|100|100|94.7|98.3
Ray Optics|85|100|100|94.8
Electrostatics|100|94.7|84.2|93.1
Units, Dimensions & Measurement|100|94.7|84.2|93.1
Rotational Motion|85|94.7|89.5|89.7
Wave Optics|90|73.7|94.7|86.2
Dual Nature of Radiation & Matter|100|78.9|73.7|84.5
Mechanical Properties of Fluids|95|73.7|78.9|82.8
Magnetic Effects of Current|95|78.9|73.7|82.8
Electromagnetic Waves|95|52.6|94.7|81.0
Current Electricity|100|57.9|78.9|79.3
Thermodynamics|75|84.2|63.2|74.1
Kinetic Theory of Gases|95|57.9|63.2|72.4
Capacitance|60|78.9|68.4|69.0
Atomic Physics|85|57.9|57.9|67.2`),
  },
  chemistry: {
    label: "Chemistry", marks: 60, coverage: 81,
    shifts: [[19,20],[13,19],[15,19]],
    targets: ["Coordination Compounds","Hydrocarbons","Structure of Atom","Chemical Kinetics","General Organic Chemistry","Chemical Bonding","Solutions","Some Basic Concepts (Mole Concept)","d & f Block Elements","Practical Organic Chemistry","Aldehydes & Ketones","Periodicity of Properties"],
    presence: rows(`Chemical Kinetics|100|95|100|98
Coordination Compounds|100|95|100|98
Structure of Atom|100|95|100|98
Biomolecules|100|100|89|97
Chemical Bonding|100|79|100|93
Practical Organic Chemistry|85|89|100|91
General Organic Chemistry|100|84|89|91
Electrochemistry|90|100|84|91
Some Basic Concepts|100|89|84|91
Thermodynamics|85|100|84|90
d and f Block Elements|100|84|84|90
Amines|80|84|100|88
Hydrocarbons|85|89|89|88
Periodicity of Properties|85|79|95|86
Solutions|80|84|89|84`),
  },
  mathematics: {
    label: "Mathematics", marks: 50, coverage: 88,
    targets: ["Three Dimensional Geometry","Sequences & Series","Functions","Differential Equations","Definite Integration","Vector Algebra","Permutation & Combination","Quadratic Equations","Binomial Theorem","Probability","Complex Numbers"],
    presence: rows(`Three Dimensional Geometry|100|100|100|100
Vector Algebra|100|100|94.7|98.3
Area Under Curves|100|94.7|94.7|96.6
Differential Equations|100|94.7|94.7|96.6
Sequences & Series|100|100|89.5|96.6
Definite Integration|100|78.9|100|93.1
Permutation & Combination|85|94.7|100|93.1
Probability|100|89.5|89.5|93.1
Binomial Theorem|95|100|84.2|93.1
Complex Numbers|95|78.9|94.7|89.7
Matrices|70|89.5|100|86.2
Quadratic Equations|90|89.5|78.9|86.2
Functions|95|78.9|78.9|84.5
Straight Lines|90|84.2|73.7|82.8
Sets & Relations|80|73.7|57.9|70.7`),
  },
};
export const ANALYSIS_SUBJECTS = Object.keys(ANALYSIS) as AnalysisSubject[];
export function analysisSubject(arg: string): AnalysisSubject {
  return ANALYSIS_SUBJECTS.find((key) => key === arg) ?? "physics";
}
export type PresenceSort = "combined" | "2024" | "2025" | "2026";
export function filterPresence(subject: AnalysisSubject, query: string, sort: PresenceSort, minimum: number): Presence[] {
  const score = (row: Presence) => sort === "combined" ? row.combined : row.yearly[YEARS.indexOf(Number(sort) as typeof YEARS[number])];
  return ANALYSIS[subject].presence
    .filter((row) => row.chapter.toLowerCase().includes(query.trim().toLowerCase()) && row.combined >= minimum)
    .sort((a, b) => score(b) - score(a) || a.rank - b.rank);
}
