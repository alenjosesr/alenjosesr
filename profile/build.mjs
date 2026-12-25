// Draws the profile's animated SVGs (v2, "Control Room", after alenjoses.com), in dark and light, into profile/svg/.
// Run: node profile/build.mjs   (no dependencies). v1 is kept in profile/v1/.
// GitHub shows SVGs as images: no scripts, but CSS animations and embedded fonts work.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'svg');
mkdirSync(out, { recursive: true });
const b64 = (p) => readFileSync(join(here, p)).toString('base64');
const png = (name) => `data:image/png;base64,${b64(`art/${name}.png`)}`;

// The site's own fonts (OFL, see profile/fonts/), embedded so the SVGs look the same everywhere.
const FONT = {
  display: `@font-face{font-family:'Archivo';font-weight:800;src:url(data:font/woff2;base64,${b64('fonts/archivo-latin-800-normal.woff2')}) format('woff2')}`,
  mono: `@font-face{font-family:'JB';src:url(data:font/woff2;base64,${b64('fonts/jetbrains-mono-latin-400-normal.woff2')}) format('woff2')}`,
  body: `@font-face{font-family:'Inter';src:url(data:font/woff2;base64,${b64('fonts/inter-latin-400-normal.woff2')}) format('woff2')}`,
};
const fonts = (...k) => k.map((x) => FONT[x]).join('\n');
const DISPLAY = "'Archivo', 'Helvetica Neue', Arial, sans-serif";
const MONO = "'JB', ui-monospace, SFMono-Regular, Menlo, monospace";
const BODY = "'Inter', -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

