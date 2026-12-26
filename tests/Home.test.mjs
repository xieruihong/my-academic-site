import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

test("homepage keeps section order and shares the updated profile with the CV", async (context) => {
  const server = await createServer({
    root: fileURLToPath(new URL("../", import.meta.url)),
    configFile: false,
    plugins: [react()],
    server: { middlewareMode: true, watch: null, hmr: false, ws: false },
    appType: "custom",
    logLevel: "silent",
  });
  context.after(() => server.close());
  const { render, renderCv } = await server.ssrLoadModule("/src/entry-server.tsx");
  const html = render();
  const sections = [...html.matchAll(/<section id="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(sections, ["top", "about", "selected", "research", "publications", "funding", "collaborators", "experience", "news"]);
  const liveFeed = html.indexOf("Latest research &amp; citations");
  const selected = html.indexOf('<section id="selected"');
  assert.ok(liveFeed > html.indexOf('<section id="news"'));
  assert.ok(html.indexOf("Selected research") > selected);
  const selectedSection = html.slice(selected, html.indexOf("</section>", selected));
  assert.ok(selectedSection.includes('class="section selected-section" aria-label="Selected publications"'));
  assert.equal((selectedSection.match(/class="selected-panel"/g) || []).length, 1);
  assert.equal((selectedSection.match(/class="selected-paper"/g) || []).length, 4, "One inset panel contains all featured papers");
  assert.equal((html.match(/class="selected-paper"/g) || []).length, 4);
  assert.ok(html.includes('href="#selected"'), "Hero still links to featured research");
  assert.ok(html.includes('href="#publications"'), "Full-library links remain valid");
  const library = html.slice(html.indexOf('<section id="publications"'));
  assert.ok(library.indexOf('id="paper-21"') < library.indexOf('id="paper-1"'), "published review leads the journal list");
  assert.ok(html.includes('href="#current"') && html.includes('href="#funding"'));
  assert.ok(html.includes('aria-label="Pause landscape animation"'));
  const coast = html.slice(html.indexOf('<svg class="coast"'), html.indexOf('class="scene-target'));
  assert.equal((coast.match(/class="pylon"/g) ?? []).length, 2, "Both towers render in the static landscape");
  assert.equal((coast.match(/class="conductor"/g) ?? []).length, 14, "Two spans each have six conductors and a shield wire");
  assert.ok(coast.includes('class="rotor"') && coast.includes('url(#cable-steel)'));
  assert.ok(html.includes('href="./short-cv.html"'));
  assert.equal((selectedSection.match(/role="tabpanel"/g)||[]).length,4);
  assert.equal((selectedSection.match(/aria-selected="true"/g)||[]).length,1);
  const cv = renderCv();
  for (const [section, text] of [
    ["intro", html.match(/<p class="hero-statement">([^<]*)<\/p>/)?.[1]],
    ["current research", html.slice(html.indexOf('id="current"'), html.indexOf('class="agenda-head"'))],
  ]) {
    for (const subject of ["bridges", "transmission lines", "floating offshore wind turbines"]) {
      assert.ok(text?.includes(subject), `${section} includes ${subject}`);
    }
  }
  assert.ok(cv.indexOf("A state-of-the-art review on wind-induced vibration mitigation") < cv.indexOf("Enhancement of wind resistance in long-span bridges"), "published review leads the CV journal list");
  for (const [name, page] of [["homepage", html], ["CV", renderCv()]]) {
    assert.ok(page.includes("Postdoctoral Researcher") && page.includes("From Dec 2026"), `${name} shows the role and start date`);
    assert.ok(!/incoming|upcoming|forthcoming|will undertake|planned|expected/i.test(page), `${name} has no future-status qualifiers`);
    assert.ok(page.includes("City University of Hong Kong") && page.includes("Dec 2026"));
    assert.ok(page.includes("Prof. Qiusheng Li") && page.includes("floating offshore wind turbines"));
    assert.ok(page.includes("Wind-sensitive Structures"));
    const contacts = [...page.matchAll(/href="mailto:([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual([...new Set(contacts)], ["ruihoxie@cityu.edu.hk", "ruihongxie33@gmail.com"]);
    assert.ok(!page.includes("@tongji.edu.cn"));
    assert.ok(page.includes("31 Jul 2025"), `${name} shows the corrected award date`);
    assert.ok(page.includes("A state-of-the-art review on wind-induced vibration mitigation of bridges using passive mechanical control strategies"), `${name} shows the published review`);
    assert.ok(page.includes("Nonlinear energy sink-based synergistic strategy for wind-induced vibration mitigation and energy harvesting in a long-span bridge"), `${name} shows the new manuscript`);
    assert.ok(!page.includes("CACAIE-D-26-01241"), `${name} does not disclose the manuscript tracking number`);
    assert.ok(page.includes("University of Toronto") && page.includes("Feb 2025 — Aug 2026"), "Historical visiting research is preserved");
    assert.ok(!page.includes("mail.utoronto.ca") && !page.includes("Bridge Wind Engineering &amp; Vibration Control"));
    assert.ok(!/\p{Script=Han}/u.test(page), `${name} remains English`);
  }
  assert.ok(!renderCv().includes("Accepted papers"), "CV keeps the review within Journal articles");
  assert.ok(html.includes("07.31") && !html.includes("07.01"));
  assert.ok(renderCv().replace(/<!--.*?-->/g, "").includes("Updated December 2026"));
});
