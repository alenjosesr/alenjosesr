// Draws the profile's animated SVGs, in dark and light, into profile/svg/.
// Run: node profile/build.mjs   (no dependencies)
// GitHub shows SVGs as images: no scripts or web fonts, but CSS animations inside the SVG work.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'svg');
mkdirSync(out, { recursive: true });
const png = (name) => `data:image/png;base64,${readFileSync(join(here, "..", "art", `${name}.png`)).toString('base64')}`;

// The same tokens as alenjoses.com.
const THEMES = {
  dark: { bg: '#0a0c0b', surface: '#0d110f', surface2: '#121813', rule: '#26302a', ink: '#f2f5ec', text: '#d7dccf', muted: '#8f9b90', accent: '#b6ff4a', accentInk: '#b6ff4a', onAccent: '#0a0c0b', warn: '#ffb547' },
  light: { bg: '#f4f5f0', surface: '#ffffff', surface2: '#eceee6', rule: '#c8cec4', ink: '#0f1210', text: '#1d231f', muted: '#4c564e', accent: '#b6ff4a', accentInk: '#2f6b00', onAccent: '#0a0c0b', warn: '#8a5a00' },
};
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// A frame-by-frame loop: frame i shows for 1/n of the cycle.
function frames(names, cycle, cls) {
  const n = names.length;
  const css = `@keyframes ${cls}{0%{opacity:1}${(100 / n).toFixed(3)}%{opacity:0}100%{opacity:0}}
  .${cls}{opacity:0;animation:${cls} ${cycle}s step-end infinite}
  ${names.map((_, i) => `.${cls}-${i}{animation-delay:${(-cycle + (i * cycle) / n).toFixed(3)}s}`).join('\n  ')}
  @media (prefers-reduced-motion: reduce){.${cls}{animation:none}.${cls}-0{opacity:1}}`;
  // Each picture is defined once and reused, so repeated frames cost nothing.
  const defs = (w, h) => [...new Set(names)].map((nm) => `<image id="${cls}-${nm}" href="${png(nm)}" width="${w}" height="${h}"/>`).join('');
  return { css, imgs: (w, h) => `<defs>${defs(w, h)}</defs>` + names.map((nm, i) => `<use class="${cls} ${cls}-${i}" href="#${cls}-${nm}"/>`).join('') };
}