// The same tokens as alenjoses.com.
const THEMES = {
  dark: { bg: '#0a0c0b', surface: '#0d110f', surface2: '#121813', rule: '#26302a', grid: '#161c18', ink: '#f2f5ec', text: '#d7dccf', muted: '#8f9b90', accent: '#b6ff4a', accentInk: '#b6ff4a', onAccent: '#0a0c0b', warn: '#ffb547', glow: 0.09 },
  light: { bg: '#f4f5f0', surface: '#ffffff', surface2: '#eceee6', rule: '#c8cec4', grid: '#e4e7de', ink: '#0f1210', text: '#1d231f', muted: '#4c564e', accent: '#b6ff4a', accentInk: '#2f6b00', onAccent: '#0a0c0b', warn: '#8a5a00', glow: 0.35 },
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const STILL = '@media (prefers-reduced-motion: reduce){*{animation:none!important}}';

// A frame-by-frame loop: frame i shows for 1/n of the cycle. Each picture is stored once.
function frames(names, cycle, cls) {
  const n = names.length;
  const css = `@keyframes ${cls}{0%{opacity:1}${(100 / n).toFixed(3)}%{opacity:0}100%{opacity:0}}
  .${cls}{opacity:0;animation:${cls} ${cycle}s step-end infinite}
  ${names.map((_, i) => `.${cls}-${i}{animation-delay:${(-cycle + (i * cycle) / n).toFixed(3)}s}`).join('\n  ')}`;
  const defs = (w, h) => [...new Set(names)].map((nm) => `<image id="${cls}-${nm}" href="${png(nm)}" width="${w}" height="${h}"/>`).join('');
  return { css, imgs: (w, h) => `<defs>${defs(w, h)}</defs>` + names.map((nm, i) => `<use class="${cls} ${cls}-${i}" href="#${cls}-${nm}"/>`).join('') };
}

// The site's background: a faint grid, a lime glow and a slow scan line.
const backdrop = (t, W, H, id) => `
<defs>
  <pattern id="${id}g" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="${t.grid}" stroke-width="1"/></pattern>
  <radialGradient id="${id}r" cx="0.15" cy="0.1" r="0.7"><stop offset="0" stop-color="${t.accent}" stop-opacity="${t.glow}"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient>
  <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.accent}" stop-opacity="0"/><stop offset=".5" stop-color="${t.accent}" stop-opacity="${t.glow * 0.6}"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></linearGradient>
  <clipPath id="${id}c"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14"/></clipPath>
</defs>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14" fill="${t.bg}"/>
<g clip-path="url(#${id}c)">
  <rect width="${W}" height="${H}" fill="url(#${id}g)"/>
  <rect width="${W}" height="${H}" fill="url(#${id}r)"/>
  <rect class="scan" y="-140" width="${W}" height="140" fill="url(#${id}s)"/>
</g>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="14" fill="none" stroke="${t.rule}" stroke-width="2"/>`;
const scanCss = (H) => `@keyframes scan{from{transform:translateY(0)}to{transform:translateY(${H + 140}px)}} .scan{animation:scan 7s linear infinite}`;

// ---------- hero ----------
function hero(t) {
  const W = 1000, H = 560;
  const walk = frames(['running-right-0', 'running-right-1', 'running-right-2', 'running-right-3', 'running-right-4', 'running-right-5', 'running-right-6', 'running-right-7'], 0.8, 'w');
  const idle = frames(['idle-0', 'idle-0', 'idle-0', 'idle-0', 'idle-0', 'idle-2', 'idle-3', 'idle-0'], 3.2, 'i');
  const cw = 120, ch = Math.round((cw * 208) / 192);
  const catX = 836, catY = H - ch - 18;

  // agent.run: the log plays out, holds, and starts again, like the site's.
  const C = 13; // seconds per loop
  const log = [
    [0.6, '00:00.00', 'plan', 'build my GitHub profile', t.text],
    [1.4, '00:00.61', 'tool', 'draw the control room', t.text],
    [2.2, '00:01.48', 'tool', 'invite the cat', t.text],
    [3.1, '00:02.30', 'eval', 'cat asleep on the keyboard', t.warn],
    [4.0, '00:03.12', 'tool', 'offer treats, retry', t.text],
    [5.0, '00:04.05', 'eval', 'all checks passed', t.accentInk],
    [5.8, '00:04.70', 'done', 'shipped', t.accentInk],
  ];
  const px = 556, py = 112, pw = 404, ph = 262;
  const logCss = log.map(([at], k) => {
    const p = ((at / C) * 100).toFixed(2), q = ((at / C) * 100 + 1.5).toFixed(2);
    return `@keyframes l${k}{0%,${p}%{opacity:0;transform:translateX(-8px)}${q}%,93%{opacity:1;transform:none}97%,100%{opacity:0}} .l${k}{animation:l${k} ${C}s ease-out infinite}`;
  }).join('\n  ');
  const logRows = log.map(([, ts, kind, msg, color], k) => `
    <g class="l${k}"><text x="${px + 18}" y="${py + 68 + k * 26}" class="m" font-size="13" fill="${t.muted}">${ts}</text>
    <text x="${px + 112}" y="${py + 68 + k * 26}" class="m" font-size="13" fill="${kind === 'eval' || kind === 'done' ? color : t.muted}">${kind}</text>
    <text x="${px + 172}" y="${py + 68 + k * 26}" class="m" font-size="13" fill="${color}">${esc(msg)}</text></g>`).join('');

  const head = ['Agentic AI,', 'shipped to', 'production.'];
  const para = ['I build agent platforms, MCP registries, evaluation', 'harnesses and guardrails, and I care about the part', 'after the demo: making agents reliable in production.'];

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Alen Joses R, senior AI engineer. Agentic AI, shipped to production. I build agent platforms, MCP registries, evaluation harnesses and guardrails. A log plays: build my GitHub profile, invite the cat, cat asleep on the keyboard, all checks passed, shipped. An orange tabby cat walks in, sits down and says: Another tab? Ambitious.">
<style>
  ${fonts('display', 'mono')}
  .m{font-family:${MONO}} .d{font-family:${DISPLAY};font-weight:800;letter-spacing:-1.5px}
  ${scanCss(H)}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:.25}} .pulse{animation:pulse 1.6s ease-in-out infinite}
  @keyframes rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
  .h0{animation:rise .6s ease-out .2s both} .h1{animation:rise .6s ease-out .4s both} .h2{animation:rise .6s ease-out .6s both}
  .fade{animation:rise .7s ease-out 1s both} .fade2{animation:rise .7s ease-out 1.3s both} .panel{animation:rise .7s ease-out .5s both}
  @keyframes under{from{transform:scaleX(0)}to{transform:scaleX(1)}} .under{transform-box:fill-box;transform-origin:left;animation:under .8s ease-out 1.1s both}
  ${logCss}
  @keyframes walkin{from{transform:translateX(-${catX + cw}px)}to{transform:translateX(0)}} .cat{animation:walkin 4.2s linear 1.4s both}
  @keyframes hide{to{opacity:0}} @keyframes show{from{opacity:0}to{opacity:1}}
  .walking{animation:hide .01s 5.6s both} .sitting{opacity:0;animation:show .01s 5.6s both}
  @keyframes pop{0%{opacity:0;transform:translateY(6px) scale(.9)}100%{opacity:1;transform:none}}
  .bubble{transform-box:fill-box;transform-origin:bottom right;animation:pop .35s ease-out 6s both}
  @keyframes blink{50%{opacity:0}} .cursor{animation:blink 1s step-end infinite}
  ${walk.css}
  ${idle.css}
  @media (prefers-reduced-motion: reduce){*{animation:none!important}.walking{display:none}.sitting,.i-0{opacity:1}.l0,.l1,.l2,.l3,.l4,.l5,.l6{opacity:1}}
