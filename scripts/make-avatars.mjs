// Generates the six preset profile avatars in public/avatars/ (flat, professional, no external assets).
// Usage: node scripts/make-avatars.mjs
import fs from "node:fs";
import path from "node:path";

const out = path.join(process.cwd(), "public", "avatars");
fs.mkdirSync(out, { recursive: true });

const presets = [
  { id: "male-1", bg: "#E0E7FF", skin: "#F1C9A5", hair: "#2B2118", suit: "#1E293B", shirt: "#FFFFFF", tie: "#4F46E5", style: "short" },
  { id: "male-2", bg: "#DCFCE7", skin: "#C68A5E", hair: "#141414", suit: "#334155", shirt: "#E2E8F0", tie: "#0F766E", style: "fade", beard: true },
  { id: "male-3", bg: "#FEF3C7", skin: "#8D5A3B", hair: "#1C1917", suit: "#0F172A", shirt: "#FFFFFF", tie: "#B45309", style: "crop" },
  { id: "female-1", bg: "#FCE7F3", skin: "#F3CFB3", hair: "#5B3A29", suit: "#1E293B", shirt: "#FFFFFF", style: "bob" },
  { id: "female-2", bg: "#E0F2FE", skin: "#C98E66", hair: "#1F1A17", suit: "#4F46E5", shirt: "#F8FAFC", style: "long" },
  { id: "female-3", bg: "#EDE9FE", skin: "#7A4B32", hair: "#0B0B0B", suit: "#0F766E", shirt: "#FFFFFF", style: "bun" },
];

function hairBack(p) {
  if (p.style === "long") return `<path d="M34 58c0-20 11-34 26-34s26 14 26 34v34H34z" fill="${p.hair}"/>`;
  if (p.style === "bob") return `<path d="M35 60c0-21 11-34 25-34s25 13 25 34c0 8-2 14-4 18H39c-2-4-4-10-4-18z" fill="${p.hair}"/>`;
  if (p.style === "bun") return `<circle cx="60" cy="22" r="10" fill="${p.hair}"/>`;
  return "";
}
function hairFront(p) {
  switch (p.style) {
    case "short": return `<path d="M40 50c0-15 9-23 20-23s20 8 20 23c-4-6-10-9-20-9s-16 3-20 9z" fill="${p.hair}"/>`;
    case "fade": return `<path d="M41 48c1-13 9-19 19-19s18 6 19 19c-5-4-11-6-19-6s-14 2-19 6z" fill="${p.hair}"/>`;
    case "crop": return `<path d="M40 49c0-14 9-22 20-22 9 0 15 4 18 10-3 0-5 1-6 3-4-3-8-4-12-4-9 0-16 5-20 13z" fill="${p.hair}"/>`;
    case "bob": return `<path d="M39 54c1-15 10-24 21-24s20 9 21 24c-6-8-12-12-21-12-6 0-12 3-16 7z" fill="${p.hair}"/>`;
    case "long": return `<path d="M39 55c0-16 9-25 21-25s21 9 21 25c-5-9-13-13-21-13s-16 4-21 13z" fill="${p.hair}"/>`;
    case "bun": return `<path d="M40 52c0-15 9-23 20-23s20 8 20 23c-4-7-11-10-20-10s-16 3-20 10z" fill="${p.hair}"/>`;
  }
}
function svg(p) {
  const female = p.id.startsWith("female");
  const collar = female
    ? `<path d="M50 86l10 12 10-12z" fill="${p.shirt}"/>`
    : `<path d="M51 86l9 10 9-10z" fill="${p.shirt}"/><path d="M58 92h4l2 20h-8z" fill="${p.tie}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="Preset avatar ${p.id}">
  <circle cx="60" cy="60" r="60" fill="${p.bg}"/>
  <clipPath id="c"><circle cx="60" cy="60" r="60"/></clipPath>
  <g clip-path="url(#c)">
    ${hairBack(p)}
    <path d="M20 120c2-20 16-32 40-34 24 2 38 14 40 34z" fill="${p.suit}"/>
    <rect x="53" y="72" width="14" height="16" rx="5" fill="${p.skin}"/>
    ${collar}
    <ellipse cx="60" cy="56" rx="19" ry="22" fill="${p.skin}"/>
    <ellipse cx="41.5" cy="58" rx="3" ry="5" fill="${p.skin}"/><ellipse cx="78.5" cy="58" rx="3" ry="5" fill="${p.skin}"/>
    ${hairFront(p)}
    ${p.beard ? `<path d="M43 62c2 12 9 18 17 18s15-6 17-18c-3 5-9 8-17 8s-14-3-17-8z" fill="${p.hair}" opacity=".85"/>` : ""}
    <circle cx="53" cy="58" r="1.8" fill="#1F2937"/><circle cx="67" cy="58" r="1.8" fill="#1F2937"/>
    <path d="M54 67c3 2.5 9 2.5 12 0" stroke="#7C2D12" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/>
  </g>
</svg>
`;
}
for (const p of presets) fs.writeFileSync(path.join(out, `preset-${p.id}.svg`), svg(p));
console.log(`Wrote ${presets.length} avatars to ${out}`);
