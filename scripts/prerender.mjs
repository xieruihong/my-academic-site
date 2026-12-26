import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { articleMetadata, escapeHtml, researcher, renderPage, siteUrl } from "./page-meta.mjs";
import { shareCard } from "./share-card.mjs";

// Render the same React components used by the browser, including all paper
// summaries. No external feeds or publisher images are needed at build time.
const server = await createServer({
  configFile: false,
  plugins: [react()],
  server: { middlewareMode: true, watch: null, hmr: false, ws: false },
  appType: "custom",
});
try {
  const { render, renderCv, renderPaper } = await server.ssrLoadModule("/src/entry-server.tsx");
  const template = await readFile("dist/index.html", "utf8");
  if (!template.includes("<!--app-html-->")) throw new Error("Missing prerender placeholder");
  const content = JSON.parse(await readFile("content/site-content.json", "utf8"));
  const { profile, metadata, publications } = content;
  const person = researcher(content);
  const urls = [];
  await mkdir("dist/papers", { recursive: true });
  await mkdir("dist/share", { recursive: true });

  async function writeStaticPage(path, meta, card, body) {
    const url = siteUrl + path;
    const cardPath = "share/" + (path || "profile").replace("papers/", "paper-").replace(".html", "") + ".png";
    const image = siteUrl + cardPath;
    const imageAlt = [profile.name, card.title, card.subtitle].join(" · ");
    await writeFile("dist/" + cardPath, shareCard({ ...card, name: profile.name }));
    await writeFile("dist/" + (path || "index.html"), renderPage(template, { ...meta, url, image, imageAlt }, body));
    urls.push(url);
  }

  await writeStaticPage("", {
    ...metadata, schema: { "@type": "ProfilePage", name: profile.name, mainEntity: person },
  }, {
    label: "Academic profile", title: profile.title.replace(/^PhD · /, ""), subtitle: person.affiliation.name,
  }, render());

  for (const short of [false, true]) {
    const name = short ? "Short CV" : "Curriculum Vitae";
    const title = `${name} · ${profile.name}`;
    const description = short
      ? `Selected publications and research experience of ${profile.name}, ${person.jobTitle} at ${person.affiliation.name}.`
      : `Research interests, appointments, education, grants, publications and awards of ${profile.name} at ${person.affiliation.name}.`;
    await writeStaticPage(short ? "short-cv.html" : "cv.html", {
      title, description, schema: { "@type": "WebPage", name: title, description, about: person },
    }, { label: person.affiliation.name, title: name, subtitle: profile.title }, renderCv(short));
  }

  for (const paper of publications.filter(item => item.type === "Journal article")) {
    const { schema, citation } = articleMetadata(paper, person);
    const year = paper.onlineYear ? `Online ${paper.onlineYear}  /  Issue ${paper.year}` : String(paper.year);
    await writeStaticPage(`papers/${paper.id}.html`, {
      title: `${paper.title} · ${profile.name}`, description: paper.abstract, shareTitle: paper.title, schema, citation,
    }, {
      title: paper.title, label: `${paper.tags.includes("State-of-the-art Review") ? "Review" : "Journal article"}  /  ${year}`,
      subtitle: paper.journal,
    }, renderPaper(paper.id));
  }
  const links = urls.map(url => `  <url><loc>${escapeHtml(url)}</loc></url>`).join("\n");
  await writeFile("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${links}\n</urlset>\n`);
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
