import type { WtMix, WtRecurring, WtTopic, WtYear } from "../lib/weightage";

/* ═══════════════════════════════════════════════════════════════════
   The published-weightage panel, rebuilt to read like NextNotebook's own
   chapter tab: a row of headline facts, then topics ranked by share with
   their bar, then the recurring question shapes, the question mix, and the
   year-by-year marks.

   Everything here is plain markup on the site's tokens — no new colours, no
   third-party styles. The shapes (a thin track with a filled bar, a numeral
   column on the right) follow NextNotebook so a reader moving between the two
   sites does not have to re-learn the table.
   ═══════════════════════════════════════════════════════════════════ */

export function WtFacts({
  facts,
}: {
  facts: { label: string; value: string; note?: string; tone?: "accent" | "plain" }[];
}) {
  return (
    <dl className="wt-facts">
      {facts.map((fact) => (
        <div className="wt-fact" key={fact.label} data-tone={fact.tone ?? "plain"}>
          <dt>{fact.label}</dt>
          <dd className="num">{fact.value}</dd>
          {fact.note ? <p className="wt-fact-note">{fact.note}</p> : null}
        </div>
      ))}
    </dl>
  );
}

export function WtTopicList({ topics, total }: { topics: WtTopic[]; total: number }) {
  if (!topics.length) return null;
  return (
    <ol className="wt-topics">
      {topics.map((topic, i) => {
        const share = topic.share ?? 0;
        return (
          <li className="wt-topic" key={topic.name + i} data-hot={topic.mostAsked || undefined}>
            <div className="wt-topic-row">
              <span className="wt-rank num" aria-hidden="true">
                {i + 1}
              </span>
              <span className="wt-name">
                <b>{topic.name}</b>
              </span>
              <span className="wt-bar" aria-hidden="true">
                <i style={{ width: Math.max(share ? 1.5 : 0, (share / total) * 100) + "%" }} />
              </span>
              <span className="wt-pct num">{share ? share + "%" : "—"}</span>
              <span className="wt-count num">
                {topic.questions != null ? topic.questions : "—"}
                <span className="wt-count-unit">q</span>
              </span>
            </div>
            {topic.mostAsked ? (
              <p className="wt-topic-flag">
                <span className="wt-tag">Most asked</span>
                <span className="wt-topic-flag-note">asked again and again across papers</span>
              </p>
            ) : null}
            {topic.subtopics.length ? (
              <details className="wt-subs">
                <summary>
                  What's asked inside
                  <span className="num">{topic.subtopics.length}</span>
                </summary>
                <ul>
                  {topic.subtopics.map((sub) => (
                    <li key={sub.name}>
                      <span>{sub.name}</span>
                      {sub.questions != null ? <span className="num">{sub.questions}</span> : null}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export function WtRecurringList({ items }: { items: WtRecurring[] }) {
  if (!items.length) return null;
  /* Papers, not questions: a type asked in 27 different papers is the strongest
     signal in the panel, so it owns the full track. */
  const max = Math.max(1, ...items.map((i) => i.papers ?? 0));
  return (
    <ol className="wt-recur">
      {items.map((item, i) => (
        <li key={item.name + i}>
          <span className="wt-recur-main">
            <b>{item.name}</b>
            <small>
              {item.tag ? item.tag + " · " : ""}
              {item.lastAsked ? "last asked " + item.lastAsked : ""}
            </small>
          </span>
          <span className="wt-bar" aria-hidden="true">
            <i style={{ width: ((item.papers ?? 0) / max) * 100 + "%" }} />
          </span>
          <span className="wt-recur-num num">
            {item.papers ?? "—"}
            <span className="wt-count-unit">papers</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function WtMixList({ mix, total }: { mix: WtMix[]; total: number | null }) {
  if (!mix.length) return null;
  return (
    <div className="wt-mix">
      {total ? <p className="wt-mix-note">Of the {total.toLocaleString("en-IN")} past questions in Practice.</p> : null}
      {mix.map((row) => (
        <div className="wt-mix-row" key={row.label}>
          <span>{row.label}</span>
          {/* These are percentages of one pool, so the track IS 100 %. Scaling
              to the biggest row would draw a 68 % format as a full bar. */}
          <span className="wt-bar" aria-hidden="true">
            <i style={{ width: Math.max(1, row.pct ?? 0) + "%" }} />
          </span>
          <span className="wt-pct num">{row.pct ?? 0}%</span>
        </div>
      ))}
    </div>
  );
}

/* Year-by-year marks, drawn as the same vertical bars NextNotebook uses. The
   peak year is called out because that is the one a reader plans around. */
export function WtYearBars({ years }: { years: WtYear[] }) {
  if (!years.length) return null;
  const max = Math.max(0.1, ...years.map((y) => y.marks));
  return (
    <div className="wt-years">
      {years.map((y) => (
        <div className="wt-year" key={y.year} data-peak={y.peak || undefined}>
          <span className="wt-year-val num">{y.marks.toFixed(1)}</span>
          <span className="wt-year-track" aria-hidden="true">
            <i style={{ height: Math.max(3, (y.marks / max) * 100) + "%" }} />
          </span>
          <span className="wt-year-label num">{String(y.year).slice(2)}</span>
        </div>
      ))}
    </div>
  );
}
