import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

test("short and full CVs share the profile, with different publication and honour selections", async context => {
  const server = await createServer({
    root: fileURLToPath(new URL("../", import.meta.url)),
    configFile: false,
    plugins: [react()],
    server: { middlewareMode: true, watch: null, hmr: false, ws: false },
    appType: "custom",
    logLevel: "silent",
  });
  context.after(() => server.close());
  const { default: Cv } = await server.ssrLoadModule("/src/Cv.tsx");
  const data = JSON.parse(readFileSync(new URL("../content/site-content.json", import.meta.url), "utf8"));
  const full = renderToStaticMarkup(createElement(Cv));
  const short = renderToStaticMarkup(createElement(Cv, { short: true }));
  for (const html of [full, short]) {
    assert.ok(html.includes(data.profile.name));
    assert.ok(html.includes(data.profile.statement));
    assert.ok(html.includes(`mailto:${data.profile.email}`));
    assert.ok(html.includes("Print / Save as PDF"));
    assert.ok(html.includes("Principal Investigator"));
    assert.ok(html.includes("First Prize for Outstanding Paper"));
    assert.ok(html.includes("Corresponding author"));
    assert.ok(html.includes("First author"));
  }
  assert.ok(full.includes('href="./short-cv.html"'));
  assert.ok(short.includes('href="./cv.html"'));
  assert.ok(full.includes("* Corresponding author"));
  assert.ok(!short.includes("Under review"));
  assert.equal((full.match(/class="cv-record"/g) || []).length, data.publications.length);
  const journalIds = data.publications.filter(paper => paper.type === "Journal article" && paper.doi).map(paper => paper.id);
  const linkedIds = [...full.matchAll(/href="\/my-academic-site\/papers\/(\d+)\.html"/g)].map(match => Number(match[1]));
  assert.deepEqual(new Set(linkedIds), new Set(journalIds));
  const highlighted = data.publications.filter(paper => paper.featured).sort((a, b) => a.featuredOrder - b.featuredOrder);
  assert.equal((short.match(/class="cv-record"/g) || []).length, highlighted.length);
  assert.deepEqual([...short.matchAll(/href="https:\/\/doi\.org\/([^"]+)"/g)].map(match => match[1]), highlighted.map(paper => paper.doi));
  const countHonours = html => html.split('class="cv-awards">')[1].split("</ul>")[0].match(/<li>/g).length;
  assert.equal(countHonours(full), data.awards.length);
  assert.ok(countHonours(short) < data.awards.length);
});