</style>
${backdrop(t, W, H, 'h')}
<path d="M1 52 H${W - 1}" stroke="${t.rule}" stroke-width="1.5"/>
<text x="32" y="32" class="m" font-size="14" fill="${t.ink}">alen@alenjoses.com<tspan fill="${t.muted}">:~</tspan></text>
<text x="226" y="32" class="m" font-size="14" fill="${t.muted}">agents</text>
<circle class="pulse" cx="292" cy="27" r="4.5" fill="${t.accentInk}"/>
<text x="304" y="32" class="m" font-size="14" fill="${t.muted}">online</text>
<text x="${W - 150}" y="32" text-anchor="end" class="m" font-size="14" fill="${t.muted}">work · writing · open source</text>
<rect x="${W - 132}" y="14" width="100" height="26" fill="${t.accent}"/>
<text x="${W - 82}" y="32" text-anchor="middle" class="m" font-size="14" fill="${t.onAccent}">say hi</text>

<text x="48" y="112" class="m h0" font-size="15" fill="${t.accentInk}">// senior ai engineer · agentic ai · mcp</text>
${head.map((l, i) => `<text x="44" y="${190 + i * 66}" class="d h${i}" font-size="68" fill="${t.ink}">${l}</text>`).join('')}
<rect class="under" x="48" y="345" width="196" height="5" fill="${t.accent}"/>
${para.map((l, i) => `<text x="48" y="${390 + i * 22}" class="m fade" font-size="13.5" fill="${t.muted}">${l}</text>`).join('')}
<g class="fade2">
  <text x="48" y="482" class="m" font-size="14" fill="${t.accentInk}"><tspan fill="${t.muted}">alen@alenjoses.com:~</tspan> $ whoami</text>
  <text x="48" y="508" class="m" font-size="14" fill="${t.ink}">Alen Joses R · writes at <tspan fill="${t.accentInk}">alenjoses.com</tspan></text>
  <rect class="cursor" x="48" y="522" width="9" height="16" fill="${t.accent}"/>
</g>

<g class="panel">
  <rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="${t.surface}" stroke="${t.rule}" stroke-width="1.5"/>
  <path d="M${px} ${py + 36} H${px + pw}" stroke="${t.rule}" stroke-width="1.5"/>
  <text x="${px + 18}" y="${py + 23}" class="m" font-size="12" fill="${t.muted}">agent.run</text>
  <circle class="pulse" cx="${px + pw - 56}" cy="${py + 19}" r="3.5" fill="${t.accentInk}"/>
  <text x="${px + pw - 18}" y="${py + 23}" text-anchor="end" class="m" font-size="12" fill="${t.accentInk}">live</text>
  ${logRows}
</g>

<g class="cat"><g transform="translate(${catX} ${catY})">
  <g class="walking">${walk.imgs(cw, ch)}</g>
  <g class="sitting">${idle.imgs(cw, ch)}</g>
</g></g>
<g class="bubble">
  <rect x="${catX - 186}" y="${catY - 30}" width="214" height="38" fill="${t.surface2}" stroke="${t.accentInk}" stroke-width="1.5"/>
  <path d="M${catX + 6} ${catY + 7} l10 13 l4 -13 z" fill="${t.surface2}" stroke="${t.accentInk}" stroke-width="1.5" stroke-linejoin="round"/>
  <rect x="${catX + 4}" y="${catY + 5}" width="18" height="3" fill="${t.surface2}"/>
  <text x="${catX - 79}" y="${catY - 6}" text-anchor="middle" class="m" font-size="13.5" fill="${t.ink}">Another tab? Ambitious.</text>
