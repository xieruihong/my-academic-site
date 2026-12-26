"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import siteContentData from "../content/site-content.json";
import Coastline from "./Coastline";
import CollaborationMap from "./CollaborationMap";
import VisitorStats from "./VisitorStats";
import PublicationLibrary, { SelectedPublications } from "./PublicationLibrary";
import { topics, type Publication } from "./research";
import { profilePhoto } from "./profilePhoto";

type Education = {
  period: string;
  institution: string;
  degree: string;
  detail: string;
};

type SiteContent = {
  profile: {
    name: string;
    title: string;
    affiliation: string;
    location: string;
    email: string;
    emailSecondary: string;
    status: string;
    statement: string;
    aboutLead: { before: string; emphasis: string; after: string };
    doctoralResearch: string;
    currentResearch: string;
    researchIntro: string;
    updated: string;
  };
  links: {
    scholar: string;
    orcid: string;
    legacySite: string;
    researchGate: string;
    bilibili: string;
  };
  publications: Publication[];
  updates: Array<{ date: string; year: string; text: string; kind: string; href?: string }>;
  focusAreas: Array<{ index: string; title: string; en: string; text: string }>;
  education: Education[];
  projects: Array<{ period: string; title: string; meta: string }>;
  awards: Array<{ year: string; date?: string; title: string }>;
};

type OrcidWorkSummary = {
  "put-code": number;
  title?: {
    title?: { value?: string };
    "translated-title"?: { content?: string; "language-code"?: string };
  };
  "publication-date"?: {
    year?: { value?: string };
    month?: { value?: string };
    day?: { value?: string };
  };
  "journal-title"?: { value?: string };
  "external-ids"?: {
    "external-id"?: Array<{
      "external-id-type"?: string;
      "external-id-value"?: string;
    }>;
  };
};

type LiveWork = {
  id: string;
  title: string;
  publicationDate: string;
  doi?: string;
  venue: string;
  citedBy?: number;
};

type OpenAlexWork = {
  publication_date?: string;
  cited_by_count?: number;
  primary_location?: { source?: { display_name?: string } };
};

const {
  profile: PROFILE,
  links: LINKS,
  publications,
  updates,
  focusAreas,
  education,
  projects,
  awards,
} = siteContentData as SiteContent;

const fallbackLiveWorks: LiveWork[] = publications
  .filter((paper) => paper.doi)
  .slice(0, 4)
  .map((paper) => ({
    id: String(paper.id),
    title: paper.title,
    publicationDate: String(paper.year),
    doi: paper.doi,
    venue: paper.venue.split(",")[0],
  }));

// Prefer curated English text when an external record contains a Chinese title.
// Keep the original record linked; do not invent translations for new outputs.
function englishFeedText(value: string | undefined, fallback: string) {
  const text = value?.trim();
  return text && !/\p{Script=Han}/u.test(text) ? text : fallback;
}

function readOrcidWorks(data: { group?: Array<{ "work-summary"?: OrcidWorkSummary[] }> }) {
  const summaries = data.group?.flatMap((group) => group["work-summary"] ?? []) ?? [];
  const unique = new Map<string, LiveWork>();

  for (const work of summaries) {
    const title = work.title?.title?.value?.trim();
    const year = work["publication-date"]?.year?.value;
    if (!title || !year) continue;

    const doi = work["external-ids"]?.["external-id"]
      ?.find((item) => item["external-id-type"]?.toLowerCase() === "doi")
      ?.["external-id-value"]
      ?.toLowerCase();
    const month = work["publication-date"]?.month?.value?.padStart(2, "0");
    const day = month ? work["publication-date"]?.day?.value?.padStart(2, "0") : undefined;
    const publicationDate = [year, month, day].filter(Boolean).join("-");
    const key = doi || title.toLowerCase();
    const local = doi ? publications.find((paper) => paper.doi?.toLowerCase() === doi) : undefined;
    const translated = work.title?.["translated-title"];
    const englishTitle = translated?.["language-code"]?.startsWith("en") ? translated.content : undefined;

    if (!unique.has(key)) {
      unique.set(key, {
        id: String(work["put-code"]),
        title: englishFeedText(englishTitle || title, local?.title || `Research output · ORCID record ${work["put-code"]}`),
        publicationDate,
        doi,
        venue: englishFeedText(work["journal-title"]?.value, local?.venue.split(",")[0] || "ORCID WORKS"),
      });
    }
  }

  return [...unique.values()]
    .sort((a, b) => b.publicationDate.localeCompare(a.publicationDate))
    .slice(0, 4);
}

