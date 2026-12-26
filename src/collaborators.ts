import type { Publication } from "./research";

export type CollaborationFilter = "Published" | Publication["type"];

// Public profile links identify the person. They do not describe affiliations at publication time.
export const profiles = new Map([
  ["Oya Mercan", { institution: "University of Toronto", url: "https://civmin.utoronto.ca/home/about-us/directory/professors/oya-mercan/", alias: "UofT" }],
  ["Lin Zhao", { institution: "Tongji University", url: "https://bridge.tongji.edu.cn/5f/f6/c14928a155638/page.htm", alias: "" }],
  ["Qiusheng Li", { institution: "City University of Hong Kong", url: "https://scholars.cityu.edu.hk/en/persons/bcqsli/", alias: "CityUHK" }],
]);

export type Collaborator = {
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

// Match either name order, but keep the exact recorded spelling for grouping.
export function searchNetwork(people: Collaborator[], query: string) {
  const terms = query.toLowerCase().split(/[\s,]+/).filter(Boolean);
  const matches = people.filter(person => {
    const profile = profiles.get(person.name);
    const text = [person.name, profile?.institution, profile?.alias].join(" ").toLowerCase();
    return terms.every(term => text.includes(term));
  });
  const ids = new Set(matches.flatMap(person => person.works.map(work => work.id)));
  return { matches, workCount: ids.size };
}

// Each topic is a set of IDs produced by the publication library's own filter.
// One paper can cover more than one topic, so counts need not sum to the total.
export function sharedTopics(works: Publication[], topics: { label: string; ids: Set<number> }[]) {
  return topics.map(({ label, ids }) => ({ label, count: works.filter(work => ids.has(work.id)).length }))
    .filter(topic => topic.count > 0)
    .sort((a, b) => b.count - a.count);
}
