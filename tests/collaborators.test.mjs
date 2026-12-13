import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildNetwork } from "../src/collaborators.ts";

const { profile, publications } = JSON.parse(readFileSync(new URL("../content/site-content.json", import.meta.url)));

test("published network combines journal articles, conferences and patents, with manuscripts separate", () => {
  const published = buildNetwork(publications, profile.name);
  assert.equal(published.workCount, publications.filter(p => p.type !== "Under review").length);
  assert.ok(published.people.every(p => p.name !== profile.name && !p.name.includes("*")));
  assert.ok(published.people.every(p => p.works.every(work => work.type !== "Under review")));
  for (const filter of ["Journal article", "Conference", "Patent", "Under review"]) {
    const { people, workCount } = buildNetwork(publications, profile.name, filter);
    assert.equal(workCount, publications.filter(p => p.type === filter).length);
    assert.ok(people.length > 0 && people.every(p => p.works.every(work => work.type === filter)));
  }
});

test("counts each joint work once, including peer links, and sorts without mutating inputs", () => {
  const older = { id: 1, type: "Patent", year: 2022, authors: "Alex*, Bo, Rui*, Bo*, , " };
  const recent = { id: 2, type: "Conference", year: 2025, authors: "Rui, Bo*, Alex, Zed" };
  const soloPair = { id: 3, type: "Conference", year: 2024, authors: "Rui*, Bo" };
  const review = { id: 4, type: "Under review", year: 2026, authors: "Rui, Bo, Zed" };
  const papers = [older, recent, { ...older }, soloPair, review];
  const snapshot = structuredClone(papers);
  const { people, workCount } = buildNetwork(papers, "Rui", "Published");
  assert.equal(workCount, 3);
  assert.deepEqual(people.map(p => p.name), ["Bo", "Alex", "Zed"]);
  assert.deepEqual(people[0].works, [recent, soloPair, older]);
  assert.deepEqual(people[0].peers, new Map([["Alex", 2], ["Zed", 1]]));
  assert.deepEqual(people[1].peers, new Map([["Bo", 2], ["Zed", 1]]));
  assert.equal(buildNetwork(papers, "Rui", "Conference").people[0].peers.get("Alex"), 1);
  assert.deepEqual(papers, snapshot);
});

test("requires an exact owner and keeps distinct names separate", () => {
  const papers = [
    { id: 1, type: "Patent", authors: "Rui Xie*, Zed" },
    { id: 2, type: "Patent", authors: "Rui, Kun Xu, K. Xu" },
    { id: 3, type: "Patent", authors: "Rui*, Rui" },
  ];
  assert.deepEqual(buildNetwork(papers, "Rui").people.map(p => p.name), ["K. Xu", "Kun Xu"]);
  assert.deepEqual(buildNetwork(papers, "rui"), { people: [], workCount: 0 });
  assert.deepEqual(buildNetwork(papers, "Rui Xie").people[0].peers, new Map());
});
