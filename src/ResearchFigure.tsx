import type { Publication } from "./research";

/** Original website graphics. Quantities are copied from publisher abstracts, never digitized from figures. */
export default function ResearchFigure({ paper, compact = false }: { paper: Publication; compact?: boolean }) {
  if (![21, 6, 2, 1].includes(paper.id)) return null;
  const source = paper.publisherUrl ?? `https://doi.org/${paper.doi}`;
  return <figure className={`research-figure research-figure-${paper.id}${compact ? " research-figure-compact" : ""}`}>
    <div className="research-figure-top"><span>{paper.id === 21 ? "REVIEW SCOPE" : paper.id === 6 ? "MECHANISM & OUTCOME" : "PUBLISHED RESULT"}</span><span aria-hidden="true">↗</span></div>
    {paper.id === 21 && <div className="figure-flow" role="img" aria-label="Scope diagram: wind-induced bridge vibration, passive mechanical control, and a research synthesis">
      <div><span>01</span><strong>Wind-induced<br />bridge vibration</strong></div><b aria-hidden="true">→</b><div><span>02</span><strong>Passive mechanical<br />strategies</strong></div><b aria-hidden="true">→</b><div><span>03</span><strong>Research<br />synthesis</strong></div>
    </div>}
    {paper.id === 6 && <div className="figure-flow" role="img" aria-label="Published mechanism summary: low-frequency vortex-induced vibration, quasi-zero-stiffness nonlinear energy sink inerter, broadband mitigation">
      <div><span>CHALLENGE</span><strong>Low-frequency<br />VIV</strong></div><b aria-hidden="true">→</b><div><span>DEVICE</span><strong>QZS–NESI</strong><small>stiffness + inerter</small></div><b aria-hidden="true">→</b><div><span>OUTCOME</span><strong>Broadband<br />mitigation</strong></div>
    </div>}
    {paper.id === 2 && <div className="figure-single-result" role="img" aria-label="Up to 99 percent reduction in vibration amplitude across the lock-in region, as reported in the article abstract">
      <strong>Up to <em>99%</em></strong><span>vibration-amplitude reduction</span><div className="figure-track"><i /></div><small>Real-time hybrid simulation · best reported case</small>
    </div>}
    {paper.id === 1 && <div className="figure-results" role="img" aria-label="Publisher abstract reports approximately 25 to 40 percent lower vertical RMS buffeting response, 10 to 20 percent lower torsional response, and a 26.5 percent higher critical flutter wind speed">
      <div><span>Vertical buffeting RMS</span><strong>−25–40%</strong></div><div><span>Torsional buffeting</span><strong>−10–20%</strong></div><div><span>Critical flutter wind speed</span><strong>+26.5%</strong></div>
    </div>}
    <figcaption>
      {paper.id === 21 && "Editorial scope diagram; not a reproduced figure or quantitative finding."}
      {paper.id === 6 && "Qualitative mechanism and outcome reported in the article abstract; no measured curve is reproduced."}
      {paper.id === 2 && "Best-case result reported in the article abstract, not a mean across all tests."}
      {paper.id === 1 && "Approximate results for the studied 1,650 m bridge, as reported in the article abstract."}
      <a href={source} target="_blank" rel="noreferrer">Source ↗</a>
    </figcaption>
  </figure>;
}
