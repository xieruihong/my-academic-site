import { useMemo, useRef, useState } from "react";
import { buildNetwork, type CollaborationFilter } from "./collaborators";
import type { Publication } from "./research";

const categories: [CollaborationFilter, string][] = [
  ["Published", "Published work"], ["Journal article", "Journals"], ["Conference", "Conferences"],
  ["Patent", "Patents"], ["Under review", "Under review"],
];

// Position frequent coauthors on the inner ellipse. Outer nodes are ordered
// by the inner coauthor with whom they share the most records.
function arrange(people: ReturnType<typeof buildNetwork>["people"]) {
  const inner = people.slice(0, people.length <= 10 ? people.length : 7);
  const outer = people.slice(inner.length);
  function anchor(person: typeof people[number]) {
    return inner.reduce((best, other, index) =>
      (person.peers.get(other.name) ?? 0) > (person.peers.get(inner[best].name) ?? 0) ? index : best, 0);
  }
  outer.sort((a,b) => anchor(a) - anchor(b));
  return [...inner, ...outer].map((person, index) => {
    const close = index < inner.length;
    const angle = (close ? index / inner.length : (index - inner.length + .5) / outer.length) * Math.PI * 2 - Math.PI / 2;
    const radius = !outer.length ? .79 : close ? .54 : 1;
    return {
      ...person, x: 350 + Math.round(303 * radius * Math.cos(angle)),
      y: 263 + Math.round(220 * radius * Math.sin(angle)),
      r: Math.round(5 + 4.6 * Math.sqrt(person.works.length)), close,
    };
  });
}

export default function CollaborationMap({ papers, owner }: { papers: Publication[]; owner: string }) {
  const [filter, setFilter] = useState<CollaborationFilter>("Published");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("");
  const [hover, setHover] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const { people, workCount } = useMemo(() => buildNetwork(papers, owner, filter), [papers, owner, filter]);
  const nodes = useMemo(() => arrange(people), [people]);
  const active = nodes.find(person => person.name === selected);
  const spotlight = nodes.find(person => person.name === hover) ?? active;
  const query = search.trim().toLowerCase();
  const matches = (name: string) => name.toLowerCase().includes(query);
  const results = people.filter(person => matches(person.name));
  const choose = (name: string, fromChart = false) => {
    setSelected(name);
    setHover("");
    if (name) setSearch("");
    if (panel.current) panel.current.scrollTop = 0;
    if (fromChart && name && window.matchMedia("(max-width: 760px)").matches) {
      panel.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  };

  return <section id="collaborators" className="section network" onKeyDown={event => {
    if (event.key === "Escape") { choose(""); setSearch(""); }
  }}>
    <div className="section-heading split-heading">
      <div><p className="eyebrow">RESEARCH NETWORK</p><h2>Collaborators</h2></div>
      <p>Explore joint publications, conference contributions and patents. Select a name to see shared work and the other collaborators involved.</p>
    </div>
    <div className="network-filters filters" role="group" aria-label="Filter collaborations">
      {categories.map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value}
        className={filter === value ? "active" : ""} onClick={() => { setFilter(value); choose(""); setSearch(""); }}>{label}</button>)}
    </div>
    <div className="network-grid">
      <div className="network-chart">
        <div className="network-stats"><strong aria-live="polite">{people.length} collaborators · {workCount} shared works</strong>
          {(active || query) && <button type="button" onClick={() => { choose(""); setSearch(""); }}>Reset view</button>}
        </div>
        <div className="network-canvas" aria-label={`Collaboration map for ${owner}`} role="group">
          <svg viewBox="0 0 700 526" aria-hidden="true">
            {[.54, 1].map(k => <ellipse key={k} cx="350" cy="263" rx={303*k} ry={220*k} fill="none" stroke="var(--line)" strokeDasharray="3 6"/>)}
            {nodes.map(node => {
              const shared = spotlight?.peers.get(node.name);
              const main = node === spotlight;
              return <g key={node.name}>
                <line x1="350" y1="263" x2={node.x} y2={node.y} stroke={main ? "var(--copper)" : "var(--blue)"}
                  strokeWidth={main ? 3 : 1 + node.works.length * .16}
                  opacity={main ? 1 : (spotlight || !matches(node.name)) ? .1 : .32}/>
                {shared && spotlight && <path d={`M${spotlight.x} ${spotlight.y} Q350 263 ${node.x} ${node.y}`}
                  fill="none" stroke="var(--blue)" strokeWidth={1 + Math.sqrt(shared)} opacity=".62"/>}
              </g>;
            })}
          </svg>
          <button type="button" className="network-owner" aria-label={`${owner}, reset network`} onClick={() => { choose(""); setSearch(""); }}>RX</button>
          {nodes.map(node => {
            const involved = spotlight ? node === spotlight || spotlight.peers.has(node.name) : matches(node.name);
            const showLabel = node === spotlight || (node.close && involved) || (query && matches(node.name) && results.length === 1);
            return <button key={node.name} type="button" aria-pressed={node === active}
              aria-label={`${node.name}, ${node.works.length} shared ${node.works.length === 1 ? "work" : "works"}`}
              className={`network-node${node === spotlight ? " current" : ""}${involved ? "" : " dim"}`}
              style={{ left: node.x / 7 + "%", top: node.y / 5.26 + "%", width: (node.r * 2) / 7 + "%" }}
              onMouseEnter={() => setHover(node.name)} onMouseLeave={() => setHover("")}
              onFocus={() => setHover(node.name)} onBlur={() => setHover("")}
              onClick={() => choose(node === active ? "" : node.name, true)}>
              {showLabel && <span className={`${node.y > 432 || (node.close && node.y < 215) ? "above" : ""} ${node.x < 120 ? "left" : node.x > 580 ? "right" : ""}`}>{node.name}</span>}
            </button>;
          })}
        </div>
        <p className="network-key" aria-live="polite">{spotlight ? <><strong>{spotlight.name}</strong> · {spotlight.works.length} shared {spotlight.works.length === 1 ? "work" : "works"} · {spotlight.peers.size} other collaborators</> :
          <>Larger circles mean more shared works with {owner}. Lines show collaborations.</>}</p>
      </div>
      <div className="network-side">
        <div className="network-side-head">
          {active ? <><button type="button" className="network-back" onClick={() => choose("")}>All collaborators</button>
            <h3 aria-live="polite">{active.name}</h3><p>{active.works.length} shared {active.works.length === 1 ? "work" : "works"}</p></> :
            <input type="search" placeholder="Find a collaborator" aria-label="Find a collaborator" value={search} onChange={event => { setSearch(event.target.value); if (panel.current) panel.current.scrollTop = 0; }} />}
        </div>
        <div ref={panel} className="network-list" tabIndex={0} aria-label={active ? "Shared works" : "Collaborator list"} role="region">
          {active ? active.works.map(paper => <a key={paper.id} href={`#paper-${paper.id}`}>
            <span>{paper.year} · {paper.type}</span>{paper.title}</a>) :
            results.map(person => <button type="button" key={person.name} onClick={() => choose(person.name)}
              onMouseEnter={() => setHover(person.name)} onMouseLeave={() => setHover("")}
              onFocus={() => setHover(person.name)} onBlur={() => setHover("")}
              className={hover === person.name ? "current" : ""}>
              {person.name}<span>{person.works.length}</span>
            </button>)}
          {!active && !results.length && <p>No matching names. Try another spelling or category.</p>}
        </div>
      </div>
    </div>
    <p className="network-note">Based on the author and inventor names in this library. Published work excludes manuscripts under review.</p>
  </section>;
}
