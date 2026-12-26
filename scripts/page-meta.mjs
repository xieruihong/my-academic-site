export const siteUrl = "https://xieruihong.github.io/my-academic-site/";
export const escapeHtml = value => String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function researcher({ profile, links }) {
  const [jobTitle, organisation] = profile.affiliation.split(" · ");
  return {
    "@type": "Person", "@id": siteUrl + "#researcher", name: profile.name,
    url: siteUrl, image: siteUrl + "ruihong-xie-portrait.jpg", jobTitle,
    email: `mailto:${profile.email}`, sameAs: [links.orcid, links.scholar, links.researchGate].filter(Boolean),
    affiliation: { "@type": "Organization", name: organisation },
  };
}

export function articleMetadata(paper, person) {
  if (paper.type !== "Journal article" || !paper.doi || !paper.journal) throw new Error(`Missing published journal record for paper ${paper.id}`);
  const names = paper.authors.split(/,\s*/).map(name => name.replaceAll("*", "").trim());
  const [start, end] = paper.pages?.split(/\s*(?:–|—|-{1,2})\s*/) ?? [];
  const year = String(paper.year);
  // Only use the precision given in the citation. Article numbers and page
  // ranges are distinct identifiers, even when both look like numbers.
  const citation = [
    ["title", paper.title], ...names.map(name => ["author", name]),
    ["publication_date", year], ["online_date", paper.onlineYear],
    ["journal_title", paper.journal], ["volume", paper.volume], ["issue", paper.issue],
    ["firstpage", start], ["lastpage", end], ["article_number", paper.articleNumber], ["doi", paper.doi],
  ].filter(([, value]) => value).map(([key, value]) => [`citation_${key}`, value]);

  let journal = { "@type": "Periodical", name: paper.journal };
  if (paper.volume) journal = { "@type": "PublicationVolume", volumeNumber: paper.volume, isPartOf: journal };
  if (paper.issue) journal = { "@type": "PublicationIssue", issueNumber: paper.issue, isPartOf: journal };
  const doiUrl = `https://doi.org/${paper.doi}`;
  const schema = {
    "@type": "ScholarlyArticle", headline: paper.title, description: paper.abstract, datePublished: year,
    author: names.map(name => name === person.name
      ? { "@type": "Person", "@id": person["@id"], name, sameAs: person.sameAs }
      : { "@type": "Person", name }),
    keywords: paper.tags, sameAs: doiUrl, isPartOf: journal,
    identifier: paper.articleNumber ? [doiUrl, { "@type": "PropertyValue", name: "Article number", value: paper.articleNumber }] : doiUrl,
    pagination: paper.pages, pageStart: start, pageEnd: end,
  };
  return { schema, citation };
}

// The development template still supplies a complete default head. Replace
// only page metadata in production, preserving Vite's scripts and styles.
export function renderPage(template, { url, title, description, image, imageAlt, schema, citation = [], shareTitle = title, shareDescription = description }, body) {
  const head = [
    `<title>${escapeHtml(title)}</title>`, `<link rel="canonical" href="${escapeHtml(url)}" />`,
    ...[
      ["description", description], ["og:locale", "en_GB"], ["og:type", schema["@type"] === "ScholarlyArticle" ? "article" : "website"],
      ["og:title", shareTitle], ["og:description", shareDescription], ["og:url", url],
      ["og:image", image], ["og:image:type", "image/png"], ["og:image:width", "1200"], ["og:image:height", "630"],
      ["og:image:alt", imageAlt], ["twitter:card", "summary_large_image"], ["twitter:title", shareTitle],
      ["twitter:description", shareDescription], ["twitter:image", image], ["twitter:image:alt", imageAlt],
      ...citation,
    ].map(([key, value]) => `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${escapeHtml(value)}" />`),
    `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", url, image, ...schema }).replaceAll("<", "\\u003c")}</script>`,
  ];
  return template
    .replace(/\s*<title>.*?<\/title>/, "")
    .replace(/\s*<link rel="canonical"[^>]*>/g, "")
    .replace(/\s*<meta (?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g, "")
    .replace("</head>", () => `  ${head.join("\n    ")}\n  </head>`)
    .replace("<!--app-html-->", () => body);
}
