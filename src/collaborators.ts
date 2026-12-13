import type { Publication } from "./research";

export type CollaborationFilter = "Published" | Publication["type"];

type Collaborator = {
  name: string;
  works: Publication[];
  peers: Map<string, number>;
};

const cleanName = (name: string) => name.replaceAll("*", "").trim();

export function buildNetwork(papers: Publication[], owner: string, filter: CollaborationFilter = "Published") {
  const byName = new Map<string, Collaborator>();
  const seen = new Set<number>();
  const ownerName = cleanName(owner);

  for (const paper of papers) {
    if (seen.has(paper.id)) continue;
    if (filter === "Published" ? paper.type === "Under review" : paper.type !== filter) continue;

    const names = new Set(paper.authors.split(",").map(cleanName).filter(Boolean));
    if (!names.delete(ownerName) || names.size === 0) continue;
    seen.add(paper.id);

    for (const name of names) {
      let person = byName.get(name);
      if (!person) {
        person = { name, works: [], peers: new Map() };
        byName.set(name, person);
      }
      person.works.push(paper);
      for (const peer of names) {
        if (peer !== name) person.peers.set(peer, (person.peers.get(peer) ?? 0) + 1);
      }
    }
  }

  const people = [...byName.values()].sort((a, b) =>
    b.works.length - a.works.length || a.name.localeCompare(b.name, "en"));
  for (const person of people) {
    person.works.sort((a, b) => b.year - a.year || (a.sortOrder ?? a.id) - (b.sortOrder ?? b.id));
  }
  return { people, workCount: seen.size };
}
