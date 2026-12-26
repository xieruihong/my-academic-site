import { useRef, useState } from "react";
import content from "../content/site-content.json";
import { AuthorNames } from "./PublicationLibrary";
import { authorRole, emptyFilters, filterPublications, paperPagePath, selectedPapers, type Publication } from "./research";
import { preparePhotoForPrint, profilePhoto } from "./profilePhoto";

const categories = [
  ["Journal article", "Journal articles"],
  ["Under review", "Manuscripts under review"],
  ["Conference", "Conference papers & presentations"],
  ["Patent", "Patents"],
] as const;

const papers = filterPublications(content.publications as Publication[], emptyFilters);
const highlights = selectedPapers(papers);
const doctoralTraining = content.education.filter(item => item.degree.includes("PhD"));
const grantsLed = content.projects.filter(project => project.meta.includes("Principal Investigator"));
const selectedHonours = content.awards.filter(award =>
  /Outstanding Graduate, Tongji|China Scholarship Council|First Prize for Outstanding Paper/.test(award.title)
);

function PaperList({ items, short = false }: { items: Publication[]; short?: boolean }) {
  return (
    <ol className="cv-publications">
      {items.map(paper => {
        const role = paper.type === "Journal article" ? authorRole(paper) : "";
        return (
          <li key={paper.id}>
            <h3>{paper.type === "Journal article" && paper.doi
              ? <a href={paperPagePath(paper.id)}>{paper.title}</a>
              : paper.title}</h3>
            {!short && <p className="cv-authors"><AuthorNames authors={paper.authors} /></p>}
            <p className="cv-record">
              {role && <span className="cv-role">{role}</span>}
              <span><em>{paper.venue}</em> ({paper.year}){paper.onlineYear && paper.onlineYear !== paper.year && ` · Online ${paper.onlineYear}`}</span>
              {paper.doi && (
                <a href={`https://doi.org/${paper.doi}`} aria-label={`DOI for ${paper.title}`}>
                  {short ? "DOI" : `https://doi.org/${paper.doi}`}
                </a>
              )}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

export default function Cv({ short = false }: { short?: boolean }) {
  const awards = short ? selectedHonours : content.awards;
  const projects = short ? grantsLed : content.projects;
  const experience = short ? doctoralTraining : content.education;
  const portraitRef = useRef<HTMLImageElement>(null);
  const [preparing, setPreparing] = useState(false);
  const [printError, setPrintError] = useState("");
  const printCv = async () => {
    if (preparing) return;
    setPreparing(true);
    setPrintError("");
    try {
      await preparePhotoForPrint(portraitRef.current);
      window.print();
    } catch {
      setPrintError("The portrait could not be loaded. Please refresh this page and try again before printing.");
    } finally {
      setPreparing(false);
    }
  };
  return <main className={short ? "cv-page cv-short" : "cv-page cv-full"}>
    <nav className="cv-toolbar" aria-label="CV options">
      <a href="./">Academic homepage</a>
      <a href={short ? "./cv.html" : "./short-cv.html"}>{short ? "Full CV" : "Short CV · 1 page"}</a>
      <button onClick={() => void printCv()} disabled={preparing}>{preparing ? "Preparing photo…" : "Print / Save as PDF"}</button>
    </nav>
    {printError && <p className="cv-print-error" role="alert">{printError}</p>}
    <header className="cv-header">
      <div className="cv-header-copy">
        <p className="eyebrow">{short ? "SHORT CV" : "CURRICULUM VITAE"}</p>
        <h1>{content.profile.name}</h1>
        <p className="cv-position">{content.profile.affiliation}</p>
        <p>{content.profile.title}</p>
        <div className="cv-contact">
          <a href={`mailto:${content.profile.email}`}><strong>{content.profile.email}</strong></a>
          <a href={`mailto:${content.profile.emailSecondary}`}>{content.profile.emailSecondary}</a>
          <a href={content.links.scholar}>Google Scholar</a>
          <a href={content.links.orcid}>ORCID</a>
        </div>
      </div>
      <img {...profilePhoto} className="cv-portrait" ref={portraitRef} loading="eager" decoding="async" />
    </header>
    <section>
      <h2>Research interests</h2>
      <p>{content.profile.statement}</p>
      {!short && <ul className="cv-interests">{content.focusAreas.map(area => <li key={area.index}>{area.title}</li>)}</ul>}
    </section>
    <section>
      <h2>{short ? "Doctoral training" : "Education & research experience"}</h2>
      {experience.map(item => (
        <article className="cv-entry" key={`${item.period}-${item.institution}`}>
          <p className="cv-date">{item.period}</p>
          <div>
            <h3>{item.institution}</h3>
            <p>{item.degree}</p>
            {!short && <p className="cv-detail">{item.detail}</p>}
          </div>
        </article>
      ))}
    </section>
    {projects.length > 0 && (
      <section>
        <h2>Funded research</h2>
        {projects.map(project => (
          <article className="cv-entry cv-project" key={project.title}>
            <p className="cv-date">{project.period}</p>
            <div>
              <h3>{project.title}</h3>
              <p className="cv-detail">{project.meta}</p>
            </div>
          </article>
        ))}
      </section>
    )}
    {short ? (
      <section>
        <h2>Selected publications</h2>
        <PaperList items={highlights} short />
      </section>
    ) : categories.map(([type, title]) => {
      const records = papers.filter(paper => paper.type === type);
      return records.length > 0 && (
        <section key={type}>
          <h2>{title} <span className="cv-count">({records.length})</span></h2>
          {type === "Journal article" && <p className="cv-key">* Corresponding author</p>}
          <PaperList items={records} />
        </section>
      );
    })}
    <section>
      <h2>{short ? "Selected honours" : "Honours & awards"}</h2>
      <ul className="cv-awards">
        {awards.map(award => (
          <li key={`${award.year}-${award.title}`}><span>{award.date ?? award.year}</span> {award.title}</li>
        ))}
      </ul>
    </section>
    <footer className="cv-footer">
      <a href="https://xieruihong.github.io/my-academic-site/">xieruihong.github.io/my-academic-site</a>
      <span>Updated {content.profile.updated}</span>
    </footer>
  </main>;
}
