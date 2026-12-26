export type Publication = {
  id: number;
  year: number;
  sortOrder?: number;
  type: "Journal article" | "Under review" | "Conference" | "Patent";
  title: string;
  venue: string;
  authors: string;
  abstract: string;
  tags: string[];
  citation: string;
  doi?: string;
  journal?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  articleNumber?: string;
  onlineYear?: number;
  publisherUrl?: string;
  featured?: boolean;
  featuredOrder?: number;
  story?: {
    headline: string;
    contribution?: string;
    summary?: {
      name: string; question: string; finding: string; stat: string; note: string; caption: string;
      mobile?: { question?: string; finding?: string; caption: string; onlineMonth?: string };
    };
    question: string;
    approach: string;
    scope: string;
    figure: { pii: string; number: number; caption: string };
  };
};

export const paperPagePath = (id: number) => `/my-academic-site/papers/${id}.html`;
export const selectedPapers = (papers: Publication[]) => papers.filter(paper => paper.featured && paper.type === "Journal article").sort((a, b) => (a.featuredOrder ?? 999) - (b.featuredOrder ?? 999));

export const topics = [
  { id: "wind", label: "Wind engineering", matches: /wind|vortex|buffeting|flutter|aerodynamic|shear flow|\bVIV\b/i },
  { id: "nonlinear", label: "Nonlinear control", matches: /nonlinear|\bNESI\b/i },
  { id: "energy", label: "Energy harvesting", matches: /energy harvesting/i },
  { id: "impact", label: "Impact & protection", matches: /impact|rockfall|collision|crushing|protection|protective|interception|crashworthiness/i },
] as const;

export type Filters = { query: string; type: string; year: string; topic: string };
export const emptyFilters: Filters = { query: "", type: "All", year: "All", topic: "All" };
const typeOrder: Record<Publication["type"], number> = { "Journal article": 0, "Under review": 1, Conference: 2, Patent: 3 };

export function authorRole(paper: Publication): string {
  const authors = paper.authors.split(/,\s*/);
  const first = authors[0]?.replace("*", "") === "Ruihong Xie";
  const corresponding = authors.includes("Ruihong Xie*");
  if (first && corresponding) return "First & corresponding author";
  return first ? "First author" : corresponding ? "Corresponding author" : "Co-author";
}

export function fullCitation(paper: Publication): string {
  const citation = paper.citation.trim();
  if (!paper.doi || citation.toLowerCase().includes(paper.doi.toLowerCase())) return citation;
  return citation + " https://doi.org/" + paper.doi;
}

// Canonicalise both queries and indexed text. Short acronyms match whole words.
const aliases = [
  [/\b(?:nesis?|nonlinear energy sink inerters?)\b/gi, "nonlinear energy sink inerter"],
  [/\b(?:nes|nonlinear energy sinks?)\b/gi, "nonlinear energy sink"],
  [/\b(?:vivs?|vortex induced vibrations?)\b/gi, "vortex induced vibration"],
  [/\b(?:rths|real time hybrid (?:simulation|testing|tests?))\b/gi, "real time hybrid simulation"],
  [/\b(?:tmdi|tuned mass damper inerters?)\b/gi, "tuned mass damper inerter"],
  [/\b(?:jweia|journal of wind engineering and industrial aerodynamics)\b/gi, "journal of wind engineering and industrial aerodynamics"],
] as const;

