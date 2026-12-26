import { useEffect, useMemo, useRef, useState } from "react";
import content from "../content/site-content.json";
import ResearchFigure from "./ResearchFigure";
import { authorRole, fullCitation, searchFragments, downloadText, emptyFilters, filterPublications, paperPagePath, scrollToId, selectedPapers, toBibTeX, topics, type Filters, type Publication } from "./research";

const papers = content.publications as Publication[];
const years = [...new Set(papers.map(paper => paper.year))].sort((a, b) => b - a);
const types = ["All", "Journal article", "Under review", "Conference", "Patent"];
const labels: Record<string, string> = { All: "All outputs", "Journal article": "Journal articles", "Under review": "Under review", Conference: "Conferences", Patent: "Patents" };

export function AuthorNames({ authors }: { authors: string }) {
  return <>{authors.split(/(Ruihong Xie\*?)/g).map((part, index) => part.startsWith("Ruihong Xie") ? <strong className="author-self" key={index}>{part}</strong> : part)}</>;
}

const featured = selectedPapers(papers);

function shortAuthors(authors: string) {
  const names = authors.replaceAll("*", "").split(", ").map(author => {
    const parts = author.split(" ");
    const family = parts.pop();
    return [...parts.map(part => part[0] + "."), family].join(" ");
  });
  return new Intl.ListFormat("en", { style: "short" }).format(names);
}

type StudyView = "overview" | "citation" | "figure";