// ---------- header ----------
function header(t) {
  const W = 900, H = 300;
  const walk = frames(['running-right-0', 'running-right-1', 'running-right-2', 'running-right-3', 'running-right-4', 'running-right-5', 'running-right-6', 'running-right-7'], 0.8, 'w');
  const idle = frames(['idle-0', 'idle-0', 'idle-0', 'idle-0', 'idle-0', 'idle-2', 'idle-3', 'idle-0'], 3.2, 'i');
  const cw = 112, ch = Math.round((112 * 208) / 192);
  const catX = 744, catY = H - ch - 14;
  // Typed lines: [y, delay, duration, chars, svg content, width]
  const lines = [
    [84, 0.3, 0.6, 8, `<tspan fill="${t.accentInk}">$</tspan> whoami`, 120],
    [124, 1.1, 0.01, 1, `<tspan font-family="${SANS}" font-weight="700" font-size="30" fill="${t.ink}">Alen Joses R</tspan>`, 260],
    [158, 1.4, 1.2, 50, `<tspan fill="${t.text}">Senior AI Engineer · agentic AI · MCP · open source</tspan>`, 560],
    [206, 2.9, 0.7, 13, `<tspan fill="${t.accentInk}">$</tspan> cat now.txt`, 170],
    [238, 3.8, 1.6, 64, `<tspan fill="${t.text}">I build tools for AI agents and write about them at </tspan><tspan fill="${t.accentInk}">alenjoses.com</tspan>`, 690],
  ];
  const typed = lines.map(([y, delay, dur, n, content, w], k) => `
    <clipPath id="c${k}"><rect class="type t${k}" x="32" y="${y - 30}" width="${w}" height="40"/></clipPath>
    <text x="32" y="${y}" clip-path="url(#c${k})">${content}</text>`).join('');
  const typeCss = lines.map(([, delay, dur, n], k) => `.t${k}{animation:type ${dur}s steps(${n}) ${delay}s both}`).join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="A terminal types: whoami, Alen Joses R, Senior AI Engineer, agentic AI, MCP, open source. Then: I build tools for AI agents and write about them at alenjoses.com. An orange tabby cat walks in, sits down and says: Another tab? Ambitious.">
<style>
  text{font-family:${MONO};font-size:17px;fill:${t.ink}}
  .type{transform-box:fill-box;transform-origin:left center}
  @keyframes type{from{transform:scaleX(0)}to{transform:scaleX(1)}}
  ${typeCss}
  @keyframes blink{50%{opacity:0}}
  .cursor{animation:blink 1s step-end infinite}
  @keyframes walkin{from{transform:translateX(-${catX + cw}px)}to{transform:translateX(0)}}
  .cat{animation:walkin 4s linear .4s both}
  @keyframes hide{to{opacity:0}} @keyframes show{from{opacity:0}to{opacity:1}}
  .walking{animation:hide .01s 4.4s both} .sitting{opacity:0;animation:show .01s 4.4s both}
  @keyframes pop{0%{opacity:0;transform:translateY(6px) scale(.9)}100%{opacity:1;transform:none}}
  .bubble{transform-box:fill-box;transform-origin:bottom right;animation:pop .35s ease-out 4.9s both}
  ${walk.css}
  ${idle.css}
  @media (prefers-reduced-motion: reduce){.type,.cat,.bubble,.cursor{animation:none}.walking{display:none}.sitting{opacity:1;animation:none}}
</style>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14" fill="${t.surface}" stroke="${t.rule}" stroke-width="2"/>
<path d="M1 44 H${W - 1}" stroke="${t.rule}" stroke-width="2"/>
<circle cx="26" cy="23" r="6" fill="#ff5f57"/><circle cx="46" cy="23" r="6" fill="#febc2e"/><circle cx="66" cy="23" r="6" fill="#28c840"/>
<text x="${W / 2}" y="28" text-anchor="middle" font-size="14" fill="${t.muted}">alen@github: ~</text>
${typed}
<rect class="cursor" x="32" y="256" width="11" height="20" fill="${t.accent}"/>
<g class="cat" transform="translate(0 0)">
  <g transform="translate(${catX} ${catY})">
    <g class="walking">${walk.imgs(cw, ch)}</g>
    <g class="sitting">${idle.imgs(cw, ch)}</g>
  </g>
</g>
<g class="bubble">
  <rect x="${catX - 120}" y="${catY - 62}" width="226" height="40" rx="12" fill="${t.surface2}" stroke="${t.rule}" stroke-width="1.5"/>
  <path d="M${catX + 30} ${catY - 23} l10 14 l6 -14 z" fill="${t.surface2}" stroke="${t.rule}" stroke-width="1.5" stroke-linejoin="round"/>
  <rect x="${catX + 28}" y="${catY - 25}" width="20" height="3" fill="${t.surface2}"/>
  <text x="${catX - 7}" y="${catY - 36}" text-anchor="middle" font-size="15">Another tab? Ambitious.</text>
</g>
</svg>`;
}

// ---------- project cards ----------
function card(t, { name, meta, lines, art, label }) {
  const W = 440, H = 220;
  const body = lines.map((l, i) => `<text class="s" x="26" y="${104 + i * 22}" font-size="15" fill="${t.text}">${esc(l)}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">
<style>text{font-family:${MONO}} .s{font-family:${SANS}} ${art.css(t)}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="12" fill="${t.surface}" stroke="${t.rule}" stroke-width="2"/>
<rect x="1" y="14" width="4" height="${H - 28}" fill="${t.accent}"/>
<text class="s" x="26" y="48" font-weight="700" font-size="24" fill="${t.ink}">${esc(name)}</text>
<text x="26" y="72" font-size="13" fill="${t.accentInk}">${esc(meta)}</text>
${body}
<g transform="translate(286 0)">${art.svg(t)}</g>
</svg>`;
}

const pill = (t, x, y, w, txt, cls, stroke, fill, color) =>
  `<g class="${cls}"><rect x="${x}" y="${y}" width="${w}" height="30" rx="15" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/><text x="${x + w / 2}" y="${y + 20}" text-anchor="middle" font-size="13" fill="${color}">${txt}</text></g>`;

const ART = {
  // A changed tool is held until a person approves it.
  gateway: {
    css: () => `@keyframes held{0%,45%{opacity:1}50%,100%{opacity:0}} @keyframes ok{0%,45%{opacity:0}55%,95%{opacity:1}100%{opacity:0}}
      @keyframes tick{0%,45%{transform:scale(0)}55%,100%{transform:scale(1)}}
      .held{animation:held 5s infinite} .ok{opacity:0;animation:ok 5s infinite} .tick{transform-box:fill-box;transform-origin:center;animation:tick 5s infinite}`,
    svg: (t) => `
      <rect x="0" y="40" width="136" height="44" rx="8" fill="${t.surface2}" stroke="${t.rule}" stroke-width="1.5"/>
      <text x="68" y="60" text-anchor="middle" font-size="12" fill="${t.muted}">tool changed</text>
      <text x="68" y="76" text-anchor="middle" font-size="13" fill="${t.ink}">send_ticket</text>
      <path d="M68 88 V116" stroke="${t.rule}" stroke-width="2" stroke-dasharray="4 4"/>
      ${pill(t, 8, 120, 120, 'held for review', 'held', t.warn, 'none', t.warn)}
      ${pill(t, 8, 120, 120, 'approved', 'ok', t.accent, t.accent, t.onAccent)}
      <circle class="tick" cx="68" cy="178" r="14" fill="none" stroke="${t.accentInk}" stroke-width="2.5"/>
      <path class="tick" d="M61 178 l5 5 l9 -10" fill="none" stroke="${t.accentInk}" stroke-width="2.5" stroke-linecap="round"/>`,
  },
  // The same test, before and after the change: red, then green.
  falsifiable: {
    css: () => `@keyframes b{0%,25%{opacity:0}30%,92%{opacity:1}100%{opacity:0}} @keyframes a{0%,50%{opacity:0}55%,92%{opacity:1}100%{opacity:0}}
      @keyframes p{0%,72%{opacity:0}78%,92%{opacity:1}100%{opacity:0}}
      @keyframes run{0%{transform:translateX(0);opacity:1}60%{transform:translateX(118px);opacity:1}61%,100%{opacity:0}}
      .bf{opacity:0;animation:b 6s infinite} .af{opacity:0;animation:a 6s infinite} .pv{opacity:0;animation:p 6s infinite} .dot{animation:run 6s linear infinite}`,
    svg: (t) => `
      <text x="0" y="56" font-size="12" fill="${t.muted}">before the change</text>
      <rect x="0" y="64" width="136" height="30" rx="6" fill="${t.surface2}" stroke="${t.rule}"/>
      ${pill(t, 0, 64, 136, '✗ fails', 'bf', t.warn, t.surface2, t.warn)}
      <text x="0" y="118" font-size="12" fill="${t.muted}">after the change</text>
      <rect x="0" y="126" width="136" height="30" rx="6" fill="${t.surface2}" stroke="${t.rule}"/>
      ${pill(t, 0, 126, 136, '✓ passes', 'af', t.accent, t.surface2, t.accentInk)}
      <circle class="dot" cx="8" cy="40" r="4" fill="${t.accentInk}"/>
      <text class="pv" x="68" y="184" text-anchor="middle" font-size="15" font-weight="700" fill="${t.accentInk}">proven</text>`,
  },
  // Phone → Mac → VPN, with traffic moving.
  lend: {
    css: () => `@keyframes go{from{stroke-dashoffset:0}to{stroke-dashoffset:-24}} .flow{stroke-dasharray:6 6;animation:go .8s linear infinite}
      @keyframes ride{0%{transform:translate(0,0)}45%{transform:translate(0,58px)}100%{transform:translate(0,120px)}} .pkt{animation:ride 2.4s ease-in-out infinite}`,
    svg: (t) => `
      <rect x="10" y="26" width="34" height="56" rx="8" fill="${t.surface2}" stroke="${t.ink}" stroke-width="2"/><rect x="21" y="31" width="12" height="3" rx="1.5" fill="${t.ink}"/>
      <text x="56" y="58" font-size="13" fill="${t.ink}">phone</text>
      <path class="flow" d="M27 86 V112" stroke="${t.accentInk}" stroke-width="2.5"/>
      <rect x="0" y="116" width="54" height="34" rx="4" fill="${t.surface2}" stroke="${t.ink}" stroke-width="2"/><rect x="-6" y="150" width="66" height="5" rx="2" fill="${t.ink}"/>
      <text x="66" y="138" font-size="13" fill="${t.ink}">your Mac</text>
      <path class="flow" d="M27 158 V176" stroke="${t.accentInk}" stroke-width="2.5"/>
      <rect x="0" y="178" width="76" height="28" rx="4" fill="${t.accent}"/><text x="38" y="197" text-anchor="middle" font-size="14" font-weight="700" fill="${t.onAccent}">VPN</text>
      <circle class="pkt" cx="27" cy="54" r="5" fill="${t.accentInk}"/>`,
  },
  // The meme cat, asleep.
  meme: {
    css: () => `@keyframes breathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.015,1.04)}}
      .sleep{transform-box:fill-box;transform-origin:center bottom;animation:breathe 3s ease-in-out infinite}
      @keyframes z{0%{opacity:0;transform:translate(0,0)}20%{opacity:1}100%{opacity:0;transform:translate(14px,-34px)}}
      .z{animation:z 3s ease-out infinite} .z2{animation-delay:1s} .z3{animation-delay:2s}`,
    svg: (t) => `
      <image class="sleep" href="${png('sleep-meme')}" x="4" y="74" width="128" height="${Math.round((128 * 208) / 192)}"/>
      <text class="z" x="104" y="84" font-size="16" font-weight="700" fill="${t.muted}">z</text>
      <text class="z z2" x="112" y="80" font-size="13" font-weight="700" fill="${t.muted}">z</text>
      <text class="z z3" x="98" y="78" font-size="11" font-weight="700" fill="${t.muted}">z</text>`,
  },
};

const CARDS = [
  { file: 'mcp-gateway', name: 'mcp-gateway', meta: 'Python · Apache-2.0', art: ART.gateway, lines: ['One address for all your MCP', 'servers. A changed tool stays', 'hidden until a person', 'approves it.'], label: 'mcp-gateway: one address for all your MCP servers. A changed tool stays hidden until a person approves it.' },
  { file: 'falsifiable', name: 'falsifiable', meta: 'Python · Apache-2.0', art: ART.falsifiable, lines: ['Proves the tests your AI', 'agent wrote fail without its', 'change. Claude Code plugin', 'and CLI.'], label: 'falsifiable: proves the tests your AI agent wrote fail without its change.' },
  { file: 'lend', name: 'lend', meta: 'Python · Apache-2.0', art: ART.lend, lines: ["Your Mac's connection, VPN", 'included, on your phone.', 'Scan a code, check two', 'words.'], label: "lend: your Mac's connection, VPN included, on your phone." },
  { file: 'meme', name: 'meme', meta: 'Swift · free for personal use', art: ART.meme, lines: ['Illustrated macOS desktop', 'companions, with eye breaks', 'and focus sessions.'], label: 'meme: illustrated macOS desktop companions, with eye breaks and focus sessions.' },
];

// ---------- footer ----------
function footer(t) {
  const W = 900, H = 70;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Thanks for stopping by.">
<style>text{font-family:${MONO};font-size:16px} @keyframes blink{50%{opacity:0}} .cursor{animation:blink 1s step-end infinite}
@media (prefers-reduced-motion: reduce){.cursor{animation:none}}</style>
<text x="${W / 2 - 150}" y="40" fill="${t.muted}"><tspan fill="${t.accentInk}">$</tspan> echo "thanks for stopping by"</text>
<rect class="cursor" x="${W / 2 + 152}" y="26" width="10" height="18" fill="${t.accent}"/>
</svg>`;
}

for (const [mode, t] of Object.entries(THEMES)) {
  writeFileSync(join(out, `header-${mode}.svg`), header(t));
  writeFileSync(join(out, `footer-${mode}.svg`), footer(t));
  for (const c of CARDS) writeFileSync(join(out, `card-${c.file}-${mode}.svg`), card(t, c));
}
console.log('wrote', 2 * (2 + CARDS.length), 'SVGs to profile/svg/');