function clean(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(/[‐‑‒–—−-]/g, " ").replace(/\s+/g, " ").trim();
}
function canonical(text: string) {
  return aliases.reduce<string>((s,[pattern,words]) => s.replace(pattern, words), clean(text));
}
function cleanQuery(query: string) {
  return query.trim().replace(/^(?:(?:https?:\/\/)?(?:dx\.)?doi\.org\/|doi:\s*)/i, "").replace(/^(10\.\d{4,9}\/[^\s?#]+)[?#].*$/, "$1");
}

export function searchFragments(value: string, query: string): Array<{text: string; hit: boolean}> {
  const needles = clean(cleanQuery(query)).split(" ").filter(x=>x.length>1);
  if (!needles.length) return [{text:value,hit:false}];
  const alternatives = aliases.filter(([,words])=>canonical(query).includes(words)).map(([re])=>re.source);
  const escape = (word:string) => word.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
  const re = new RegExp([...alternatives,...needles.sort((a,b)=>b.length-a.length).map(escape)].join("|").replaceAll(" ", "[-‐‑‒–—−\\s]+"), "gi");
  const parts = [];
  let start=0;
  for (const match of value.matchAll(re)) {
    if (match.index > start) parts.push({text:value.slice(start,match.index), hit:false});
    parts.push({text:match[0], hit:true});
    start=match.index+match[0].length;
  }
  if (start<value.length) parts.push({text:value.slice(start),hit:false});
  return parts;
}

export function filterPublications(papers: Publication[], filters: Filters): Publication[] {
  const query = cleanQuery(filters.query);
  const isDoi = /^10\.\d{4,9}\//i.test(query);
  let remaining = canonical(query);
  const words: string[] = [];
  // A device name must be a phrase. A paper mentioning NES and inerters
  // independently is not necessarily about a combined NESI.
  for (const [,phrase] of aliases) {
    if (!remaining.includes(phrase)) continue;
    words.push(phrase);
    remaining = remaining.replaceAll(phrase, " ");
  }
  words.push(...remaining.split(" ").filter(Boolean));
  const topic = topics.find(item => item.id === filters.topic);
  return papers.filter(paper => {
    const story = paper.story;
    const haystack = canonical([paper.title, paper.venue, paper.authors, paper.year, paper.onlineYear, paper.doi,
      paper.abstract, story?.headline, story?.question, story?.approach, story?.scope, story?.summary?.question, story?.summary?.finding, story?.summary?.stat, story?.figure.caption, ...paper.tags].join(" "));
    return (filters.type === "All" || paper.type === filters.type)
      && (filters.year === "All" || String(paper.year) === filters.year)
      && (!topic || topic.matches.test([paper.title, ...paper.tags].join(" ")))
      && (isDoi ? paper.doi?.toLowerCase() === query.toLowerCase() : words.every(word => haystack.includes(word)));
  }).sort((a, b) => typeOrder[a.type] - typeOrder[b.type] || b.year - a.year || (a.sortOrder ?? a.id) - (b.sortOrder ?? b.id));
}

function tex(value: string): string {
  return value.replace(/[\\{}&%$#_^~]/g, character => ({
    "\\": "\\textbackslash{}", "{": "\\{", "}": "\\}", "&": "\\&", "%": "\\%", "$": "\\$", "#": "\\#", "_": "\\_", "^": "\\textasciicircum{}", "~": "\\textasciitilde{}",
  })[character]!);
}

export function toBibTeX(paper: Publication): string {
  const kind = paper.type === "Journal article" ? "article" : paper.type === "Under review" ? "unpublished" : "misc";
  const fields: Record<string, string> = {
    title: `{${tex(paper.title)}}`,
    author: paper.authors.split(/,\s*/).map(author => tex(author.replace(/\*/g, "").trim())).join(" and "),
    year: String(paper.year),
  };
  if (kind === "article") {
    fields.journal = tex(paper.journal ?? paper.venue.split(/[·,]/)[0].trim());
    if (paper.volume) fields.volume = tex(paper.volume);
    if (paper.issue) fields.number = tex(paper.issue);
    if (paper.pages) fields.pages = tex(paper.pages.replace(/[–—]/g, "--"));
    if (paper.articleNumber) fields.eid = tex(paper.articleNumber);
    if (!paper.journal && paper.venue.includes(",")) fields.note = tex(paper.venue.slice(paper.venue.indexOf(",")+1).trim());
  } else {
    fields.note = tex(paper.venue);
  }
  if (paper.doi) {
    fields.doi = tex(paper.doi);
    fields.url = tex(`https://doi.org/${paper.doi}`);
  }
  return `@${kind}{Xie${paper.year}_${paper.id},\n${Object.entries(fields).map(([key, value]) => `  ${key} = {${value}}`).join(",\n")}\n}`;
}

export function downloadText(text: string, filename: string, mime = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function scrollToId(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
}