export function SelectedPublications() {
  const [active, setActive] = useState(0);
  const [phone, setPhone] = useState(false);
  const [view, setView] = useState<StudyView>("overview");
  const section = useRef<HTMLElement>(null);
  const choices = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 620px)");
    const sync = () => { setPhone(media.matches); setView("overview"); };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  const select = (i: number) => { setActive(i); setView("overview"); };
  const show = (next: StudyView) => {
    setView(next);
    if (!phone) return;
    // The phone reader replaces content above the control that was pressed.
    window.requestAnimationFrame(() => {
      const current = section.current?.querySelector<HTMLElement>('[role="tabpanel"]:not([hidden])');
      current?.focus({ preventScroll: true });
      section.current?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  };
  return (
    <section id="selected" className="section selected-section" aria-label="Selected publications" ref={section}
      onKeyDown={event => {
        if (phone && event.key === "Escape" && view !== "overview") show("overview");
      }}>
      <div className="selected-panel">
        <div className="selection-head">
          <h2>Selected research</h2>
          <span className="selection-index">0{active + 1} / 0{featured.length}</span>
          <a className="section-jump" href="#publications">All publications <span aria-hidden="true">↘</span></a>
        </div>
        <div className="study-tabs" role="tablist" aria-label="Choose a study">
          {featured.map((paper,i) => <button key={paper.id} id={`study-tab-${paper.id}`} role="tab"
            ref={el => { choices.current[i] = el; }} aria-selected={active === i} tabIndex={active === i ? 0 : -1}
            aria-controls={`study-${paper.id}`} onClick={() => select(i)}
            onKeyDown={event => {
              const next = ({ArrowLeft:(i+featured.length-1)%featured.length,ArrowRight:(i+1)%featured.length,Home:0,End:featured.length-1} as Record<string, number>)[event.key];
              if (next !== undefined) { event.preventDefault();select(next);choices.current[next]?.focus(); }
            }}><span aria-hidden="true">0{i+1}</span>{paper.story?.summary?.name ?? paper.story?.headline}</button>)}
        </div>
        {featured.map((paper,i) => {
          const study = paper.story?.summary;
          const mobile = phone ? study?.mobile : undefined;
          const citation = i === active && view === "citation";
          const expanded = i === active && view === "figure";
          const online = [mobile?.onlineMonth, paper.onlineYear].filter(Boolean).join(" ");
          const reference = <div className="study-citation" id={`cite-${paper.id}`} hidden={!citation}>
            {phone ? <>
              <h3><a href={paperPagePath(paper.id)}>{paper.title}</a></h3>
              <p>{shortAuthors(paper.authors)}</p>
              <p><em>{paper.journal}</em> {paper.volume} ({paper.year}), {paper.articleNumber}</p>
            </> : <p>{fullCitation(paper).split(" https://doi.org/")[0]}</p>}
            <a href={`https://doi.org/${paper.doi}`} rel="noreferrer" target="_blank">DOI {paper.doi} ↗</a>
            <button onClick={() => downloadText(toBibTeX(paper), `Xie-${paper.year}-${paper.id}.bib`, "application/x-bibtex;charset=utf-8")}>BibTeX ↓</button>
          </div>;
          return <article className="selected-paper" key={paper.id} role="tabpanel" tabIndex={0}
            id={`study-${paper.id}`} aria-labelledby={`study-tab-${paper.id}`} hidden={active !== i}>
            <div className="selected-text" hidden={phone && (citation || expanded)}>
              <h3><a href={paperPagePath(paper.id)}>{mobile?.question ?? study?.question ?? paper.story?.question}</a></h3>
              <div className="study-author">Ruihong Xie <span>·</span> {authorRole(paper)}</div>
              <p className="selected-contribution">{mobile?.finding ?? study?.finding ?? paper.abstract}</p>
              {study && !mobile && <p className="finding-data"><strong>{study.stat}</strong> {study.note}</p>}
            </div>
            {phone && reference}
            <ResearchFigure paper={paper} compact inline={phone ? {
              expanded, toggle: () => show(expanded ? "overview" : "figure"),
            } : undefined} />
            <div className="study-links">
              <div className="study-source"><em>{paper.journal === "Journal of Wind Engineering and Industrial Aerodynamics" ? "JWEIA" : paper.journal}</em>
                <span>{paper.onlineYear ? `Online ${online} · ${paper.year} issue` : `${paper.year} · Vol. ${paper.volume}`}</span>
              </div>
              <button className="citation-toggle" aria-expanded={citation} aria-controls={`cite-${paper.id}`} onClick={() => show(citation ? "overview" : "citation")}>{citation ? (phone ? "Overview" : "Hide citation") : "Full citation"}</button>
              <a className="overview-link" href={paperPagePath(paper.id)}>Research overview <span aria-hidden="true">↗</span></a>
            </div>
            {!phone && reference}
          </article>;
        })}
      </div>
    </section>
  );
}

function Highlight({text, query}: {text:string; query:string}) {
  if (!query.trim()) return <>{text}</>;
  return <>{searchFragments(text, query).map((part,index) => part.hit ? <mark key={index}>{part.text}</mark> : part.text)}</>;
}

const filterKeys = ["type","year","topic","query"] as const;
const initialLimit = 4;
function readFilters(): Filters {
  const {searchParams:p} = new URL(window.location.href);
  const type = p.get("type") || "", topic = p.get("topic"), year = p.get("year") || "";
  return { type: types.includes(type) ? type : "All", year: years.some(n => String(n) === year) ? year : "All",
    topic: topics.find(t => t.id === topic)?.id || "All", query: (p.get("q") ?? "").slice(0,180) };
}

function writeFilters(filters: Filters, push = false) {
  const url = new URL(window.location.href);
  for (const key of filterKeys) {
    const param = key === "query" ? "q" : key;
    if (filters[key] === emptyFilters[key]) url.searchParams.delete(param);
    else url.searchParams.set(param, filters[key]);
  }
  url.hash = "publications";
  if (push) window.history?.pushState(null, "", url.href);
  else window.history?.replaceState(null, "", url.href);
}

export default function PublicationLibrary({ request }: { request: { topic: string; key: number } }) {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const [manual, setManual] = useState<{ label: string; value: string } | null>(null);
  const [limit, setLimit] = useState(initialLimit);
  const feedbackTimer = useRef<number | undefined>(undefined);
  const copyTrigger = useRef<HTMLElement | null>(null);
  const visible = useMemo(() => filterPublications(papers, filters), [filters]);
  const active = Object.keys(emptyFilters).some(key => filters[key as keyof Filters] !== emptyFilters[key as keyof Filters]);

  useEffect(() => {
    if (!request.key) return;
    const next = { ...emptyFilters, topic: request.topic };
    writeFilters(next, true);
    setFilters(next);
    setManual(null);
    const frame = window.requestAnimationFrame(() => {
      document.querySelector<HTMLElement>("#publications h2")?.focus({preventScroll:true});
      scrollToId("publications");
    });
    setExpanded(null);
    setLimit(initialLimit);
    return () => window.cancelAnimationFrame(frame);
  }, [request]);

  useEffect(() => {
    if (!manual) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") { setManual(null); setFeedback(""); copyTrigger.current?.focus(); } };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [manual]);

  useEffect(() => {
    let frame = 0;
    const openSharedPaper = () => {
      const match = window.location.hash.match(/^#paper-(\d+)$/);
      if (!match || !papers.some(paper => paper.id === Number(match[1]))) return;
      const id = Number(match[1]);
      setFilters(emptyFilters);
      setExpanded(id);
      setLimit(papers.length);
      frame = window.requestAnimationFrame(() => scrollToId(`paper-${id}`));
    };
    const restore = () => {
      if (/^#paper-\d+$/.test(window.location.hash)) { openSharedPaper(); return; }
      setFilters(readFilters());
      setManual(null);
      setLimit(initialLimit);
      setExpanded(null);
    };
    restore();
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", openSharedPaper);
    // Clicking the same deep link should reopen a paper after filters change.
    const sameLink = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.('a[href^="#paper-"]');
      if (link?.getAttribute("href") === window.location.hash) openSharedPaper();
    };
    document.addEventListener("click", sameLink);
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener("popstate", restore); window.removeEventListener("hashchange", openSharedPaper); document.removeEventListener("click", sameLink); window.clearTimeout(feedbackTimer.current); };
  }, []);

  const applyFilters = (next: Filters) => {
    writeFilters(next);
    setFilters(next); setManual(null); setFeedback(""); setExpanded(null); setLimit(initialLimit);
  };
  const change = (key: keyof Filters, value: string) => applyFilters({ ...filters, [key]: value });
  const copy = async (value: string, label: string) => {
    copyTrigger.current = document.activeElement as HTMLElement | null;
    window.clearTimeout(feedbackTimer.current);
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(value);
      setManual(null);
      setFeedback(`${label} copied.`);
      feedbackTimer.current = window.setTimeout(() => setFeedback(""), 3500);
    } catch {
      setFeedback("Clipboard unavailable. Select and copy the text below.");
      setManual({ label, value });
    }
  };

  return (
    <section id="publications" className="section publications-section">
      <div className="section-heading split-heading">
        <div><p className="eyebrow">RESEARCH LIBRARY</p><h2 tabIndex={-1}>Publications & patents</h2></div>
        <p>Search the collection by topic, author, method or DOI. An asterisk (*) identifies the corresponding author.</p>
      </div>
      <div className="library-controls">
        <div className="filters" role="group" aria-label="Filter by publication type">
          {types.map(type => <button key={type} className={filters.type === type ? "active" : ""} onClick={() => change("type", type)} aria-pressed={filters.type === type}>{labels[type]}</button>)}
        </div>
        <div className="library-search-row">
          <label className="search-box"><span aria-hidden="true">⌕</span><input value={filters.query} onChange={event => change("query", event.target.value)} maxLength={180} placeholder="Search by keyword, acronym or DOI" aria-label="Search research outputs" type="search" /></label>
          <label className="select-field"><span>Research topic</span><select value={filters.topic} onChange={event => change("topic", event.target.value)}><option value="All">All topics</option>{topics.map(topic => <option value={topic.id} key={topic.id}>{topic.label}</option>)}</select></label>
          <label className="select-field year-field"><span>Year</span><select value={filters.year} onChange={event => change("year", event.target.value)}><option value="All">All years</option>{years.map(year => <option key={year}>{year}</option>)}</select></label>
        </div>
        <div className="library-results"><p role="status">{visible.length} {visible.length === 1 ? "result" : "results"}{filters.type === "All" && !active ? " · Journal articles first" : ""}</p><button className="clear-filters" disabled={!active} onClick={() => applyFilters(emptyFilters)}>Clear filters</button></div>
      </div>
      <p className={`copy-feedback ${feedback ? "visible" : ""}`} role="status">{feedback}</p>
      {manual && <aside className="manual-copy" aria-label="Manual copy"><label htmlFor="manual-citation">{manual.label} · Select and copy below</label><textarea id="manual-citation" autoFocus readOnly value={manual.value} onFocus={event => event.target.select()} /><button onClick={() => { setManual(null); setFeedback(""); copyTrigger.current?.focus(); }}>Close</button></aside>}
      <div className="publication-list">
        {visible.map((paper, index) => {
          const open = expanded === paper.id;
          return <article id={`paper-${paper.id}`} className={`publication ${open ? "open" : ""}`} key={paper.id} hidden={index >= limit}>
            <h3 className="publication-heading"><button className="publication-summary" onClick={() => setExpanded(open ? null : paper.id)} aria-expanded={open} aria-controls={`paper-detail-${paper.id}`}>
              <span className="publication-year">{paper.year}</span>
              <span className="publication-main"><span className="publication-meta"><span className={paper.type === "Under review" ? "review-badge" : ""}>{paper.type}</span>{paper.featured && <span className="featured">SELECTED</span>}</span><span className="publication-title"><Highlight text={paper.title} query={filters.query} /></span><span className="publication-authors"><AuthorNames authors={paper.authors} /></span><span className="venue">{paper.venue}{paper.onlineYear && paper.onlineYear !== paper.year ? ` · Online ${paper.onlineYear}` : ""}</span>
                {filters.query.trim() && paper.doi && searchFragments(paper.doi,filters.query).some(t=>t.hit) && <span className="search-excerpt">DOI · <Highlight text={paper.doi} query={filters.query} /></span>}
                {filters.query.trim() && !searchFragments(paper.title,filters.query).some(t=>t.hit) && searchFragments(paper.abstract,filters.query).some(t=>t.hit) && !open && <span className="search-excerpt"><Highlight text={paper.abstract} query={filters.query}/></span>}</span>
              <span className="expand-icon" aria-hidden="true">{open ? "−" : "+"}</span>
            </button></h3>
            <div id={`paper-detail-${paper.id}`} className="publication-detail" hidden={!open}>
              <p className="detail-label">RESEARCH SUMMARY</p><p><Highlight text={paper.abstract} query={filters.query}/></p>
              <div className="tags">{paper.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
              <div className="paper-actions">
                {paper.doi && <a href={`https://doi.org/${paper.doi}`} target="_blank" rel="noreferrer">View publication</a>}
                {paper.publisherUrl && <a href={paper.publisherUrl} target="_blank" rel="noreferrer">Publisher page</a>}
                {paper.type === "Journal article" && <a href={paperPagePath(paper.id)}>Research overview</a>}
                <button onClick={() => void copy(fullCitation(paper), "Citation")}>Copy citation</button>
                <button onClick={() => downloadText(toBibTeX(paper), `Xie-${paper.year}-${paper.id}.bib`, "application/x-bibtex;charset=utf-8")}>Download BibTeX ↓</button>
                <button onClick={() => { const url = new URL(paper.type === "Journal article" ? paperPagePath(paper.id) : `./#paper-${paper.id}`, window.location.href); void copy(url.href, "Paper link"); }}>Copy link</button>
              </div>
            </div>
          </article>;
        })}
        {visible.length === 0 && <div className="empty-state"><h3>No matching research outputs.</h3><p>Try a broader keyword or clear the topic, year, and publication-type filters.</p><button onClick={() => applyFilters(emptyFilters)}>Clear all filters</button>
          <div className="suggested-terms">Explore a topic {topics.map(topic => <button key={topic.id} onClick={()=>applyFilters({...emptyFilters,topic:topic.id})}>{topic.label}</button>)}</div></div>}
      </div>
      {visible.length > initialLimit && <div className="library-pagination"><span>Showing {Math.min(limit, visible.length)} of {visible.length} results</span>{limit < visible.length ? <button onClick={() => setLimit(visible.length)}>Show all results <span aria-hidden="true">↓</span></button> : <button onClick={() => { setLimit(initialLimit); scrollToId("publications"); }}>Show fewer <span aria-hidden="true">↑</span></button>}</div>}
    </section>
  );
}
