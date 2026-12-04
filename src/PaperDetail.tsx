import { useState } from "react";
import content from "../content/site-content.json";
import { AuthorNames } from "./PublicationLibrary";
import ResearchFigure from "./ResearchFigure";
import { downloadText, paperPagePath, toBibTeX, type Publication } from "./research";

const papers = content.publications as Publication[];

export default function PaperDetail({ id }: { id: number }) {
  const paper = papers.find(item => item.id === id && item.story && item.doi);
  const [copyStatus, setCopyStatus] = useState("");
  const [manualCopy, setManualCopy] = useState(false);
  if (!paper) return <main className="paper-page"><h1>Research overview unavailable</h1><a href="/my-academic-site/#publications">Browse publications</a></main>;

  const copyCitation = async () => {
    try {
      await navigator.clipboard.writeText(paper.citation);
      setManualCopy(false);
      setCopyStatus("Citation copied.");
    } catch {
      setManualCopy(true);
      setCopyStatus("Select and copy the citation below.");
    }
  };

  return <main className="paper-page">
    <nav className="paper-breadcrumb" aria-label="Breadcrumb"><a href="/my-academic-site/">Ruihong Xie</a><span aria-hidden="true">/</span><a href="/my-academic-site/#selected">Selected research</a></nav>
    <article>
      <header className="paper-page-header">
        <p className="eyebrow">SELECTED RESEARCH · {paper.year}</p>
        <h1>{paper.title}</h1>
        <p className="paper-page-authors"><AuthorNames authors={paper.authors} /></p>
        <p className="paper-page-venue"><em>{paper.venue}</em></p>
      </header>
      <div className="paper-story-grid">
        <section><h2>Research question</h2><p>{paper.story!.question}</p></section>
        <section><h2>Approach</h2><p>{paper.story!.approach}</p></section>
        <section><h2>Scope</h2><p>{paper.story!.scope}</p></section>
      </div>
      <section className="paper-page-visual" aria-label="Representative research visual"><h2>Research in one view</h2><ResearchFigure paper={paper} /></section>
      <section className="paper-page-summary"><h2>Research summary</h2><p>{paper.abstract}</p><p className="paper-source-note">This is a brief website summary, not the publisher's full abstract. Follow the DOI for the published record.</p></section>
      <section className="paper-page-citation"><h2>Citation & links</h2><p className="citation-text">{paper.citation}</p><p className="paper-doi">DOI: <a href={`https://doi.org/${paper.doi}`} target="_blank" rel="noreferrer">{paper.doi}</a></p><div className="paper-page-actions"><button onClick={() => void copyCitation()}>Copy citation</button><button onClick={() => downloadText(toBibTeX(paper), `Xie-${paper.year}-${paper.id}.bib`, "application/x-bibtex;charset=utf-8")}>Download BibTeX</button><a href={`https://doi.org/${paper.doi}`} target="_blank" rel="noreferrer">DOI record</a>{paper.publisherUrl && <a href={paper.publisherUrl} target="_blank" rel="noreferrer">Publisher page</a>}</div><p role="status" className="paper-copy-status">{copyStatus}</p>{manualCopy && <label className="paper-manual-copy">Citation text<textarea readOnly autoFocus value={paper.citation} onFocus={event => event.target.select()} /></label>}</section>
    </article>
    <footer className="paper-page-footer"><a href="/my-academic-site/#publications">Browse all publications</a><a href="/my-academic-site/cv.html">View CV</a><span>Last profile update: {content.profile.updated}</span><span className="paper-page-canonical">{paperPagePath(paper.id)}</span></footer>
  </main>;
}
