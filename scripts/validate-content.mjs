import { readFile } from "node:fs/promises";

const content = JSON.parse(await readFile(new URL("../content/site-content.json", import.meta.url), "utf8"));
const errors = [];
const required = (value, path) => {
  if (typeof value !== "string" || !value.trim()) errors.push(`${path} must be non-empty text`);
};

for (const field of ["name", "title", "affiliation", "email", "statement", "doctoralResearch", "currentResearch", "researchIntro", "updated"]) required(content.profile?.[field], `profile.${field}`);
for (const field of ["before", "emphasis", "after"]) required(content.profile?.aboutLead?.[field], `profile.aboutLead.${field}`);
for (const field of ["title", "description", "shareTitle", "shareDescription"]) required(content.metadata?.[field], `metadata.${field}`);
for (const field of ["email", "emailSecondary"]) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(content.profile?.[field] ?? "")) errors.push(`profile.${field} is invalid`);
}
if (content.profile.email === content.profile.emailSecondary) errors.push("Contact addresses must be distinct");
if (!content.metadata?.title?.includes(content.profile?.name)) errors.push("metadata.title must include the profile name");

const ids = new Set();
const orders = new Set();
let featuredCount = 0;
for (const paper of content.publications ?? []) {
  const path = `publication ${paper.id ?? "?"}`;
  if (!Number.isSafeInteger(paper.id) || ids.has(paper.id)) errors.push(`${path}: id must be a unique integer`);
  ids.add(paper.id);
  if (!Number.isSafeInteger(paper.year) || paper.year < 1900) errors.push(`${path}: year must be a valid year`);
  if (!["Journal article", "Under review", "Conference", "Patent"].includes(paper.type)) errors.push(`${path}: unknown type`);
  for (const field of ["title", "venue", "authors", "abstract", "citation"]) required(paper[field], `${path}.${field}`);
  if (!Array.isArray(paper.tags)) errors.push(`${path}: tags must be a list`);
  if (paper.doi && !/^10\.\d{4,9}\/[\S]+$/.test(paper.doi)) errors.push(`${path}: DOI format is invalid`);
  if (paper.publisherUrl && !/^https:\/\//.test(paper.publisherUrl)) errors.push(`${path}: publisherUrl must be an HTTPS link`);
  if (paper.type === "Under review" && !/under review/i.test(paper.venue)) errors.push(`${path}: under-review venue must disclose the status`);
  if (paper.tags?.includes("Accepted") && !/accepted/i.test(paper.venue)) errors.push(`${path}: accepted status is inconsistent`);
  if (paper.featured) {
    featuredCount++;
    if (paper.type !== "Journal article" || !paper.doi) errors.push(`${path}: featured work must be a published journal article with DOI`);
    if (!Number.isSafeInteger(paper.featuredOrder) || paper.featuredOrder < 1 || orders.has(paper.featuredOrder)) errors.push(`${path}: featuredOrder must be a unique positive integer`);
    orders.add(paper.featuredOrder);
    for (const field of ["headline", "question", "approach", "scope"]) required(paper.story?.[field], `${path}.story.${field}`);
    if (paper.story?.summary) {
      for (const field of ["name", "question", "finding", "stat", "note", "caption"]) {
        required(paper.story.summary[field], `${path}.story.summary.${field}`);
      }
    }
    const figure = paper.story?.figure;
    required(figure?.caption, `${path}.story.figure.caption`);
    if (!/^S\d{16}$/.test(figure?.pii) || !Number.isSafeInteger(figure?.number) || figure.number < 1) errors.push(`${path}: invalid publisher figure`);
    if (paper.publisherUrl && !paper.publisherUrl.endsWith(figure?.pii)) errors.push(`${path}: wrong article identifier`);
  } else if (paper.story) {
    errors.push(`${path}: story is reserved for featured published work`);
  }
}
if (featuredCount !== 4) errors.push(`Expected exactly four featured works; found ${featuredCount}`);
if (featuredCount === 4 && [...orders].sort((a, b) => a - b).join(",") !== "1,2,3,4") errors.push("featuredOrder must be 1, 2, 3, 4");

for (const [index, update] of (content.updates ?? []).entries()) {
  if (!/^\d{2}\.\d{2}$/.test(update.date) || !/^\d{4}$/.test(update.year)) errors.push(`updates[${index}] must have MM.DD and YYYY`);
  required(update.text, `updates[${index}].text`);
}

if (errors.length) {
  console.error(`Content validation failed:\n${errors.map(error => `- ${error}`).join("\n")}`);
  process.exitCode = 1;
} else {
  console.log(`Content validated: ${content.publications.length} outputs, ${featuredCount} featured papers, ${content.updates.length} updates.`);
}
