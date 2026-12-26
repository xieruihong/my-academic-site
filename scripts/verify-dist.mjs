import { readFile, readdir } from "node:fs/promises";
import { escapeHtml, siteUrl } from "./page-meta.mjs";

const content = JSON.parse(await readFile("content/site-content.json", "utf8"));
const journals = content.publications.filter(paper => paper.type === "Journal article");
const featured = journals.filter(paper => paper.featured).sort((a, b) => a.featuredOrder - b.featuredOrder);
const errors = [];
const verify = (condition, message) => { if (!condition) errors.push(message); };
const sitemap = await readFile("dist/sitemap.xml", "utf8");
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
const previews = new Set();

async function checkPage(path, schemaType) {
  const html = await readFile("dist/" + (path || "index.html"), "utf8");
  const url = siteUrl + path;
  const head = html.slice(0, html.indexOf("</head>"));
  verify(!html.includes("__SITE_") && html.includes("<main"), `${url} is not fully rendered`);
  verify((head.match(/rel="canonical"/g) ?? []).length === 1 && head.includes(`rel="canonical" href="${url}"`), `Wrong canonical for ${url}`);
  verify(urls.includes(url), `Missing sitemap entry for ${url}`);
  const schema = JSON.parse(head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? "{}");
  verify(schema["@type"] === schemaType && schema.url === url, `Missing or inconsistent structured data on ${url}`);
  verify(head.includes(`property="og:url" content="${url}"`) && /name="description" content="[^"]+"/.test(head), `Missing sharing URL or description on ${url}`);
  const image = head.match(/property="og:image" content="([^"]+)"/)?.[1];
  if (!image?.startsWith(siteUrl + "share/") || previews.has(image)) {
    errors.push(`Missing or duplicate share image on ${url}`);
  } else {
    previews.add(image);
    const png = await readFile("dist/" + image.slice(siteUrl.length));
    verify(png.toString("ascii", 1, 4) === "PNG" && png.readUInt32BE(16) === 1200 && png.readUInt32BE(20) === 630, `Invalid share image for ${url}`);
    verify(image === schema.image && head.includes(`name="twitter:image" content="${image}"`), `Inconsistent share image for ${url}`);
  }
  return { html, head, schema };
}

const { html: homepage, schema: profile } = await checkPage("", "ProfilePage");
const { html: cv } = await checkPage("cv.html", "WebPage");
const { html: shortCv } = await checkPage("short-cv.html", "WebPage");
for (const [label, html] of [["homepage", homepage], ["CV", cv], ["short CV", shortCv]]) {
  verify(html.includes(content.profile.name), `${label} is missing the profile name`);
  const addresses = [...html.matchAll(/href="mailto:([^"]+)"/g)].map(match => match[1]);
  verify(addresses[0] === content.profile.email && addresses.includes(content.profile.emailSecondary), `${label} has incorrect contact links`);
}
verify(shortCv.includes("cv-short") && !cv.includes("cv-short"), "Short and full CV must render different documents");
verify(profile.mainEntity?.["@type"] === "Person" && profile.mainEntity.email === "mailto:" + content.profile.email, "Incorrect profile schema");
verify(homepage.includes('id="collaborators"'), "Missing collaboration network");
verify(urls.length === journals.length + 3, "Unexpected sitemap entries");
const dir = await readdir("dist/papers");
verify(dir.length === journals.length, "Only published journal articles should have pages");

const start = homepage.indexOf('<section id="selected"');
const selected = homepage.slice(start, homepage.indexOf("</section>", start));
let preceding = -1;
for (const paper of featured) {
  const position = selected.indexOf(`/my-academic-site/papers/${paper.id}.html`);
  verify(position > preceding, `Featured paper ${paper.id} is missing or out of order`);
  preceding = position;
}
for (const paper of journals) {
  const path = `papers/${paper.id}.html`;
  const { html, head, schema } = await checkPage(path, "ScholarlyArticle");
  verify(homepage.includes(`href="/my-academic-site/${path}"`), `Missing link to ${path} on homepage`);
  verify(html.includes(`<h1>${escapeHtml(paper.title)}</h1>`), `${path} has the wrong heading`);
  verify(html.includes(`href="https://doi.org/${paper.doi}"`), `${path} has no DOI link`);
  verify(schema.headline === paper.title && schema.datePublished === String(paper.year), `${path} has incorrect article metadata`);
  verify(head.includes(`name="citation_doi" content="${paper.doi}"`) &&
    head.includes(`name="citation_journal_title" content="${escapeHtml(paper.journal)}"`), `${path} has incomplete citation metadata`);
  const authors = [...head.matchAll(/name="citation_author" content="([^"]+)"/g)].map(match => match[1]);
  verify(authors.join(", ") === escapeHtml(paper.authors.replaceAll("*", "")), `${path} has incorrect author order`);
  if (paper.featured) {
    const { pii, number } = paper.story.figure;
    const image = `https://ars.els-cdn.com/content/image/1-s2.0-${pii}-gr${number}.jpg`;
    verify(html.includes(image) && selected.includes(image), `Missing source figure for ${paper.id}`);
    verify(html.includes("Highlights") && html.includes("Scope of the evidence"), `Missing evidence on ${path}`);
  }
}

if (errors.length) {
  console.error(`Built-site verification failed:\n${errors.map(error => `- ${error}`).join("\n")}`);
  process.exitCode = 1;
} else {
  console.log(`Verified homepage, both CVs, ${journals.length} paper pages (${featured.length} featured), ${previews.size} share images and sitemap.`);
}
