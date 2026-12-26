import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { articleMetadata, renderPage, researcher, siteUrl } from "../scripts/page-meta.mjs";

const site = JSON.parse(await readFile(new URL("../content/site-content.json", import.meta.url), "utf8"));
const person = researcher(site);
const paper = id => site.publications.find(item => item.id === id);

test("search and social summaries reflect the current scope of wind engineering research", () => {
  for (const text of [site.metadata.description, site.metadata.shareDescription]) {
    for (const subject of ["bridges", "transmission lines", "floating offshore wind turbines"]) {
      assert.ok(text.includes(subject), `Profile summary includes ${subject}`);
    }
  }
});

test("article metadata preserves author order, issue years, online years, and article identifiers", () => {
  const { citation, schema } = articleMetadata(paper(21), person);
  assert.deepEqual(citation.filter(([key]) => key === "citation_author").map(([, name]) => name),
    paper(21).authors.replaceAll("*", "").split(", "));
  assert.equal(schema.author[1]["@id"], person["@id"]);
  assert.equal(schema.author[0]["@id"], undefined);
  const record = Object.fromEntries(citation);
  assert.equal(record.citation_online_date, 2026);
  assert.equal(record.citation_publication_date, "2027");
  assert.equal(record.citation_volume, "373");
  assert.equal(record.citation_article_number, "124234");
  assert.equal(record.citation_firstpage, undefined);
  assert.equal(schema.isPartOf.volumeNumber, "373");
  assert.equal(schema.isPartOf.isPartOf.name, "Engineering Structures");
  assert.equal(Object.fromEntries(articleMetadata(paper(4), person).citation).citation_article_number, "04026032");
});

test("page ranges are separate from identifiers, and conference DOIs do not create journal pages", () => {
  const { citation, schema } = articleMetadata(paper(5), person);
  const record = Object.fromEntries(citation);
  assert.equal(record.citation_firstpage, "107");
  assert.equal(record.citation_lastpage, "115");
  assert.equal(record.citation_issue, "21");
  assert.equal(schema.pageStart, "107");
  assert.equal(schema.isPartOf.issueNumber, "21");
  assert.equal(record.citation_article_number, undefined);
  for (const item of site.publications.filter(item => item.type !== "Journal article")) {
    assert.throws(() => articleMetadata(item, person), /Missing published journal record/);
  }
});

test("head rendering replaces defaults exactly once and escapes the HTML and JSON-LD contexts independently", async () => {
  const template = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const title = 'Analysis of "a" & b </script> $&';
  const html = renderPage(template, {
    url: siteUrl + "cv.html", image: siteUrl + "share/cv.png", imageAlt: title, title,
    description: title, schema: { "@type": "WebPage", name: title },
  }, "<main>CV</main>");
  assert.equal(html.match(/<title>/g)?.length, 1);
  assert.equal(html.match(/rel="canonical"/g)?.length, 1);
  assert.equal(html.match(/property="og:image"/g)?.length, 1);
  assert.ok(html.includes("Analysis of &quot;a&quot; &amp; b &lt;/script&gt; $&amp;"));
  assert.equal(JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]).name, title);
  assert.ok(html.includes("<main>CV</main>") && !html.includes("__SITE_"));
});
