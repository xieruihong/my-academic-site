import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

// Pre-render the same React page, so the full academic profile is readable
// by search engines and visitors before JavaScript or remote feeds load.
const server = await createServer({
  configFile: false,
  plugins: [react()],
  server: { middlewareMode: true, watch: null, hmr: false, ws: false },
  appType: "custom",
});
try {
  const { render, renderCv, renderPaper } = await server.ssrLoadModule("/src/entry-server.tsx");
  const template = await readFile("dist/index.html", "utf8");
  const content = JSON.parse(await readFile("content/site-content.json", "utf8"));
  const siteUrl = "https://xieruihong.github.io/my-academic-site/";
  const escapeHtml = value => String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const safeJson = value => JSON.stringify(value).replaceAll("<", "\\u003c");
  const personSchema = { "@context": "https://schema.org", "@type": "Person", name: content.profile.name, url: siteUrl, email: `mailto:${content.profile.email}`, sameAs: [content.links.orcid, content.links.scholar], affiliation: { "@type": "Organization", name: "City University of Hong Kong" } };
  if (!template.includes("<!--app-html-->")) throw new Error("Missing prerender placeholder");
  await writeFile("dist/index.html", template.replace("</head>", `<script type="application/ld+json">${safeJson(personSchema)}</script></head>`).replace("<!--app-html-->", () => render()));
  const cvTemplate = template
    .replace(/<title>.*?<\/title>/, "<title>Curriculum Vitae · Ruihong Xie</title>")
    .replace(/<meta (?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g, "")
    .replace('rel="canonical" href="https://xieruihong.github.io/my-academic-site/"', 'rel="canonical" href="https://xieruihong.github.io/my-academic-site/cv.html"');
  await writeFile("dist/cv.html", cvTemplate.replace("<!--app-html-->", () => renderCv()));
  const featured = content.publications.filter(paper => paper.featured).sort((a, b) => a.featuredOrder - b.featuredOrder);
  if (featured.some(paper => !paper?.story || !paper?.doi || paper.type !== "Journal article")) throw new Error("Featured research must have published article records and overviews");
  await mkdir("dist/papers", { recursive: true });
  for (const paper of featured) {
    const pageUrl = `${siteUrl}papers/${paper.id}.html`;
    const summary = paper.abstract;
    const schema = { "@context": "https://schema.org", "@type": "ScholarlyArticle", headline: paper.title, description: summary, author: paper.authors.split(/,\s*/).map(name => ({ "@type": "Person", name: name.replaceAll("*", "") })), identifier: `https://doi.org/${paper.doi}`, url: pageUrl, isPartOf: { "@type": "Periodical", name: paper.venue.split(/[·,]/)[0].trim() } };
    const paperTemplate = template
      .replace(/<title>.*?<\/title>/, `<title>${escapeHtml(paper.title)} · Ruihong Xie</title>`)
      .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${escapeHtml(summary)}" />`)
      .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${pageUrl}" />`)
      .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${escapeHtml(paper.title)}" />`)
      .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${escapeHtml(summary)}" />`)
      .replace('property="og:type" content="website"', 'property="og:type" content="article"')
      .replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${pageUrl}" />`)
      .replace(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${escapeHtml(paper.title)}" />`)
      .replace(/<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${escapeHtml(summary)}" />`)
      .replace("</head>", `<script type="application/ld+json">${safeJson(schema)}</script></head>`);
    await writeFile(`dist/papers/${paper.id}.html`, paperTemplate.replace("<!--app-html-->", () => renderPaper(paper.id)));
  }
  const urls = [siteUrl, `${siteUrl}cv.html`, ...featured.map(paper => `${siteUrl}papers/${paper.id}.html`)];
  await writeFile("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(url => `<url><loc>${escapeHtml(url)}</loc></url>`).join("")}</urlset>\n`);
} finally {
  await server.close();
}

const redirects = {
  "publications.html": "publications",
  "Educational experience.html": "experience",
  "Awards and honours.html": "awards",
  "contact.html": "contact",
  "investigation.html": "research",
  "research.html": "research",
  "news.html": "news",
};
for (const [file, section] of Object.entries(redirects)) {
  const url = `/my-academic-site/#${section}`;
  await writeFile(`dist/${file}`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ruihong Xie</title><meta http-equiv="refresh" content="0;url=${url}"><link rel="canonical" href="https://xieruihong.github.io${url}"></head><body><a href="${url}">Visit the updated academic website</a></body></html>`);
}
await writeFile("dist/.nojekyll", "");
await writeFile("dist/404.html", '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found · Ruihong Xie</title></head><body><h1>Page not found</h1><p><a href="/my-academic-site/">Return to Ruihong Xie&#39;s academic homepage</a></p></body></html>');
console.log("Pre-rendered academic profile and preserved legacy page links.");