</g>
</svg>`;
}

// ---------- stats strip (the numbers on alenjoses.com) ----------
function stats(t) {
  const W = 1000, H = 118;
  const tiles = [
    ['200+', ['incidents auto-triaged by an', 'agent I built'], true],
    ['2 wks → <1 min', ['analyst investigation time'], false],
    ['5.5+', ['years shipping ML systems'], false],
    ['4', ['open source tools, below'], false],
  ];
  const tw = W / 4;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="200+ incidents auto-triaged by an agent I built. 2 weeks to under 1 minute analyst investigation time. 5.5+ years shipping ML systems. 4 open source tools.">
<style>${fonts('display', 'mono')} .m{font-family:${MONO}} .d{font-family:${DISPLAY};font-weight:800;letter-spacing:-.5px}
@keyframes up{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes bar{0%{transform:scaleX(0)}100%{transform:scaleX(1)}}
${tiles.map((_, i) => `.t${i}{animation:up .6s ease-out ${0.15 + i * 0.18}s both} .b${i}{transform-box:fill-box;transform-origin:left;animation:bar 1s ease-out ${0.4 + i * 0.18}s both}`).join('\n')}
${STILL}</style>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="${t.surface}" stroke="${t.rule}" stroke-width="1.5"/>
${tiles.map(([v, label, lime], i) => `
${i ? `<path d="M${i * tw} 1 V${H - 1}" stroke="${t.rule}" stroke-width="1.5"/>` : ''}
<g class="t${i}">
  <text x="${i * tw + 22}" y="46" class="d" font-size="28" fill="${lime ? t.accentInk : t.ink}">${esc(v)}</text>
  ${label.map((l, j) => `<text x="${i * tw + 22}" y="${74 + j * 18}" class="m" font-size="12" fill="${t.muted}">${esc(l)}</text>`).join('')}
</g>
<rect class="b${i}" x="${i * tw + 22}" y="${H - 12}" width="${tw - 44}" height="3" fill="${t.accent}" opacity="${lime ? 1 : 0.45}"/>`).join('')}
</svg>`;
}

// ---------- section headings ----------
function section(t, title, right) {
  const W = 1000, H = 64;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(title)}">
