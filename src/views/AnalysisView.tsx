import { useState } from "react";
import type { ViewProps } from "../App";
import { ANALYSIS, ANALYSIS_SUBJECTS, YEARS, analysisSubject, branchOf, filterPresence, type AnalysisSubject, type ChemistryBranch, type PresenceSort } from "../lib/analysis";
import { ChartIcon, ArrowRightIcon, SearchIcon } from "../components/icons";
import { navigate } from "../lib/hooks";
import "./analysis.css";

const pct = (value: number) => value + "%";
/* Chemistry's three strands, worn as a tag on each target chapter so a reader
   can see at a glance whether the list they are revising is physical,
   inorganic or organic. Colour and letter come from the branch itself; the
   word is always spelled out so the tag never relies on colour alone. */
function BranchTag({ subject, branch }: { subject: AnalysisSubject; branch: ChemistryBranch }) {
  if (subject !== "chemistry") return null;
  return <span className="analysis-branch" data-branch={branch}>{branch}</span>;
}
function Heat({ value }: { value: number }) {
  return <span className="analysis-heat num" data-level={value >= 90 ? "high" : value >= 75 ? "mid" : "low"}>{pct(value)}</span>;
}
export function AnalysisView({ arg }: ViewProps) {
  const subject = analysisSubject(arg);
  const current = ANALYSIS[subject];
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<PresenceSort>("combined");
  const [minimum, setMinimum] = useState(0);
  const shown = filterPresence(subject, query, sort, minimum);
  return (
    <div className="view shell view-analysis">
      <header className="analysis-hero">
        <div>
          <p className="analysis-kicker"><ChartIcon size={16} /> JEE MAIN 2027 / EXAM INTELLIGENCE</p>
          <h1>Study with a sharper focus.</h1>
          <p>Explore the chapters that consistently appeared in JEE Main and build your revision priorities around historical evidence.</p>
        </div>
        <div className="analysis-sample"><strong className="num">58</strong><span>shifts analysed</span><small>2024–2026 · MathonGo report</small></div>
      </header>
      <section aria-label="Subject coverage" className="analysis-overview">
        {ANALYSIS_SUBJECTS.map((key) => {
          const item = ANALYSIS[key];
          return <button key={key} type="button" className="analysis-subject" data-subject={key} aria-pressed={key === subject} onClick={() => { setQuery(""); navigate("#analysis/" + key); }}>
            <span className="analysis-subject-title"><span>{item.label}</span><ArrowRightIcon size={16} /></span>
            <strong className="analysis-marks num">{item.marks}<sup>+</sup><small> marks</small></strong>
            <span className="analysis-coverage"><span>{item.targets.length} target chapters</span><b className="num">{item.coverage}%</b></span>
            <span className="analysis-track" aria-hidden="true"><span style={{width: pct(item.coverage)}} /></span>
            <small>Historical shifts meeting target{key === "mathematics" ? " (approx.)" : ""}</small>
          </button>;
        })}
      </section>
      <div className="analysis-section-title"><div><p className="analysis-kicker">SUBJECT BREAKDOWN</p><h2>{current.label}</h2></div><a className="analysis-link" href={"#syllabus/" + subject}>Open chapter tracker <ArrowRightIcon size={15} /></a></div>
      <div className="analysis-layout">
        <section className="analysis-panel">
          <div className="analysis-panel-head"><h2>Target chapters</h2><p>Reported chapter combination for {current.marks}+ available marks{subject === "chemistry" ? ", labelled by branch" : ""}.</p></div>
          <ol className="analysis-target-list">{current.targets.map((chapter, index) => {
            const branch = branchOf(subject, chapter);
            return <li key={chapter}><span className="num">{String(index + 1).padStart(2,"0")}</span><span className="analysis-target-name">{chapter}</span>{branch && <BranchTag subject={subject} branch={branch} />}</li>;
          })}</ol>
        </section>
        <div className="analysis-detail">
          <section className="analysis-panel">
            <div className="analysis-panel-head"><h2>Target coverage by year</h2><p>Shifts where the selected chapters offered at least {current.marks} marks.</p></div>
            {current.shifts ? <div className="analysis-year-list">
              {current.shifts.map(([met,total], index) => <div className="analysis-year" key={YEARS[index]}><span>{YEARS[index]}</span><span className="analysis-track" aria-hidden="true"><span style={{width: pct(met/total*100)}} /></span><b className="num">{met}/{total}</b></div>)}
              <div className="analysis-year analysis-total"><b>Overall</b><span /><b className="num">{current.shifts.reduce((n,[met]) => n+met,0)}/58</b></div>
            </div> : <p className="analysis-unavailable">Approximately 88% overall. Year-wise target coverage was not provided in the report.</p>}
            {current.average !== undefined && <p className="analysis-note">Average available marks: <b className="num">{current.average}</b></p>}
          </section>
          <section className="analysis-panel">
            <div className="analysis-panel-head"><h2>Most consistent chapters</h2><p>Percentage of shifts containing each chapter, not its share of marks.</p></div>
            <div className="analysis-controls">
              <label className="analysis-search"><SearchIcon size={16} /><input aria-label="Search consistency chapters" placeholder="Find a chapter" value={query} onChange={e => setQuery(e.target.value)} /></label>
              <label>Sort by<select value={sort} onChange={e => setSort(e.target.value as PresenceSort)}><option value="combined">Combined</option>{YEARS.map(y => <option key={y} value={y}>{y}</option>)}</select></label>
              <label>Combined presence<select value={minimum} onChange={e => setMinimum(Number(e.target.value))}><option value={0}>All</option><option value={90}>90%+</option><option value={95}>95%+</option><option value={100}>100%</option></select></label>
            </div>
            <div className="analysis-legend"><span><Heat value={90} /> or more</span><span><Heat value={75} />–89.9%</span><span>Below 75%</span><span role="status">{shown.length} / {current.presence.length} chapters</span></div>
            <div className="analysis-table-scroll" tabIndex={0} role="region" aria-label="Historical chapter presence table">
              <table className="analysis-table"><thead><tr><th scope="col">Chapter</th>{YEARS.map(year => <th scope="col" key={year} aria-sort={sort === String(year) ? "descending" : undefined}>{year}</th>)}<th scope="col" aria-sort={sort === "combined" ? "descending" : undefined}>Overall</th></tr></thead>
                <tbody>{shown.map(row => <tr key={row.chapter}><th scope="row"><span className="analysis-rank num">{row.rank}</span>{row.chapter}</th>{row.yearly.map((value,index) => <td key={index}><Heat value={value} /></td>)}<td><strong className="num">{pct(row.combined)}</strong></td></tr>)}</tbody>
              </table>
              {!shown.length && <p className="analysis-unavailable">No matching chapters. Try a different search or threshold.</p>}
            </div>
          </section>
        </div>
      </div>
      <footer className="analysis-source"><strong>About these figures</strong><p>Source: supplied MathonGo JEE Main 2027 analysis report, reconstructed from video slides. Percentages reproduce the reported figures (some rounded). The target list and consistency ranking are different measures. Historical coverage is not a prediction or guaranteed score; use it alongside full syllabus preparation.</p><a href="https://www.youtube.com/watch?v=d6N64-JgdPc" target="_blank" rel="noreferrer">Original analysis video ↗</a></footer>
    </div>
  );
}
