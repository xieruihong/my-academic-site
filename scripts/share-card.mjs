import { Resvg } from "@resvg/resvg-js";

const serif = "Georgia, Liberation Serif, DejaVu Serif, serif";
const sans = "Arial, Liberation Sans, DejaVu Sans, sans-serif";
const escape = text => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// Balance the lines before measuring the actual font on the build machine.
// Keep each title complete, including long article titles and chemical names.
function headline(text) {
  const count = Math.min(4, Math.ceil(text.length / 39));
  const words = text.split(" ");
  const lines = [];
  for (let remaining = count; remaining > 1 && words.length > 1; remaining--) {
    const length = words.join(" ").length / remaining;
    let line = words.shift();
    while (words.length > 1 && line.length + (1 + words[0].length) / 2 < length) line += " " + words.shift();
    lines.push(line);
  }
  lines.push(words.join(" "));
  const title = lines.map((line, i) =>
    `<text x="0" y="${90 + 91 * i}" font-family="${serif}" font-size="79" fill="#f8fbfa">${escape(line)}</text>`
  ).join("");
  const bounds = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="4800" height="480">${title}</svg>`).getBBox();
  if (!bounds?.width) throw new Error("Share cards need an installed serif font.");
  const scale = Math.min(1, 1060 / bounds.width, 262 / bounds.height);
  const y = 263 - (bounds.y + bounds.height / 2) * scale;
  return `<g transform="translate(68 ${y}) scale(${scale})">${title}</g>`;
}

function turbine(x, y, scale) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="#8bc4c5">
    <path d="M-3 0 L-1 -76 H1 L3 0Z"/>
    <g transform="translate(0 -76) rotate(15)">
      ${[0, 120, 240].map(angle => `<path transform="rotate(${angle})" d="M0 0 Q-5 -15 0 -50 Q4 -24 0 0Z"/>`).join("")}
      <circle r="3.5"/>
    </g>
  </g>`;
}

// Decorative coastal silhouette, drawn specifically for the preview. No
// publisher figures or third-party network requests are used during the build.
function coast() {
  const hangers = Array.from({ length: 25 }, (_, i) =>
    `M${154 + i * 20} ${568 - 81 * ((i - 12) / 12) ** 2}V581`
  ).join(" ");
  return `<circle cx="862" cy="548" r="39" fill="#f6ae79"/>
    <path fill="#17465b" d="M0 554 Q110 543 196 564 T480 566 T775 560 T1100 565 L1200 542 V635 H0Z"/>
    <g stroke="#78b7ba" fill="none">
      <path d="M0 578 Q90 559 154 487 Q394 649 634 487 Q705 555 823 578" stroke-width="3"/>
      <path d="${hangers}" stroke-width="1.6"/>
      <path d="M154 477V593 M634 477V593" stroke-width="8"/>
      <path d="M0 581H832" stroke-width="6"/>
    </g>
    ${turbine(975, 594, 0.85)}${turbine(1110, 594, 1.3)}
    <path fill="#247073" d="M0 592H1200V630H0Z"/>
    <path fill="none" stroke="#79c8bc" stroke-width="2" d="M0 607H226M278 618H422M588 606H723M778 610H914M1030 618H1200"/>
  `;
}

export function shareCard({ name, label, title, subtitle }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="1200" height="630" fill="#0c2b42"/>
    <text x="68" y="74" font-size="42" font-family="${serif}" fill="#f8fbfa">${escape(name)}</text>
    <text x="1132" y="72" text-anchor="end" font-size="24" letter-spacing="2.6" font-family="${sans}" fill="#91e0d1">${escape(label.toUpperCase())}</text>
    <path stroke="#52808e" d="M68 105H1132"/>
    ${headline(title)}
    <text x="68" y="451" font-size="28" font-family="${sans}" fill="#91e0d1">${escape(subtitle)}</text>
    ${coast()}
  </svg>`;
  return new Resvg(svg).render().asPng();
}
