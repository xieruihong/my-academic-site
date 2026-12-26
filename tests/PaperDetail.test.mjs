import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

test("the four selected articles have distinct, source-grounded overview pages", async (context) => {
  const server = await createServer({
    root: fileURLToPath(new URL("../", import.meta.url)),
    configFile: false,
    plugins: [react()],
    server: { middlewareMode: true, watch: null, hmr: false, ws: false },
    appType: "custom",
    logLevel: "silent",
  });
  context.after(() => server.close());
  const { renderPaper } = await server.ssrLoadModule("/src/entry-server.tsx");
  const titles = [
    "A state-of-the-art review on wind-induced vibration mitigation of bridges using passive mechanical control strategies",
    "Vortex-induced vibration mitigation in long-span bridges using a nonlinear energy sink inerter: Theoretical framework and application",
    "Experimental investigation of vortex-induced vibration mitigation of a long-span bridge with nonlinear energy sink inerter using real-time hybrid simulation",
    "Enhancement of wind resistance in long-span bridges against buffeting and flutter using nonlinear energy sink inerters",
  ];
  for (const [index, id] of [21, 6, 2, 1].entries()) {
    const html = renderPaper(id);
    assert.ok(html.includes(titles[index]));
    assert.ok(html.includes("Research question") && html.includes("Approach") && html.includes("Scope"));
    assert.ok(html.includes("Research summary"));
    assert.ok(html.includes("My contribution") && html.includes("Author contributions on ScienceDirect"));
    assert.ok(html.includes("doi.org/10."));
    const [pii, n] = [["S0141029626021486",1], ["S0167610525001898",19], ["S0141029626004426",3], ["S0167610526001248",1]][index];
    assert.ok(html.includes(`research-figure-${id}`));
    assert.ok(html.includes(`https://ars.els-cdn.com/content/image/1-s2.0-${pii}-gr${n}.jpg`));
    assert.ok(html.includes(`https://www.sciencedirect.com/science/article/pii/${pii}#fig${n}`));
    assert.ok(html.includes('aria-haspopup="dialog"'));
    assert.ok(!/Under review|CACAIE-D-26-01241/.test(html));
  }
  assert.ok(renderPaper(21).includes("S0141029626021486"), "review links to the owner's publisher record");
  assert.ok(renderPaper(2).includes("best case") && renderPaper(2).includes("99%"));
  assert.ok(renderPaper(1).includes("25–40%") && renderPaper(1).includes("26.5%"));
  assert.ok(renderPaper(21).includes("Corresponding author") && renderPaper(21).includes("Online 2026 · 2027 issue"));
  assert.ok(renderPaper(2).includes("First author"));

  const content = JSON.parse(await readFile(new URL("../content/site-content.json", import.meta.url), "utf8"));
  for (const paper of content.publications) {
    const html = renderPaper(paper.id);
    if (paper.type !== "Journal article") {
      assert.ok(html.includes("Research overview unavailable"));
      continue;
    }
    assert.ok(html.includes(`href="https://doi.org/${paper.doi}"`));
    assert.ok(html.includes("Copy citation") && html.includes("Download BibTeX"));
    assert.equal(html.includes("Highlights"), Boolean(paper.featured));
    if (!paper.featured) assert.ok(!html.includes("Representative research visual"));
  }
  assert.ok(renderPaper(999).includes("Research overview unavailable"));
});
