import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fullCitation, searchFragments, authorRole, emptyFilters, filterPublications, toBibTeX, topics } from "../src/research.ts";

const papers = JSON.parse(readFileSync(new URL("../content/site-content.json", import.meta.url))).publications;

test("default library retains every output and puts the published review first", () => {
  const ordered = filterPublications(papers, emptyFilters);
  assert.equal(ordered.length, papers.length);
  assert.equal(ordered[0].id, 21);
  assert.equal(filterPublications(papers, { ...emptyFilters, type: "Journal article" })[0].id, 21);
  const firstReview = ordered.findIndex(paper => paper.type === "Under review");
  assert.ok(ordered.slice(0, firstReview).every(paper => paper.type === "Journal article"));
  assert.ok(ordered.findIndex(paper => paper.id === 21) < firstReview, "published paper is listed with journal articles");
  assert.equal(papers[0].id, 19, "source ordering is not mutated");
});

test("topic cards resolve to distinct relevant research sets", () => {
  const results = Object.fromEntries(topics.map(topic => [topic.id, filterPublications(papers, { ...emptyFilters, topic: topic.id }).map(paper => paper.id)]));
  assert.ok(results.energy.includes(20) && results.energy.includes(16));
  assert.ok(!results.energy.includes(10), "energy absorption is not energy harvesting");
  assert.ok(results.impact.includes(10) && results.impact.includes(31));
  assert.ok(!results.impact.includes(1));
  assert.ok(results.wind.includes(1) && results.nonlinear.includes(2));
});

test("search, year, type and topic filters compose and handle empty results", () => {
  assert.deepEqual(filterPublications(papers, { query: "Mercan 106455", year: "2026", type: "Journal article", topic: "wind" }).map(paper => paper.id), [1]);
  assert.equal(filterPublications(papers, { ...emptyFilters, query: "not-a-real-output" }).length, 0);
  assert.ok(filterPublications(papers, { ...emptyFilters, type: "Under review" }).every(paper => paper.type === "Under review"));
});

test("BibTeX preserves authors, DOI and review status without invented publication fields", () => {
  const article = toBibTeX(papers.find(paper => paper.id === 1));
  assert.ok(article.startsWith("@article{Xie2026_1,"));
  assert.ok(article.includes("Ruihong Xie and Oya Mercan"));
  assert.ok(article.includes("doi = {10.1016/j.jweia.2026.106455}"));
  assert.ok(!article.includes("Lin Zhao*"));
  assert.ok(toBibTeX(papers.find(paper => paper.id === 19)).startsWith("@unpublished"));
  assert.ok(toBibTeX(papers.find(paper => paper.id === 19)).includes("Under review"));
  assert.ok(toBibTeX(papers.find(paper => paper.id === 23)).startsWith("@misc"));
  assert.ok(!article.includes("pages ="));
});

test("published review and new manuscript keep distinct statuses and citation metadata", () => {
  const published = papers.find(paper => paper.id === 21);
  const submitted = papers.find(paper => paper.id === 32);
  assert.equal(published.type, "Journal article");
  assert.equal(published.year, 2027);
  assert.equal(published.title, "A state-of-the-art review on wind-induced vibration mitigation of bridges using passive mechanical control strategies");
  assert.ok(published.venue.includes("Engineering Structures, 373: 124234") && !published.venue.includes("Accepted"));
  assert.equal(published.doi, "10.1016/j.engstruct.2026.124234");
  assert.equal(published.publisherUrl, "https://www.sciencedirect.com/science/article/pii/S0141029626021486");
  assert.ok(filterPublications(papers, { ...emptyFilters, type: "Journal article" }).some(paper => paper.id === 21));
  const publishedBib = toBibTeX(published);
  assert.ok(publishedBib.startsWith("@article{Xie2027_21,"));
  assert.ok(publishedBib.includes("journal = {Engineering Structures}") && publishedBib.includes("doi = {10.1016/j.engstruct.2026.124234}"));
  assert.equal(submitted.type, "Under review");
  assert.ok(submitted.venue.includes("Computer-Aided Civil and Infrastructure Engineering"));
  assert.equal(submitted.authors, "Ruihong Xie, Qiusheng Li, Changjiang Wang, Xiangyang Wu, Zilong Wang, Oya Mercan, Lin Zhao*");
  assert.ok(filterPublications(papers, { ...emptyFilters, type: "Under review", query: "synergistic" }).some(paper => paper.id === 32));
  assert.ok(toBibTeX(submitted).startsWith("@unpublished{Xie2026_32,"));
});
test("domain aliases, full DOI and study text are searchable", () => {
  const search = query => filterPublications(papers, {...emptyFilters,query}).map(p=>p.id);
  for(const [a,b] of [["RTHS","real-time hybrid simulation"],["NESI","nonlinear energy sink inerter"],["VIV","vortex-induced vibration"]]) {
    assert.ok(search(a).length >= 2);
    assert.deepEqual(search(a),search(b));
  }
  assert.ok(search("NESI").includes(6));
  assert.ok(!search("NESI").includes(21));
  assert.deepEqual(search("Xihoumen"),[6]);
  assert.ok(search("backlash").includes(2));
  assert.deepEqual(search("https://doi.org/10.1016/j.engstruct.2026.124234"), [21]);
  assert.deepEqual(search("DOI: 10.1016/J.ENGSTRUCT.2026.124234"), [21]);
  assert.ok(searchFragments("Nonlinear energy sink inerters","NESI")[0].hit);
  assert.ok(searchFragments("Study (a+b)","(a+b)").some(part=>part.hit));
});
test("copy and export use issue metadata and avoid duplicated links",()=>{
  for(const p of papers.filter(p=>p.doi)) {
    assert.equal(fullCitation(p).split(p.doi).length,2);
    if(p.type !== "Journal article") continue;
    const bib=toBibTeX(p);
    assert.ok(!bib.includes("note ="));
    assert.ok(bib.includes("volume = {"+p.volume+"}"));
    if(p.issue) assert.ok(bib.includes("number = {"+p.issue+"}"));
    if(p.articleNumber) assert.ok(bib.includes("eid = {"+p.articleNumber+"}"));
    if(p.pages) assert.ok(bib.includes("pages = {"+p.pages.replace("–","--")+"}"));
  }
  assert.equal(authorRole(papers.find(p=>p.id===21)),"Corresponding author");
  assert.equal(authorRole(papers.find(p=>p.id===2)),"First author");
});
