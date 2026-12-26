import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { buildNetwork, profiles, searchNetwork, sharedTopics, type Collaborator, type CollaborationFilter } from "./collaborators";
import { emptyFilters, filterPublications, paperPagePath, topics, type Publication } from "./research";

const categories: [CollaborationFilter, string][] = [
  ["Published", "Published work"], ["Journal article", "Journal articles"], ["Conference", "Conferences"],
  ["Patent", "Patents"], ["Under review", "Under review"],
];

const narrowScreen = () => window.matchMedia("(max-width: 760px)");
function watchWidth(listener: () => void) {
  const media = narrowScreen();
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

const range = (works: Publication[]) => {
  const first = works[works.length - 1].year;
  const last = works[0].year;
  return first === last ? String(last) : `${first}–${last}`;
};
const workLabel = (count: number) => `${count} shared ${count === 1 ? "work" : "works"}`;
const rowId = (name: string) => "collaborator-" + encodeURIComponent(name);

// Position frequent collaborators near the centre. Outer nodes are grouped
// by the inner collaborator with whom they share the most records.
function arrange(people: Collaborator[]) {
  const inner = people.slice(0, people.length <= 10 ? people.length : 7);
  const outer = people.slice(inner.length);
  function anchor(person: Collaborator) {
    return inner.reduce((best, other, index) =>
      (person.peers.get(other.name) ?? 0) > (person.peers.get(inner[best].name) ?? 0) ? index : best, 0);
  }
  outer.sort((a,b) => anchor(a) - anchor(b));
  return [...inner, ...outer].map((person, index) => {
    const close = index < inner.length;
    const angle = (close ? index / inner.length : (index - inner.length + .5) / outer.length) * Math.PI * 2 - Math.PI / 2;
    const radius = !outer.length ? .74 : close ? .54 : 1;
    return {
      ...person, x: 350 + Math.round(303 * radius * Math.cos(angle)),
      y: 263 + Math.round(220 * radius * Math.sin(angle)),
      r: Math.round(5 + 4.6 * Math.sqrt(person.works.length)), close,
    };
  });
}

type View = "network" | "list";

export default function CollaborationMap({ papers, owner }: { papers: Publication[]; owner: string }) {
  const [filter, setFilter] = useState<CollaborationFilter>("Published");
  const [year, setYear] = useState("All");
  const [topic, setTopic] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("");
  const [hover, setHover] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [preferred, setPreferred] = useState<View>();
  const compact = useSyncExternalStore(watchWidth, () => narrowScreen().matches, () => false);
  const view = preferred ?? (compact ? "list" : "network");
  const chart = view === "network";
  const searchField = useRef<HTMLInputElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLParagraphElement>(null);
  const graph = useRef<HTMLDivElement>(null);
  const fromChart = useRef(false);

  const years = useMemo(() => [...new Set(papers.map(paper => paper.year))].sort((a,b) => b-a), [papers]);
  const topicIndex = useMemo(() => topics.map(({ id, label }) => ({
    label, ids: new Set(filterPublications(papers, { ...emptyFilters, topic: id }).map(p => p.id)),
  })), [papers]);
  const scoped = useMemo(() => filterPublications(papers, { ...emptyFilters, year, topic }), [papers, year, topic]);
  const { people } = useMemo(() => buildNetwork(scoped, owner, filter), [scoped, owner, filter]);
  const { matches, workCount } = useMemo(() => searchNetwork(people, search), [people, search]);
  const nodes = useMemo(() => arrange(matches), [matches]);
  const active = matches.find(person => person.name === selected);
  const spotlight = nodes.find(node => node.name === (hover || selected));
  const filtered = filter !== "Published" || !!search || year !== "All" || topic !== "All";
  const hasReviewResults = !matches.length && !!search.trim() && filter === "Published"
    && searchNetwork(buildNetwork(scoped, owner, "Under review").people, search).matches.length > 0;
  const details = active && profiles.get(active.name);
  const common = active ? sharedTopics(active.works, topicIndex) : [];
  const previewSize = compact ? 5 : 8;
  const rows = chart || expanded ? matches : matches.slice(0, previewSize);
  const initials = owner.split(" ").map(part => part.charAt(0)).join("");

  function clearSelection() {
    setHover("");
    setSelected("");
    setCursor(0);
    setExpanded(false);
    if (panel.current) panel.current.scrollTop = 0;
  }
  function reset() {
    clearSelection();
    setFilter("Published");
    setYear("All");
    setTopic("All");
    setSearch("");
    searchField.current?.focus();
  }
  function choose(name: string, onGraph = false) {
    fromChart.current = onGraph;
    setSelected(name);
    setHover("");
    if (panel.current) panel.current.scrollTop = 0;
    requestAnimationFrame(() => backButton.current?.focus());
  }
  function back() {
    if (!chart && !rows.some(person => person.name === selected)) setExpanded(true);
    setSelected("");
    setHover("");
    requestAnimationFrame(() => {
      const node = fromChart.current && graph.current?.querySelector<HTMLButtonElement>('.network-node[tabindex="0"]');
      const row = document.getElementById(rowId(selected));
      (node || row || searchField.current)?.focus();
    });
  }

  return <section id="collaborators" className="section network" aria-labelledby="network-title" onKeyDown={event => {
    if (event.key !== "Escape") return;
    if (active) back();
    else if (search) { clearSelection(); setSearch(""); searchField.current?.focus(); }
  }}>
    <div className="section-heading split-heading">
      <div><p className="eyebrow">RESEARCH NETWORK</p><h2 id="network-title">Collaborators</h2></div>
      <p>Find collaborators by topic or year. Select a name to explore shared work.</p>
    </div>
    <div className="network-filters">
      <label className="network-search"><span>Find a collaborator</span>
        <input ref={searchField} type="search" placeholder="Name or institution" aria-describedby="network-sources"
          value={search} onChange={event => { clearSelection(); setSearch(event.target.value); }}
          onKeyDown={event => { if (event.key === "Enter" && !event.nativeEvent.isComposing && matches.length === 1) choose(matches[0].name); }} />
      </label>
      <label><span>Output type</span>
        <select value={filter} onChange={event => { clearSelection(); setFilter(event.target.value as CollaborationFilter); }}>
          {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label><span>Shared topic</span>
        <select value={topic} onChange={event => { clearSelection(); setTopic(event.target.value); }}>
          <option value="All">All topics</option>
          {topics.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
      <label><span>Year</span>
        <select aria-label="Year of shared work" value={year} onChange={event => { clearSelection(); setYear(event.target.value); }}>
          <option value="All">All years</option>
          {years.map(y => <option key={y}>{y}</option>)}
        </select>
      </label>
    </div>
    <div className="network-tools">
      <div className="network-stats" role="status">{matches.length} {matches.length === 1 ? "collaborator" : "collaborators"} · {workLabel(workCount)}</div>
      {filtered && <button type="button" className="network-reset" onClick={reset}>Reset filters</button>}
      <div className="network-toggle" role="group" aria-label="Collaboration view">
        {(["network", "list"] as const).map(mode => <button key={mode} type="button" aria-pressed={view === mode}
          onClick={() => { setPreferred(mode); setHover(""); }}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
            {mode === "network" ? <><path d="M8 5 4 12h10L10 5"/><circle cx="9" cy="4" r="2"/><circle cx="4" cy="13" r="2"/><circle cx="14" cy="13" r="2"/></> :
              <path d="M2 4h2m2 0h10M2 9h2m2 0h10M2 14h2m2 0h10"/>}
          </svg>{mode === "network" ? "Network" : "List"}
        </button>)}
      </div>
    </div>
    {!matches.length ? <div className="network-empty">
      <h3>No matching collaborators</h3>
      {hasReviewResults ? <button type="button" onClick={() => { clearSelection(); setFilter("Under review"); searchField.current?.focus(); }}>Show matches in manuscripts under review</button> :
        <p>Try a different spelling, year or research topic.</p>}
    </div> : <div className={chart ? "network-grid" : "network-directory"}>
      {chart && <div className="network-chart">
        <div ref={graph} className="network-canvas" aria-label={`Collaboration map for ${owner}`} role="group" aria-describedby="network-keys">
          <svg viewBox="0 0 700 526" aria-hidden="true">
            {(nodes.length > 10 ? [.54, 1] : [.74]).map(k => <ellipse key={k} cx="350" cy="263" rx={303*k} ry={220*k} fill="none" stroke="var(--line)" strokeDasharray="3 6"/>)}
            {nodes.map(node => {
              const shared = spotlight?.peers.get(node.name);
              const main = node === spotlight;
              return <g key={node.name}>
                <line x1="350" y1="263" x2={node.x} y2={node.y} stroke={main ? "var(--copper)" : "var(--blue)"}
                  strokeWidth={main ? 3 : 1 + node.works.length * .16} opacity={main ? 1 : spotlight ? .1 : .32}/>
                {shared && spotlight && <path d={`M${spotlight.x} ${spotlight.y} Q350 263 ${node.x} ${node.y}`}
                  fill="none" stroke="var(--blue)" strokeWidth={1 + Math.sqrt(shared)} opacity=".62"/>}
              </g>;
            })}
          </svg>
          {active ? <button type="button" className="network-owner" aria-label="Back to collaborator results" onClick={back}>{initials}</button> :
            <span className="network-owner" aria-hidden="true">{initials}</span>}
          {nodes.map((node, index) => {
            const involved = !spotlight || node === spotlight || spotlight.peers.has(node.name);
            const showLabel = node === spotlight || (node.close && involved);
            return <button key={node.name} type="button" aria-pressed={node.name === selected} tabIndex={cursor === index ? 0 : -1}
              aria-label={`${node.name}, ${workLabel(node.works.length)}`}
              className={`network-node${node === spotlight ? " current" : ""}${involved ? "" : " dim"}`}
              style={{ left: node.x / 7 + "%", top: node.y / 5.26 + "%", width: (node.r * 2) / 7 + "%" }}
              onMouseEnter={() => setHover(node.name)} onMouseLeave={() => setHover("")}
              onFocus={() => { setCursor(index); setHover(node.name); }} onBlur={() => setHover("")}
              onKeyDown={event => {
                const next: Record<string, number> = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: nodes.length - 1 };
                if (!Object.hasOwn(next, event.key)) return;
                event.preventDefault();
                graph.current?.querySelectorAll<HTMLButtonElement>(".network-node")[(next[event.key] + nodes.length) % nodes.length].focus();
              }}
              onClick={() => { setCursor(index); if (node.name === selected) back(); else choose(node.name, true); }}>
              {showLabel && <span className={`${node.y > 432 || (node.close && node.y < 215) ? "above" : ""} ${node.x < 120 ? "left" : node.x > 580 ? "right" : ""}`}>{node.name}</span>}
            </button>;
          })}
        </div>
        <p id="network-keys">Use the arrow keys to move between names and Enter to open shared works.</p>
        <p className="network-key">{spotlight ? <><strong>{spotlight.name}</strong> · {workLabel(spotlight.works.length)} · {range(spotlight.works)}</> :
          <>Larger circles mean more shared works. Curves link people on the same work.</>}</p>
      </div>}
      <div className="network-side">
        {(active ? active.works.length : rows.length) > 8 &&
          <button className="network-skip" type="button" onClick={() => note.current?.focus()}>Skip results</button>}
        {active ? <div className="network-side-head">
          <button type="button" className="network-back" ref={backButton} onClick={back}>← Back to results</button>
          <h3 aria-live="polite">{active.name}</h3>
          {details && <a className="network-source" href={details.url} target="_blank" rel="noreferrer">{details.institution} ↗</a>}
          <p>{workLabel(active.works.length)} · {range(active.works)}</p>
          {common.length > 0 && <p className="network-topics"><strong>Shared topics</strong> {common.map(t => t.label).join(" · ")}</p>}
        </div> : <div className="network-columns" aria-hidden="true">
          <span>Collaborator</span><span className="network-area">Shared topics</span><span className="network-years">Years</span><span>Works</span>
        </div>}
        <div ref={panel} className="network-list" role="region" aria-label={active ? "Shared works" : "Collaborator list"}>
          {active ? active.works.map(paper => <a key={paper.id} href={paper.type === "Journal article" ? paperPagePath(paper.id) : `#paper-${paper.id}`}>
            <span>{paper.year} · {paper.type} <span aria-hidden="true">→</span></span>{paper.title}</a>) :
            rows.map(person => {
              const areas = sharedTopics(person.works, topicIndex).map(item => item.label);
              return <button type="button" key={person.name} id={rowId(person.name)} onClick={() => choose(person.name)}
                onMouseEnter={() => setHover(person.name)} onMouseLeave={() => setHover("")}
                onFocus={() => setHover(person.name)} onBlur={() => setHover("")}
                aria-label={`${person.name}, ${workLabel(person.works.length)}, ${range(person.works)}, ${areas.join(", ")}`}
                className={hover === person.name ? "current" : ""}>
                <span className="network-name">{person.name}</span>
                <span className="network-area">{areas.join(" · ") || "—"}</span>
                <span className="network-years">{range(person.works)}</span>
                <span className="network-count">{person.works.length}</span>
              </button>;
            })}
        </div>
        {!chart && !active && matches.length > previewSize && <button className="network-more" type="button" onClick={() => {
          setExpanded(!expanded);
          requestAnimationFrame(() => document.getElementById(rowId(matches[expanded ? 0 : previewSize].name))?.focus());
        }}>{expanded ? "Show fewer" : `Show all ${matches.length} collaborators`}</button>}
      </div>
    </div>}
    <p id="network-sources" ref={note} tabIndex={-1} className="network-note">Names come from author and inventor lists. Institution search covers only linked university profiles. Manuscripts under review are listed separately.</p>
  </section>;
}
