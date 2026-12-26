import { useState } from "react";
import content from "../content/site-content.json";
import { AuthorNames } from "./PublicationLibrary";
import ResearchFigure from "./ResearchFigure";
import { authorRole, downloadText, fullCitation, toBibTeX, type Publication } from "./research";

const papers = content.publications as Publication[];
const home = "/my-academic-site/";

// These labels distinguish the evidence behind the findings, independently
// of featured order. Other journal articles retain their supplied summaries.
const evidence: Record<string, string> = {
  "10.1016/j.engstruct.2026.124234": "Literature review",
  "10.1016/j.jweia.2025.106193": "Field observations and analytical modelling",
  "10.1016/j.engstruct.2026.122529": "Real-time hybrid simulation",
  "10.1016/j.jweia.2026.106455": "Numerical bridge model",
};

export default function PaperDetail({ id }: { id: number }) {
  const paper = papers.find(item => item.id === id && item.type === "Journal article" && item.doi);
  const [copyStatus, setCopyStatus] = useState("");
  const [manualCopy, setManualCopy] = useState(false);
  if (!paper?.doi) return <main className="paper-page"><h1>Research overview unavailable</h1><a href={home + "#publications"}>Browse publications</a></main>;

  const { story, doi } = paper;
  const articleUrl = `https://doi.org/${doi}`;
  const citation = fullCitation(paper);
  const role = authorRole(paper);
  const copyCitation = async () => {
    try {
      await navigator.clipboard.writeText(citation);
      setManualCopy(false);
      setCopyStatus("Citation copied.");
    } catch {
      setManualCopy(true);
      setCopyStatus("Select and copy the citation below.");
    }
  };

  return <main className="paper-page">
    <nav className="paper-breadcrumb" aria-label="Breadcrumb">
      <a href={home}>{content.profile.name}</a><span aria-hidden="true">/</span>
      <a href={home + (story ? "#selected" : "#publications")}>{story ? "Selected research" : "Publications"}</a>
      <a className="paper-jump" href="#citation">Cite this article ↓</a>
    </nav>
    <article>
      <header className="paper-page-header">
        <p className="eyebrow">{evidence[doi] ?? "Journal article"} · {paper.onlineYear ? `Online ${paper.onlineYear} · ${paper.year} issue` : paper.year}</p>
        <h1>{paper.title}</h1>
        <p className="paper-page-authors"><AuthorNames authors={paper.authors} /></p>
        <p className="paper-page-venue"><em>{paper.venue}</em></p>
        <div className="paper-byline">
          {role && <p><strong>{content.profile.name}</strong> · {role}</p>}
          {paper.authors.includes("*") && <p>* Corresponding author</p>}
          <a href={articleUrl} target="_blank" rel="noreferrer">View journal article ↗</a>
        </div>
      </header>
      {story ? <>
        <div className="paper-findings">
          <section className="paper-highlights" aria-label="Research summary">
            <h2>Highlights</h2>
            <ul>{paper.abstract.split(/(?<=\.)\s+(?=[A-Z])/).map(sentence => <li key={sentence}>{sentence}</li>)}</ul>
            {story.contribution && <div className="paper-contribution">
              <h3>My contribution</h3>
              <p>{story.contribution}</p>
              <a href={`https://www.sciencedirect.com/science/article/pii/${story.figure.pii}`} target="_blank" rel="noreferrer">Author contributions on ScienceDirect ↗</a>
            </div>}
          </section>
          <section className="paper-page-visual" aria-label="Representative research visual">
            <h2>{story.headline}</h2>
            <ResearchFigure paper={paper} />
          </section>
        </div>
        <div className="paper-story-grid">
          <section><h2>Research question</h2><p>{story.question}</p></section>
          <section><h2>Approach</h2><p>{story.approach}</p></section>
          <section><h2>Scope of the evidence</h2><p>{story.scope}</p></section>
        </div>
      </> : <section className="paper-page-summary"><h2>Research summary</h2><p>{paper.abstract}</p></section>}
      <section id="citation" className="paper-page-citation">
        <h2>Citation &amp; links</h2>
        <p className="citation-text">{citation}</p>
        <div className="paper-page-actions">
          <button type="button" onClick={() => void copyCitation()}>Copy citation</button>
          <button type="button" onClick={() => downloadText(toBibTeX(paper), `Xie-${paper.year}-${paper.id}.bib`, "application/x-bibtex;charset=utf-8")}>Download BibTeX</button>
          <a href={articleUrl} target="_blank" rel="noreferrer">DOI · {doi} ↗</a>
          {paper.publisherUrl && <a href={paper.publisherUrl} target="_blank" rel="noreferrer">Publisher page ↗</a>}
        </div>
        <p role="status" className="paper-copy-status">{copyStatus}</p>
        {manualCopy && <label className="paper-manual-copy">Citation text<textarea readOnly autoFocus value={citation} onFocus={event => event.target.select()} /></label>}
      </section>
    </article>
    <footer className="paper-page-footer">
      <a href={home + "#publications"}>Browse all publications</a>
      <a href={home + "cv.html"}>View CV</a>
      <a href={home + "#contact"}>Contact {content.profile.name}</a>
    </footer>
  </main>;
}
