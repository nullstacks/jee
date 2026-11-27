import { useMemo, useState } from "react";
import { QUOTAS, QUOTA_LONG, SEATS, TYPES, buildInstituteSeries, type Row, type Series } from "../core";
import {
  BY_SLUG,
  INSTITUTE_COUNT,
  lastRoundOf,
  roundsByInstitute,
  roundsOf,
} from "../lib/dataset";
import { fm, plural } from "../lib/format";
import { navigate, useElementWidth } from "../lib/hooks";
import { CutoffChart, seriesStyle } from "../components/CutoffChart";
import {
  AlertIcon,
  ArrowRightIcon,
  BuildingIcon,
  ChevronLeftIcon,
  SearchIcon,
  TrendIcon,
} from "../components/icons";
import {
  Button,
  Card,
  CardHead,
  EmptyState,
  Field,
  JumpButton,
  SearchInput,
  Select,
  TableScroll,
} from "../components/ui";
import { StarButton } from "../components/StarButton";
import type { ViewProps } from "../App";

const MAX_LINES = 8;

export function InstituteView({ arg, favourites }: ViewProps) {
  const inst = BY_SLUG.get(arg);
  const [seat, setSeat] = useState("OPEN");
  const [gender, setGender] = useState(0);
  const [quota, setQuota] = useState("");
  const [comparisonRound, setComparisonRound] = useState<number | null>(null);
  const [metric, setMetric] = useState<"cl" | "op">("cl");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Set<string> | null>(null);
  const [chartRef, chartWidth] = useElementWidth<HTMLDivElement>(760);

  const history = useMemo(() => inst ? roundsByInstitute(inst.name) : new Map<number, Row[]>(), [inst]);
  const years = useMemo(() => [...history.keys()].sort((a, b) => a - b), [history]);
  const compareRounds = useMemo(
    () => [...new Set(years.flatMap(roundsOf))].sort((a, b) => a - b),
    [years],
  );
  const pool = useMemo(() => [...history.values()].flat().filter((row) => row.seat === seat && row.g === gender), [history, seat, gender]);
  const offeredQuotas = new Set(pool.map((row) => row.q));
  const selectedQuota = offeredQuotas.has(quota) ? quota : "";
  const scoped = useMemo(() => selectedQuota ? pool.filter((row) => row.q === selectedQuota) : pool, [pool, selectedQuota]);
  const normalizedQuery = query.trim().toLowerCase();
  const branches = useMemo(
    () => [...new Set(scoped.map((row) => row.prog))].filter((branch) => branch.toLowerCase().includes(normalizedQuery)).sort(),
    [scoped, normalizedQuery],
  );

  const comparison = useMemo(() => {
    const byBranch = new Map<string, Map<number, Row>>();
    for (const row of scoped) {
      if (row.round !== (comparisonRound ?? lastRoundOf(row.year))) continue;
      if (!row.prog.toLowerCase().includes(normalizedQuery)) continue;
      let byYear = byBranch.get(row.prog);
      if (!byYear) {
        byYear = new Map();
        byBranch.set(row.prog, byYear);
      }
      const existing = byYear.get(row.year);
      if (!existing || row.cl < existing.cl) byYear.set(row.year, row);
    }
    return byBranch;
  }, [scoped, comparisonRound, normalizedQuery]);
  const built = useMemo(() => buildInstituteSeries(
    [...comparison.values()].flatMap((byYear) => [...byYear.values()]), { metric, years },
  ), [comparison, metric, years]);
  const visible = useMemo(
    () => built.series.filter((series) => series.points.some((rank) => rank != null)),
    [built.series],
  );

  /* Eight lines is the most anyone can read at once, so the chart opens with
     the eight toughest branches and the legend toggles the rest in. */
  const plotted = useMemo(() => {
    if (!active) return visible.slice(0, MAX_LINES);
    return visible.filter((s) => active.has(s.label));
  }, [active, visible]);

  const allLabels = useMemo(() => visible.map((s) => s.label), [visible]);

  const toggleBranch = (label: string) => {
    setActive((prev) => {
      const base = prev ?? new Set(visible.slice(0, MAX_LINES).map((s) => s.label));
      const next = new Set(base);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  };

  if (!inst) {
    return (
      <div className="shell view">
        <div className="backline">
          <a
            href="#institutes"
            onClick={(e) => {
              e.preventDefault();
              navigate("#institutes");
            }}
          >
            <ChevronLeftIcon size={14} /> All institutes
          </a>
        </div>
        <EmptyState
          icon={<SearchIcon size={20} />}
          title="Institute not found"
          action={
            <Button variant="primary" onClick={() => navigate("#institutes")}>
              Browse {INSTITUTE_COUNT} institutes
            </Button>
          }
        >
          Nothing matches <code>{arg}</code>. It may have been renamed, or the link is from an
          older build.
        </EmptyState>
      </div>
    );
  }

  const pinned = favourites.has(inst.name);

  const quotaLabel = selectedQuota ? (QUOTA_LONG[selectedQuota] ?? selectedQuota) : "All quotas";
  const poolLabel = seat + " · " + (gender ? "Female-only" : "Gender-neutral") + " · " + quotaLabel;
  const comparisonLabel = comparisonRound == null ? "Final round of each year" : "Round " + comparisonRound + " across years";

  return (
    <div className="shell view view-institute">
      <div className="backline">
        <a
          href="#institutes"
        >
          <ChevronLeftIcon size={14} /> All institutes
        </a>
      </div>

      <header className="inst-head">
        <div className="inst-head-text">
          <h1>{inst.name}</h1>
          <p className="page-meta">
            <BuildingIcon size={13} /> {TYPES[inst.type]}
          </p>
          <p className="inst-head-meta">
            {inst.programs.size} {plural(inst.programs.size, "branch", "branches")} · {inst.years.length}{" "}
            {plural(inst.years.length, "year")} of JoSAA cut-offs
          </p>
        </div>
        <div className="inst-head-actions">
          <StarButton
            name={inst.name}
            pinned={pinned}
            onToggle={favourites.toggle}
            size="lg"
            className="star-hero"
          />
        </div>
      </header>

      <Card className="inst-controls-card">
        <div className="detail-controls-head">
          <h2>Compare cut-offs</h2>
          {branches.length > 0 ? (
            <div className="section-jumps" role="group" aria-label="Institute sections">
              <JumpButton target="institute-rounds">Round history</JumpButton>
              <JumpButton target="institute-comparison">Compare years</JumpButton>
              {comparison.size > 0 ? <JumpButton target="institute-table">Rank table</JumpButton> : null}
            </div>
          ) : null}
        </div>
        <div className="inst-controls">
          <Field label="Category" htmlFor="det-seat">
            <Select id="det-seat" value={seat} onChange={(e) => setSeat(e.target.value)}>
              {SEATS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Gender pool" htmlFor="det-gender">
            <Select
              id="det-gender"
              value={gender}
              onChange={(e) => setGender(Number(e.target.value))}
            >
              <option value={0}>Gender-neutral</option>
              <option value={1}>Female-only</option>
            </Select>
          </Field>
          <Field label="Quota" htmlFor="det-quota">
            <Select id="det-quota" value={selectedQuota} onChange={(e) => setQuota(e.target.value)}>
              <option value="">All quotas</option>
              {QUOTAS.filter((code) => offeredQuotas.has(code)).map((code) => (
                <option key={code} value={code}>{QUOTA_LONG[code]} ({code})</option>
              ))}
            </Select>
          </Field>
          <Field label="Filter branches" htmlFor="det-query">
            <SearchInput
              id="det-query"
              label="Filter branches"
              placeholder="e.g. Computer"
              value={query}
              onValueChange={setQuery}
            />
          </Field>
        </div>
      </Card>

      {pool.length === 0 ? (
        <EmptyState
          icon={<AlertIcon size={20} />}
          title={"No " + seat + " seats on record"}
          action={
            <Button
              onClick={() => {
                setSeat("OPEN");
                setGender(0);
                setQuota("");
              }}
            >
              Back to OPEN, gender-neutral
            </Button>
          }
        >
          JoSAA allocated nothing at this institute under that category and gender pool in the
          years this dataset covers.
        </EmptyState>
      ) : branches.length === 0 ? (
        <Card>
          <EmptyState
            icon={<SearchIcon size={20} />}
            title="No branch matches your search"
            action={<Button onClick={() => setQuery("")}>Clear branch search</Button>}
          >
            Try another branch name or quota for this seat pool.
          </EmptyState>
        </Card>
      ) : (
        <>
          <RoundHistory rows={scoped} years={years} branches={branches} poolLabel={poolLabel} />

          <Card className="chart-card" id="institute-comparison" tabIndex={-1}>
            <CardHead
              title="Compare cut-offs across years"
              note={poolLabel}
            />
            <div className="institute-history-controls">
              <Field label="Round to compare" htmlFor="det-comparison-round">
                <Select
                  id="det-comparison-round"
                  value={comparisonRound ?? ""}
                  onChange={(e) => setComparisonRound(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">Final round of each year</option>
                  {compareRounds.map((round) => <option key={round} value={round}>Round {round}</option>)}
                </Select>
              </Field>
              <Field label="Plot" htmlFor="det-metric">
                <Select id="det-metric" value={metric} onChange={(e) => setMetric(e.target.value as "cl" | "op")}>
                  <option value="cl">Closing rank</option>
                  <option value="op">Opening rank</option>
                </Select>
              </Field>
            </div>
            <p className="institute-history-note">
              {selectedQuota ? "Gaps mark years with no rank for this selection." : "With all quotas selected, each branch and year uses the seat with the lowest closing rank."}
            </p>
            <div className="chart-host" ref={chartRef}>
              {plotted.length ? (
                <CutoffChart
                  years={built.years}
                  series={plotted}
                  width={Math.max(280, chartWidth)}
                  metric={metric}
                  allLabels={allLabels}
                  ariaLabel={(metric === "cl" ? "Closing" : "Opening") + " ranks at " + inst.name + ", " + comparisonLabel}
                />
              ) : (
                <EmptyState title={visible.length ? "No branch plotted" : "No ranks for this comparison"} icon={<TrendIcon size={20} up />}>
                  {visible.length ? "Turn a branch back on below." : "Choose another round, rank type, or seat pool."}
                </EmptyState>
              )}
            </div>
            {visible.length > 0 ? (
              <div className="legend">
                <span className="legend-label">Branches to plot</span>
                <div className="legend-chips">
                  {visible.map((s) => (
                    <BranchChip
                      key={s.label}
                      series={s}
                      allLabels={allLabels}
                      on={plotted.some((p) => p.label === s.label)}
                      onClick={() => toggleBranch(s.label)}
                    />
                  ))}
                </div>
              </div>
            ) : null}
          </Card>

          {comparison.size > 0 ? (
            <Card flush id="institute-table" tabIndex={-1}>
              <CardHead
                title="Opening and closing ranks by year"
                note={comparisonLabel + " · " + poolLabel}
              />
              <DetailTable years={years} series={built.series} rowsByBranch={comparison} showQuota={!selectedQuota} />
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}

function RoundHistory({
  rows,
  years,
  branches,
  poolLabel,
}: {
  rows: Row[];
  years: number[];
  branches: string[];
  poolLabel: string;
}) {
  const [year, setYear] = useState<number | null>(null);
  const [branch, setBranch] = useState("");
  const [showChanges, setShowChanges] = useState(false);
  const selectedYear = year ?? years[years.length - 1];
  const withRecords = new Set(rows.filter((row) => row.year === selectedYear).map((row) => row.prog));
  const selectedBranch = branches.includes(branch) ? branch : (branches.find((entry) => withRecords.has(entry)) ?? branches[0]);
  const shownYears = selectedYear ? [selectedYear] : [...years].reverse();

  const { rankRows, quotaColumns } = useMemo(() => {
    const byRound = new Map<string, Map<string, { row: Row; change: number | null }[]>>();
    const previousClosing = new Map<string, number>();
    const picked = rows.filter((row) => row.prog === selectedBranch).sort((a, b) => a.round - b.round);
    const quotaCodes = new Set<string>();
    for (const row of picked) {
      quotaCodes.add(row.q);
      const seatKey = row.year + ":" + row.q + ":" + row.deg;
      const previous = previousClosing.get(seatKey);
      const hit = { row, change: previous == null ? null : row.cl - previous };
      previousClosing.set(seatKey, row.cl);
      const key = row.year + ":" + row.round;
      let round = byRound.get(key);
      if (!round) {
        round = new Map();
        byRound.set(key, round);
      }
      const hits = round.get(row.q);
      if (hits) hits.push(hit);
      else round.set(row.q, [hit]);
    }
    return {
      rankRows: byRound,
      quotaColumns: [...quotaCodes].sort((a, b) => QUOTAS.indexOf(a) - QUOTAS.indexOf(b)),
    };
  }, [rows, selectedBranch]);

  return (
    <Card flush className="institute-rounds-card" id="institute-rounds" tabIndex={-1}>
      <CardHead
        title="Round history"
        note={poolLabel}
        trailing={
          <Button size="sm" pressed={showChanges} aria-pressed={showChanges} onClick={() => setShowChanges((show) => !show)}>
            Rank changes
          </Button>
        }
      />
      <div className="institute-history-controls">
        <Field label="Year" htmlFor="det-history-year">
          <Select id="det-history-year" value={selectedYear} onChange={(e) => {
            setBranch(selectedBranch);
            setYear(Number(e.target.value));
          }}>
            <option value={0}>All years</option>
            {[...years].reverse().map((entry) => <option key={entry} value={entry}>{entry}</option>)}
          </Select>
        </Field>
        <Field label="Branch" htmlFor="det-history-branch">
          <Select id="det-history-branch" value={selectedBranch} onChange={(e) => setBranch(e.target.value)}>
            {branches.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
          </Select>
        </Field>
      </div>
      <TableScroll label={"Round history for " + selectedBranch}>
        <table className="round-history-table" data-wide={quotaColumns.length > 2 || undefined}>
          <caption className="sr-only">Opening and closing ranks by round and quota</caption>
          <thead>
            <tr>
              <th scope="col" className="round-history-round">Round</th>
              {quotaColumns.map((quota) => (
                <th key={quota} scope="col">
                  {QUOTA_LONG[quota] ?? quota}
                  <small>Open → Close</small>
                </th>
              ))}
            </tr>
          </thead>
          {shownYears.map((entry) => (
            <tbody key={entry}>
              {!selectedYear ? (
                <tr className="round-history-year"><th colSpan={quotaColumns.length + 1} scope="rowgroup">{entry}</th></tr>
              ) : null}
              {roundsOf(entry).map((round) => (
                <tr key={round}>
                  <th scope="row" className="round-history-round">
                    <span className="num">{round}</span>
                    {round === lastRoundOf(entry) ? <small className="round-history-final">Final</small> : null}
                  </th>
                  {quotaColumns.map((quota) => {
                    const hits = rankRows.get(entry + ":" + round)?.get(quota);
                    return (
                      <td key={quota}>
                        {hits ? hits.map(({ row, change }) => (
                          <div key={row.deg} className="round-history-seat">
                            {hits.length > 1 ? <small>{row.deg}</small> : null}
                            <span className="round-history-pair num">
                              <span className="round-history-open">
                                <span className="sr-only">Opening rank </span>{row.op > 0 ? fm(row.op) : "—"}
                              </span>
                              <ArrowRightIcon size={11} />
                              <strong><span className="sr-only">Closing rank </span>{fm(row.cl)}</strong>
                            </span>
                            {showChanges && change != null ? (
                              <small className="round-history-change num">{change > 0 ? "+" : change < 0 ? "−" : ""}{fm(Math.abs(change))}</small>
                            ) : null}
                          </div>
                        )) : <span className="subtle"><span aria-hidden="true">—</span><span className="sr-only">No recorded cut-off</span></span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </TableScroll>
      {showChanges ? <p className="institute-history-note">Closing-rank change from the previous recorded round for the same seat.</p> : null}
    </Card>
  );
}

function BranchChip({
  series,
  allLabels,
  on,
  onClick,
}: {
  series: Series;
  allLabels: string[];
  on: boolean;
  onClick: () => void;
}) {
  const style = seriesStyle(allLabels.indexOf(series.label));
  const values = series.points.filter((v): v is number => v != null);
  const latest = values.length ? fm(values[values.length - 1]) : "—";

  return (
    <button
      type="button"
      className="legend-chip"
      aria-pressed={on}
      onClick={onClick}
      style={{ ["--chip-hue" as string]: style.color }}
    >
      <i
        data-dash={style.dash ? "true" : undefined}
        style={{ background: on ? style.color : "transparent", borderColor: style.color }}
      />
      <span className="legend-name">{series.label}</span>
      <span className="legend-value num">{latest}</span>
    </button>
  );
}

function DetailTable({
  years,
  series,
  rowsByBranch,
  showQuota,
}: {
  years: number[];
  series: Series[];
  rowsByBranch: Map<string, Map<number, Row>>;
  showQuota: boolean;
}) {
  const trendFor = (s: Series) => {
    const points = s.points.map((v, i) => ({ v, i })).filter((o) => o.v != null);
    if (points.length < 2) return null;
    const last = points[points.length - 1];
    const prev = points[points.length - 2];
    const change = ((last.v! - prev.v!) / prev.v!) * 100;
    return {
      change,
      /* A rank that got numerically smaller is a tougher cut-off, so the
         arrow must be read against the rank, not against the sign. */
      tougher: last.v! < prev.v!,
      from: years[prev.i],
      to: years[last.i],
    };
  };

  if (!series.length) {
    return (
      <EmptyState title="No branches match" icon={<SearchIcon size={20} />}>
        Nothing in this institute's list contains that text.
      </EmptyState>
    );
  }

  return (
    <>
      {/* Scrolls in both axes with a max-height, so it must be a tab stop or
          a keyboard user can never see past the first screen of rows. */}
      <div
        className="detail-table-wrap"
        tabIndex={0}
        role="region"
        aria-label="Cut-off detail by branch and year"
      >
        <table className="detail-table">
          <thead>
            <tr>
              <th className="col-branch">Branch</th>
              {years.map((y) => (
                <th key={y} className="col-year">
                  {y}
                </th>
              ))}
              <th className="col-trend">Trend</th>
            </tr>
          </thead>
          <tbody>
            {series.map((s) => {
              const trend = trendFor(s);
              return (
                <tr key={s.label}>
                  <th scope="row" className="col-branch">
                    {s.label}
                  </th>
                  {years.map((y) => {
                    const hit = rowsByBranch.get(s.label)?.get(y);
                    return (
                      <td key={y} className="col-year num">
                        {hit ? (
                          <>
                            <span className="cell-open">{hit.op ? fm(hit.op) : "—"}</span>
                            <ArrowRightIcon size={11} className="cell-arrow" />
                          <b>{fm(hit.cl)}</b>
                          {showQuota ? <small className="detail-quota">{hit.q}</small> : null}
                          </>
                        ) : (
                          <span className="cell-dash">—</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="col-trend num">
                    {trend ? (
                      <span className="trend" data-dir={trend.tougher ? "up" : "down"}>
                        <TrendIcon size={12} up={trend.tougher} />
                        {Math.abs(trend.change).toFixed(0)}%
                        <em className="trend-years">
                          {trend.from}→{trend.to}
                        </em>
                      </span>
                    ) : (
                      <span className="cell-dash">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Phone layout: each branch becomes a block with its years stacked. */}
      <ul className="detail-cards">
        {series.map((s) => {
          const trend = trendFor(s);
          return (
            <li key={s.label} className="detail-card">
              <div className="detail-card-head">
                <span>{s.label}</span>
                {trend ? (
                  <span className="trend" data-dir={trend.tougher ? "up" : "down"}>
                    <TrendIcon size={12} up={trend.tougher} />
                    {Math.abs(trend.change).toFixed(0)}%
                  </span>
                ) : null}
              </div>
              <dl className="detail-card-years">
                {years.map((y) => {
                  const hit = rowsByBranch.get(s.label)?.get(y);
                  return (
                    <div key={y}>
                      <dt>{y}</dt>
                      <dd className="num">
                        {hit ? (
                          <>
                            <span className="cell-open">{hit.op ? fm(hit.op) : "—"}</span>
                            <ArrowRightIcon size={11} className="cell-arrow" />
                            <b>{fm(hit.cl)}</b>
                            {showQuota ? <small className="detail-quota">{hit.q}</small> : null}
                          </>
                        ) : (
                          <span className="cell-dash">—</span>
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </li>
          );
        })}
      </ul>
    </>
  );
}