<style>${fonts('display', 'mono')} .m{font-family:${MONO}} .d{font-family:${DISPLAY};font-weight:800;letter-spacing:-.8px}
@keyframes rule{from{transform:scaleX(0)}to{transform:scaleX(1)}} .r{transform-box:fill-box;transform-origin:left;animation:rule 1.1s ease-out .2s both}
@keyframes blink{50%{opacity:0}} .cur{animation:blink 1s step-end infinite} ${STILL}</style>
<text x="2" y="40" class="d" font-size="32" fill="${t.ink}">${esc(title)}<tspan class="cur" fill="${t.accentInk}">_</tspan></text>
<text x="${W - 2}" y="40" text-anchor="end" class="m" font-size="14" fill="${t.muted}" text-decoration="underline">${esc(right)}</text>
<rect x="0" y="${H - 6}" width="${W}" height="1.5" fill="${t.rule}"/>
<rect class="r" x="0" y="${H - 7}" width="240" height="3" fill="${t.accent}"/>
</svg>`;
}

// ---------- project cards ----------
const pill = (t, x, y, w, txt, cls, stroke, fill, color) =>
  `<g class="${cls}"><rect x="${x}" y="${y}" width="${w}" height="30" rx="15" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/><text x="${x + w / 2}" y="${y + 20}" text-anchor="middle" class="m" font-size="12.5" fill="${color}">${txt}</text></g>`;

const ART = {
  // A changed tool is held until a person approves it.
  gateway: {
    css: `@keyframes held{0%,45%{opacity:1}50%,100%{opacity:0}} @keyframes ok{0%,45%{opacity:0}55%,95%{opacity:1}100%{opacity:0}}
      @keyframes tick{0%,45%{transform:scale(0)}55%,100%{transform:scale(1)}}
      .held{animation:held 5s infinite} .ok{opacity:0;animation:ok 5s infinite} .tick{transform-box:fill-box;transform-origin:center;animation:tick 5s infinite}`,
    svg: (t) => `
      <rect x="0" y="0" width="136" height="44" rx="6" fill="${t.surface2}" stroke="${t.rule}" stroke-width="1.5"/>
      <text x="68" y="18" text-anchor="middle" class="m" font-size="11" fill="${t.muted}">tool changed</text>
      <text x="68" y="35" text-anchor="middle" class="m" font-size="13" fill="${t.ink}">send_ticket</text>
      <path d="M68 48 V74" stroke="${t.rule}" stroke-width="2" stroke-dasharray="4 4"/>
      ${pill(t, 4, 78, 128, 'held for review', 'held', t.warn, 'none', t.warn)}
      ${pill(t, 4, 78, 128, 'approved', 'ok', t.accent, t.accent, t.onAccent)}
      <circle class="tick" cx="68" cy="134" r="14" fill="none" stroke="${t.accentInk}" stroke-width="2.5"/>
      <path class="tick" d="M61 134 l5 5 l9 -10" fill="none" stroke="${t.accentInk}" stroke-width="2.5" stroke-linecap="round"/>`,
  },
  // The same test, before and after the change: red, then green.
  falsifiable: {
    css: `@keyframes bf{0%,25%{opacity:0}30%,92%{opacity:1}100%{opacity:0}} @keyframes af{0%,50%{opacity:0}55%,92%{opacity:1}100%{opacity:0}}
      @keyframes pv{0%,72%{opacity:0}78%,92%{opacity:1}100%{opacity:0}}
      .bf{opacity:0;animation:bf 6s infinite} .af{opacity:0;animation:af 6s infinite} .pv{opacity:0;animation:pv 6s infinite}`,
    svg: (t) => `
      <text x="0" y="12" class="m" font-size="11" fill="${t.muted}">before the change</text>
      <rect x="0" y="20" width="136" height="30" rx="6" fill="${t.surface2}" stroke="${t.rule}"/>
      ${pill(t, 0, 20, 136, '✗ fails', 'bf', t.warn, t.surface2, t.warn)}
      <text x="0" y="74" class="m" font-size="11" fill="${t.muted}">after the change</text>
      <rect x="0" y="82" width="136" height="30" rx="6" fill="${t.surface2}" stroke="${t.rule}"/>
      ${pill(t, 0, 82, 136, '✓ passes', 'af', t.accent, t.surface2, t.accentInk)}
      <text x="68" y="142" text-anchor="middle" class="m pv" font-size="15" font-weight="700" fill="${t.accentInk}">proven</text>`,
  },
  // Phone → Mac → VPN, with traffic moving.
  lend: {
    top: 64,
    css: `@keyframes go{from{stroke-dashoffset:0}to{stroke-dashoffset:-24}} .flow{stroke-dasharray:6 6;animation:go .8s linear infinite}
      @keyframes ride{0%{transform:translate(0,0)}45%{transform:translate(0,58px)}100%{transform:translate(0,118px)}} .pkt{animation:ride 2.4s ease-in-out infinite}`,
    svg: (t) => `
      <rect x="10" y="0" width="34" height="54" rx="8" fill="${t.surface2}" stroke="${t.ink}" stroke-width="2"/><rect x="21" y="5" width="12" height="3" rx="1.5" fill="${t.ink}"/>
      <text x="56" y="31" class="m" font-size="12" fill="${t.ink}">phone</text>
      <path class="flow" d="M27 58 V84" stroke="${t.accentInk}" stroke-width="2.5"/>
      <rect x="0" y="88" width="54" height="32" rx="4" fill="${t.surface2}" stroke="${t.ink}" stroke-width="2"/><rect x="-6" y="120" width="66" height="5" rx="2" fill="${t.ink}"/>
      <text x="66" y="109" class="m" font-size="12" fill="${t.ink}">your Mac</text>
      <path class="flow" d="M27 128 V142" stroke="${t.accentInk}" stroke-width="2.5"/>
      <rect x="0" y="144" width="76" height="26" fill="${t.accent}"/><text x="38" y="162" text-anchor="middle" class="m" font-size="13" font-weight="700" fill="${t.onAccent}">VPN</text>
      <circle class="pkt" cx="27" cy="28" r="5" fill="${t.accentInk}"/>`,
  },
  // The meme cat, asleep.
  meme: {
    css: `@keyframes breathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.015,1.04)}}
      .sleep{transform-box:fill-box;transform-origin:center bottom;animation:breathe 3s ease-in-out infinite}
      @keyframes z{0%{opacity:0;transform:translate(0,0)}20%{opacity:1}100%{opacity:0;transform:translate(14px,-34px)}}
      .z{animation:z 3s ease-out infinite} .z2{animation-delay:1s} .z3{animation-delay:2s}`,
    svg: (t) => `
      <image class="sleep" href="${png('sleep-meme')}" x="0" y="8" width="140" height="${Math.round((140 * 208) / 192)}"/>
      <text class="z m" x="110" y="24" font-size="16" fill="${t.muted}">z</text>
      <text class="z z2 m" x="120" y="20" font-size="13" fill="${t.muted}">z</text>
      <text class="z z3 m" x="104" y="18" font-size="11" fill="${t.muted}">z</text>`,
  },
};

function card(t, { name, lang, licence, lines, art, label, prompt, cmd }) {
  const W = 490, H = 250;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">
<style>${fonts('display', 'mono', 'body')} .m{font-family:${MONO}} .d{font-family:${DISPLAY};font-weight:800;letter-spacing:-.6px} .b{font-family:${BODY}}
${art.css}
@keyframes edge{0%,100%{opacity:0}50%{opacity:1}} .edge{animation:edge 4s ease-in-out infinite}
${STILL}</style>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="${t.surface}" stroke="${t.rule}" stroke-width="1.5"/>
<rect class="edge" x="1" y="1" width="${W - 2}" height="${H - 2}" fill="none" stroke="${t.accentInk}" stroke-opacity=".55" stroke-width="1.5"/>
<text x="22" y="42" class="d" font-size="24" fill="${t.ink}">${esc(name)} <tspan class="b" font-size="14" font-weight="400" letter-spacing="0" fill="${t.muted}">${esc(lang)}</tspan></text>
<text x="${W - 22}" y="40" text-anchor="end" class="m" font-size="11.5" fill="${t.accentInk}">open source · ${esc(licence)}</text>
<path d="M22 62 H${W - 22}" stroke="${t.rule}" stroke-width="1"/>
${lines.map((l, i) => `<text x="22" y="${92 + i * 22}" class="b" font-size="14.5" fill="${t.text}">${esc(l)}</text>`).join('')}
<rect x="22" y="${H - 50}" width="${W - 214}" height="30" fill="${t.bg}" stroke="${t.rule}"/>
<text x="34" y="${H - 30}" class="m" font-size="12" fill="${t.ink}"><tspan fill="${t.accentInk}">${esc(prompt)}</tspan> ${esc(cmd)}</text>
<g transform="translate(${W - 172} ${art.top ?? 76})">${art.svg(t)}</g>
</svg>`;
}