function LiveResearchFeed() {
  const [works, setWorks] = useState<LiveWork[]>(fallbackLiveWorks);
  const [status, setStatus] = useState<"idle" | "syncing" | "live" | "fallback" | "stale">("idle");
  const [syncedAt, setSyncedAt] = useState<string>("—");
  const [citationStatus, setCitationStatus] = useState("Citation data not checked yet.");
  const hasSynced = useRef(false);
  const pending = useRef<AbortController | null>(null);
  const mounted = useRef(false);

  const sync = useCallback(async () => {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    setStatus("syncing");
    try {
      const response = await fetch("https://pub.orcid.org/v3.0/0000-0002-5086-0768/works", {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("ORCID feed unavailable");

      const latest = readOrcidWorks(await response.json());
      if (mounted.current && latest.length) setWorks(latest);
      const enriched = await Promise.all(
        latest.map(async (work) => {
          if (!work.doi) return work;
          try {
            const openAlexResponse = await fetch(
              `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(work.doi)}`,
              { cache: "no-store", signal: controller.signal },
            );
            if (!openAlexResponse.ok) return work;
            const openAlex = (await openAlexResponse.json()) as OpenAlexWork;
            return {
              ...work,
              publicationDate: openAlex.publication_date || work.publicationDate,
              venue: englishFeedText(openAlex.primary_location?.source?.display_name, work.venue),
              citedBy: openAlex.cited_by_count,
            };
          } catch {
            return work;
          }
        }),
      );

      if (!enriched.length) throw new Error("No public works found");
      if (!mounted.current) return;
      setWorks(enriched);
      setStatus("live");
      const withCitations = enriched.filter(work => typeof work.citedBy === "number").length;
      setCitationStatus(withCitations ? `OpenAlex citation counts available for ${withCitations} of ${enriched.length} records.` : "OpenAlex citation counts unavailable for these records.");
      hasSynced.current = true;
      setSyncedAt(
        new Intl.DateTimeFormat("en-GB", {
          month: "short",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date()),
      );
    } catch {
      if (mounted.current) {
        setStatus(hasSynced.current ? "stale" : "fallback");
        if (!hasSynced.current) setCitationStatus("Citation data unavailable in the local fallback.");
      }
    } finally {
      window.clearTimeout(timeout);
      pending.current = null;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const feed = document.querySelector(".live-panel");
    const observer = typeof IntersectionObserver !== "undefined" && feed ? new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) { void sync(); observer?.disconnect(); }
    }, {rootMargin:"650px"}) : null;
    if (observer && feed) observer.observe(feed);
    else void sync();
    const timer = window.setInterval(() => { if (!document.hidden && feed && feed.getBoundingClientRect().top < innerHeight && feed.getBoundingClientRect().bottom > 0) void sync(); }, 10 * 60 * 1000);
    return () => {
      mounted.current = false;
      pending.current?.abort();
      observer?.disconnect();
      window.clearInterval(timer);
    };
  }, [sync]);

  return (
    <div className="live-panel">
      <div className="live-head">
        <div>
          <p className="eyebrow">ORCID · OPENALEX</p>
          <h3>Latest research & citations</h3>
        </div>
        <button className="sync-button" onClick={() => void sync()} disabled={status === "syncing"}>
          <span className={`pulse ${status}`} aria-hidden="true" />
          {status === "syncing" ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      <div className="feed-list" aria-live="polite">
        {works.map((work, index) => (
          <article className="feed-item" key={`${work.id}-${work.doi || work.title}`}>
            <span className="feed-number">0{index + 1}</span>
            <div>
              <a
                href={work.doi ? `https://doi.org/${work.doi}` : LINKS.orcid}
                target="_blank"
                rel="noreferrer"
              >
                {work.title}
              </a>
              <span>
                {work.publicationDate} · {work.venue}
                {typeof work.citedBy === "number" && work.citedBy > 0 ? ` · OpenAlex citations: ${work.citedBy}` : ""}
              </span>
            </div>
            <span className="north-east" aria-hidden="true">↗</span>
          </article>
        ))}
      </div>
      <div className="live-foot">
        <span>Sources: ORCID + OpenAlex · <a href={LINKS.scholar} target="_blank" rel="noreferrer">Google Scholar</a></span>
        <span role="status">{status === "idle" ? "Showing curated records" : status === "fallback" ? "ORCID unavailable · Showing curated records" : status === "stale" ? `ORCID refresh unavailable · Last successful sync: ${syncedAt}` : hasSynced.current ? `ORCID checked: ${syncedAt}` : "Connecting to public research records…"}</span>
      </div>
      <details className="feed-source"><summary>About these records</summary><p className="feed-citation-status" role="status">{citationStatus} Citation counts may differ from Google Scholar.</p>
      <p className="feed-note">This list refreshes every 10 minutes while in view. Only positive citation counts are displayed. Online dates can differ from journal issue dates. News and the full library are curated separately.</p></details>
    </div>
  );
}

function ResearchIcon({ index }: { index: number }) {
  const paths = [
    <g key="bridge"><path d="M2 37H78 M18 10V46 M62 10V46 M2 27Q10 22 18 10Q40 50 62 10Q70 22 78 27 M26 22V37M34 29V37M46 29V37M54 22V37"/><path d="M5 7Q12 4 17 7T29 7M29 14Q34 11 42 14T55 14"/></g>,
    <g key="control"><path d="M5 10V46M5 27H12L16 19L23 35L30 19L37 35L41 27H49M49 16H72V38H49Z M36 46H77 M55 41v4m11-4v4"/></g>,
    <g key="harvest"><path d="M3 28H9C16 28 14 12 20 12S24 42 30 42S34 28 40 28H46M60 5L46 29H58L51 49L73 22H60L67 5Z"/></g>,
    <g key="impact"><path d="M4 45H74M12 6L23 3L30 10L26 20L14 19L9 13ZM30 20L41 31M32 30L42 32L40 22M50 9H61V45H50ZM46 8H66M68 19L76 14M68 26H79M68 32L76 37"/></g>,
  ];
  return <svg aria-hidden="true" viewBox="0 0 80 52" width="80" height="52" stroke="currentColor" fill="none" strokeWidth="1.45" strokeLinejoin="round" strokeLinecap="round">{paths[index]}</svg>;
}

function Funding() {
  return <section id="funding" className="section funding">
    <div className="funding-title"><p className="eyebrow">GRANTS & PROJECTS</p><h2>Funded research</h2></div>
    <div>{projects.map((project,i) => <article key={project.title}>
      <div className="grant-meta"><span>{project.meta.split(" · ").at(-1)}</span><time>{project.period}</time></div>
      <h3>{project.title}</h3>
      <p>{project.meta.split(" · ").slice(0,-1).join(" · ")}</p>
      {i===0 && <a href="./papers/21.html">Related review in Engineering Structures <span aria-hidden="true">↗</span></a>}
    </article>)}</div>
  </section>;
}

function AcademicPath() {
  const awardItem = (award: typeof awards[number]) => <article key={`${award.year}-${award.title}`}>
    <span>{award.date ?? award.year}</span><p>{award.title}</p>
  </article>;
  return (
    <section id="experience" className="section path-section">
      <div className="section-heading split-heading">
        <div><p className="eyebrow">ACADEMIC PATH</p><h2>Experience & honours</h2></div>
        <a className="text-link" href="./cv.html">Full curriculum vitae ↗</a>
      </div>
      <div className="career-grid">
        <div className="education-list">
          {education.map((item: Education) => (
            <article key={`${item.period}-${item.institution}`}>
              <time>{item.period}</time>
              <div><h3>{item.institution}</h3><p>{item.degree}</p><span>{item.detail}</span></div>
            </article>
          ))}
        </div>
        <div id="awards" className="awards-block">
          <p className="eyebrow">SELECTED HONOURS</p>
          <div className="awards-grid">{awards.slice(0,4).map(awardItem)}</div>
          <details className="more-honours"><summary>Earlier honours ({awards.length-4})</summary>
            <div className="awards-grid">{awards.slice(4).map(awardItem)}</div>
          </details>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [emailCopied, setEmailCopied] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const [activeSection, setActiveSection] = useState("top");
  const [topicRequest, setTopicRequest] = useState({ topic: "All", key: 0 });
  const headerRef = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const emailTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applyPreference = () => {
      let saved: string | null = null;
      try { saved = localStorage.getItem("rx-theme"); } catch { /* Storage may be disabled. */ }
      const preferred = saved === "light" || saved === "dark" ? saved : media.matches ? "dark" : "light";
      setTheme(preferred);
      document.documentElement.dataset.theme = preferred;
    };
    applyPreference();
    media.addEventListener("change", applyPreference);
    return () => { media.removeEventListener("change", applyPreference); window.clearTimeout(emailTimer.current); };
  }, []);

  useEffect(() => {
    let frame = 0;
    const updateSection = () => {
      frame = 0;
      const ids = ["top", "about", "selected", "research", "publications", "funding", "collaborators", "experience", "news", "contact"];
      let current = "top";
      for (const id of ids) { if ((document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= 150) current = id; }
      setActiveSection(window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2 ? "contact" : current === "funding" ? "research" : current);
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(updateSection); };
    updateSection();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); window.cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    headerRef.current?.querySelector<HTMLElement>("nav a")?.focus({ preventScroll: true });
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setMenuOpen(false); menuButton.current?.focus(); } };
    const outside = (event: PointerEvent) => { if (!headerRef.current?.contains(event.target as Node)) setMenuOpen(false); };
    const focusOutside = (event: FocusEvent) => { if (!headerRef.current?.contains(event.target as Node)) setMenuOpen(false); };
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", focusOutside);
    return () => { document.removeEventListener("keydown", escape); document.removeEventListener("pointerdown", outside); document.removeEventListener("focusin", focusOutside); };
  }, [menuOpen]);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("rx-theme", next); } catch { /* Theme still works without persistence. */ }
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setEmailCopied(true);
      setEmailError(false);
      window.clearTimeout(emailTimer.current);
      emailTimer.current = window.setTimeout(() => setEmailCopied(false), 2500);
    } catch { setEmailError(true); }
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <main className="portal">
      <a href="#about" className="skip-link">Skip to content</a>
      <header className="site-header" ref={headerRef}>
        <a href="#top" className="wordmark" onClick={closeMenu} aria-label="Back to home">
          RX<span>·</span>
        </a>
        <nav id="main-navigation" className={menuOpen ? "open" : ""} aria-label="Main navigation">
          {[["about", "About"], ["selected", "Selected work"], ["research", "Research"], ["publications", "Publications"], ["collaborators", "Collaborators"], ["experience", "Experience"], ["news", "News"], ["contact", "Contact"]].map(([id, label]) => <a key={id} href={`#${id}`} onClick={closeMenu} aria-current={activeSection === id ? "location" : undefined}>{label}</a>)}
        </nav>
        <div className="header-actions">
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              {theme === "light" ? <path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/> : <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>}
            </svg>
          </button>
          <button
            className="menu-toggle"
            ref={menuButton}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
          >
            <span />
            <span />
          </button>
        </div>
      </header>

      <section id="top" className="hero">
        <div className="hero-copy">
          <p className="hero-kicker"><span className="status-dot" aria-hidden="true" />{PROFILE.status}</p>
          <h1>{PROFILE.name.split(" ")[0]} <em>{PROFILE.name.split(" ").slice(1).join(" ")}</em></h1>
          <p className="role">{PROFILE.title}</p>
          <p className="hero-affiliation">{PROFILE.affiliation}</p>
          <p className="hero-statement">{PROFILE.statement}</p>
          <div className="hero-actions">
            <a href="#selected" className="primary-link">Selected publications <span aria-hidden="true">↓</span></a>
            <a href="./cv.html" className="secondary-link">View CV</a>
            <a href={`mailto:${PROFILE.email}`} className="secondary-link">Email me <span aria-hidden="true">↗</span></a>
          </div>
        </div>
        <Coastline />
      </section>

      <section id="about" className="section about-section">
        <img {...profilePhoto} className="profile-portrait" loading="eager" decoding="async" />
        <div className="about-copy">
          <p className="eyebrow">ABOUT</p>
          <p className="lead-copy">{PROFILE.aboutLead.before}<span>{PROFILE.aboutLead.emphasis}</span>{PROFILE.aboutLead.after}</p>
          <p className="about-note">{PROFILE.doctoralResearch}</p>
          <p className="pi-intro">I lead an <a href="#funding">NSFC project on vibration control and energy harvesting</a> (2025–2027).</p>
          <div className="profile-links">
            <a href={LINKS.scholar} target="_blank" rel="noreferrer">Google Scholar ↗</a>
            <a href={LINKS.orcid} target="_blank" rel="noreferrer">ORCID ↗</a>
            <a href={LINKS.researchGate} target="_blank" rel="noreferrer">ResearchGate ↗</a>
            <a href="https://github.com/xieruihong" target="_blank" rel="noreferrer">GitHub ↗</a>
          </div>
        </div>
      </section>

      <SelectedPublications />

      <section id="research" className="section research-section">
        <div id="current" className="current-research">
          <div><p className="eyebrow"><span className="status-dot" /> CURRENT RESEARCH</p>
            <h2>Vibration control for <em>wind-sensitive structures</em></h2>
          </div>
          <div><p>{PROFILE.currentResearch}</p>
            <a className="section-jump" href="./papers/2.html">How the hybrid tests work ↗</a>
          </div>
        </div>
        <div className="agenda-head"><h3>Research interests</h3><p>{PROFILE.researchIntro}</p></div>
        <div className="research-topics">
          {focusAreas.map((area,index) => (
            <article className="topic" key={area.index}>
              <ResearchIcon index={index}/>
              <div><h4>{area.title}</h4><p>{area.text}</p></div>
              <button aria-label={`View publications about ${area.title}`} onClick={() => {
                setTopicRequest(current => ({ topic: topics[index].id, key: current.key + 1 }));
              }}>View related work <span aria-hidden="true">↘</span></button>
            </article>
          ))}
        </div>
        <details className="methods"><summary>Research pathway</summary>
          <ol aria-label="Research pathway">
            <li><strong>Wind loading</strong>Vortex-induced vibration, buffeting and flutter</li>
            <li><strong>Structural response</strong>Long-span bridges, overhead transmission lines and floating offshore wind turbines</li>
            <li><strong>Control and testing</strong>Nonlinear energy sinks, inerters and real-time hybrid simulation</li>
          </ol>
        </details>
      </section>
      <PublicationLibrary request={topicRequest} />
      <Funding />
      <CollaborationMap papers={publications} owner={PROFILE.name} />
      <AcademicPath />

      <section id="news" className="section updates-section">
        <div className="section-heading split-heading">
          <div><p className="eyebrow">NEWS & MILESTONES</p><h2>Research updates</h2></div>
          <span className="issue-number">PROFILE UPDATED · {PROFILE.updated.toUpperCase()}</span>
        </div>
        <div className="news-columns">
          <div className="updates-list">
            {updates.map((update) => (
              <article key={`${update.year}-${update.date}-${update.kind}`}>
                <time dateTime={`${update.year}-${update.date.replace(".","-")}`}><strong>{update.date}</strong><span>{update.year}</span></time>
                <div><span className="update-kind">{update.kind}</span>
                <p>{update.href ? <a href={update.href}>{update.text} <span aria-hidden="true">↗</span></a> : update.text}</p></div>
              </article>
            ))}
          </div>
          <LiveResearchFeed />
        </div>
      </section>

      <footer id="contact" className="site-footer">
        <div className="footer-top">
          <p className="eyebrow">RESEARCH COLLABORATION</p>
          <h2>Interested in working together on <em>wind and vibration?</em></h2>
          <button className="email-button" onClick={() => void copyEmail()}>
            {emailCopied ? "Email copied" : "Copy primary email"}
          </button>
          <p role="status" className="email-feedback">{emailError ? `Copy unavailable. Select the email address below, or use its email link.` : emailCopied ? "Email address copied." : ""}</p>
        </div>
        <div className="contact-lines">
          <a href={`mailto:${PROFILE.email}`}><span>Primary · CityUHK</span>{PROFILE.email}</a>
          <a href={`mailto:${PROFILE.emailSecondary}`}><span>Secondary · Personal</span>{PROFILE.emailSecondary}</a>
        </div>
        <div className="footer-bottom">
          <div><strong>{PROFILE.name}</strong><span>STRUCTURES · WIND · VIBRATION</span></div>
          <p><a href="./short-cv.html">Short CV</a>　·　<a href="./cv.html">Full CV</a></p>
          <div className="social-links">
            <a href={LINKS.scholar} target="_blank" rel="noreferrer">SCHOLAR</a>
            <a href={LINKS.orcid} target="_blank" rel="noreferrer">ORCID</a>
            <a href="#top">Back to top</a>
          </div>
        </div>
        <details className="site-counts"><summary>Page views & privacy</summary><VisitorStats /></details>
      </footer>
    </main>
  );
}
