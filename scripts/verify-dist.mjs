import { readFile } from "node:fs/promises";

const content = JSON.parse(await readFile("content/site-content.json", "utf8"));
const featured = content.publications.filter(paper => paper.featured).sort((a, b) => a.featuredOrder - b.featuredOrder);
const homepage = await readFile("dist/index.html", "utf8");
const sitemap = await readFile("dist/sitemap.xml", "utf8");
const cv = await readFile("dist/cv.html", "utf8");
const errors = [];
const verify = (condition, message) => { if (!condition) errors.push(message); };

for (const [label, html] of [["homepage", homepage], ["CV", cv]]) {
  verify(!html.includes("__SITE_"), `${label} still has metadata placeholders`);
  verify(html.includes(content.profile.name), `${label} is missing the profile name`);
  const addresses = [...html.matchAll(/href="mailto:([^"]+)"/g)].map(match => match[1]);
  verify(addresses[0] === content.profile.email && addresses.includes(content.profile.emailSecondary), `${label} has incorrect contact links`);
}
verify(homepage.includes(`"email":"mailto:${content.profile.email}"`), "Incorrect email in profile metadata");
verify(homepage.includes('id="collaborators"'), "Missing collaboration network");
verify(homepage.includes('<meta property="og:image"'), "homepage has no social preview image");
verify(homepage.includes('"@type":"Person"'), "homepage has no Person structured data");

const selected = homepage.slice(homepage.indexOf('<section id="selected"'), homepage.indexOf('<section id="publications"'));
let preceding = -1;
for (const paper of featured) {
  const pagePath = `papers/${paper.id}.html`;
  const page = await readFile(`dist/${pagePath}`, "utf8");
  const { pii, number } = paper.story.figure;
  const image = `https://ars.els-cdn.com/content/image/1-s2.0-${pii}-gr${number}.jpg`;
  verify(page.includes(image) && selected.includes(image), `Missing source figure for ${paper.id}`);
  const position = selected.indexOf(`/my-academic-site/${pagePath}`);
  verify(position > preceding, `featured paper ${paper.id} is missing or out of order`);
  preceding = position;
  verify(page.includes(`<h1>${paper.title}</h1>`), `${pagePath} has the wrong heading`);
  verify(page.includes(`https://doi.org/${paper.doi}`), `${pagePath} has no verified DOI link`);
  verify(page.includes(`rel="canonical" href="https://xieruihong.github.io/my-academic-site/${pagePath}"`), `${pagePath} has the wrong canonical URL`);
  verify(page.includes('"@type":"ScholarlyArticle"'), `${pagePath} has no scholarly article metadata`);
  verify(sitemap.includes(`https://xieruihong.github.io/my-academic-site/${pagePath}`), `${pagePath} is missing from sitemap`);
}

if (errors.length) {
  console.error(`Built-site verification failed:\n${errors.map(error => `- ${error}`).join("\n")}`);
  process.exitCode = 1;
} else {
  console.log(`Built-site verification passed: homepage, CV, ${featured.length} selected paper pages, and sitemap.`);
}