const CARDS = [
  { file: 'mcp-gateway', name: 'mcp-gateway', lang: 'Python', licence: 'Apache-2.0', art: ART.gateway, prompt: '$', cmd: 'make demo', lines: ['One address for all your MCP', 'servers. Approved tools only,', 'signed in for every app.', 'Registry, gateway, admin UI.'], label: 'mcp-gateway: one address for all your MCP servers. Approved tools only, signed in for every app.' },
  { file: 'falsifiable', name: 'falsifiable', lang: 'Python', licence: 'Apache-2.0', art: ART.falsifiable, prompt: '>', cmd: '/plugin install falsifiable', lines: ['Proves the tests your AI', 'agent wrote fail without its', 'change: runs them on the code', 'before and after.'], label: 'falsifiable: proves the tests your AI agent wrote fail without its change.' },
  { file: 'lend', name: 'lend', lang: 'Python', licence: 'Apache-2.0', art: ART.lend, prompt: '$', cmd: 'uvx lend --demo', lines: ["Your Mac's connection, VPN", 'included, on your phone.', 'Scan a code, check two', 'words, change one setting.'], label: "lend: your Mac's connection, VPN included, on your phone." },
  { file: 'meme', name: 'meme', lang: 'Swift', licence: 'personal use', art: ART.meme, prompt: '↓', cmd: 'download for Mac', lines: ['Illustrated macOS desktop', 'companions that walk your', 'screen, with eye breaks', 'and focus sessions.'], label: 'meme: illustrated macOS desktop companions, with eye breaks and focus sessions.' },
];

// ---------- footer ----------
function footer(t) {
  const W = 1000, H = 150;
  const ch = Math.round((110 * 208) / 192);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="done: thanks for stopping by. The cat is asleep.">
<style>${fonts('mono')} .m{font-family:${MONO}}
${scanCss(H)}
@keyframes blink{50%{opacity:0}} .cur{animation:blink 1s step-end infinite}
@keyframes breathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.015,1.04)}} .sleep{transform-box:fill-box;transform-origin:center bottom;animation:breathe 3s ease-in-out infinite}
@keyframes z{0%{opacity:0;transform:translate(0,0)}20%{opacity:1}100%{opacity:0;transform:translate(14px,-30px)}} .z{animation:z 3s ease-out infinite} .z2{animation-delay:1s} .z3{animation-delay:2s}
${STILL}</style>
${backdrop(t, W, H, 'f')}
<text x="36" y="52" class="m" font-size="14" fill="${t.muted}">00:00.00   <tspan fill="${t.accentInk}">done</tspan>   <tspan fill="${t.ink}">thanks for stopping by</tspan></text>
<text x="36" y="82" class="m" font-size="14" fill="${t.muted}">00:00.01   next   <tspan fill="${t.ink}">new articles by email at </tspan><tspan fill="${t.accentInk}">alenjoses.com/subscribe</tspan></text>
<text x="36" y="116" class="m" font-size="14" fill="${t.muted}">alen@alenjoses.com:~ <tspan fill="${t.accentInk}">$</tspan></text>
<rect class="cur" x="236" y="103" width="9" height="17" fill="${t.accent}"/>
<image class="sleep" href="${png('sleep-meme')}" x="${W - 160}" y="${H - ch - 6}" width="110" height="${ch}"/>
<text class="z m" x="${W - 78}" y="${H - ch + 14}" font-size="15" fill="${t.muted}">z</text>
<text class="z z2 m" x="${W - 68}" y="${H - ch + 10}" font-size="12" fill="${t.muted}">z</text>
<text class="z z3 m" x="${W - 84}" y="${H - ch + 8}" font-size="10" fill="${t.muted}">z</text>
</svg>`;
}


// ---------- link buttons (icon + label, icons from alenjoses.com) ----------
const ICONS = JSON.parse(readFileSync(join(here, 'icons.json'), 'utf8'));
const SYSMONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"; // every monospace font is ~0.6em wide
function button(t, label, icon, primary = false) {
  const fs = 12, H = 30, pad = 9, iw = icon ? 14 : 0, gap = icon ? 6 : 0;
  const W = Math.round(pad + iw + gap + label.length * fs * 0.6 + pad + 2);
  const fill = primary ? t.accent : t.surface, ink = primary ? t.onAccent : t.ink, iconInk = primary ? t.onAccent : t.accentInk;
  let glyph = '';
  if (icon) {
    const { box, d } = ICONS[icon];
    glyph = `<svg x="${pad}" y="${(H - iw) / 2}" width="${iw}" height="${iw}" viewBox="${box}"><path fill="${iconInk}" d="${d}"/></svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">
<rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" fill="${fill}" stroke="${primary ? t.accent : t.rule}" stroke-width="1.5"/>
${glyph}<text x="${pad + iw + gap}" y="${H / 2 + fs * 0.36}" font-family="${SYSMONO}" font-size="${fs}" fill="${ink}">${esc(label)}</text>
</svg>`;
}
const BUTTONS = [
  ['site', 'alenjoses.com', null, true], ['linkedin', 'LinkedIn', 'linkedin'], ['newsletter', 'Newsletter', 'newsletter'], ['email', 'Email', 'email'],
  ['github', 'GitHub', 'github'], ['docs', 'Docs', 'docs'], ['pypi', 'PyPI', 'pypi'], ['article', 'Article', 'article'], ['download', 'Download for Mac', 'apple'],
];

for (const [mode, t] of Object.entries(THEMES)) {
  for (const [f, label, icon, primary] of BUTTONS) writeFileSync(join(out, `btn-${f}-${mode}.svg`), button(t, label, icon, primary));
  writeFileSync(join(out, `hero-${mode}.svg`), hero(t));
  writeFileSync(join(out, `stats-${mode}.svg`), stats(t));
  writeFileSync(join(out, `section-oss-${mode}.svg`), section(t, 'Open source and projects', 'github.com/alenjosesr'));
  writeFileSync(join(out, `section-writing-${mode}.svg`), section(t, 'Writing', 'alenjoses.com/blog'));
  writeFileSync(join(out, `footer-${mode}.svg`), footer(t));
  for (const c of CARDS) writeFileSync(join(out, `card-${c.file}-${mode}.svg`), card(t, c));
}
console.log('wrote', 2 * (5 + CARDS.length + BUTTONS.length), 'SVGs to profile/svg/');
