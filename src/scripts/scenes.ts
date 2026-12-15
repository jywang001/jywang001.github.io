// Scenery for realm mode: three hand-drawn pieces per realm.
// slot 'bl' = landmark leaning in from the bottom-left, 'r' = right edge, 'tr' = top-right accent.
// 'bl' is shifted ~38% off-screen, so its subject sits in the right part of the viewBox.
import type { Realm } from './realm';

/** spinning parts live in their own element (centre x/y, radius r in viewBox units) so rotating them is a cheap composited transform */
export type Spinner = { x: number; y: number; r: number; svg: string; rev?: boolean };
export type Piece = { slot: 'bl' | 'r' | 'tr'; vb: string; svg: string; spin?: Spinner[] };

const f1 = (n: number) => n.toFixed(1);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const rep = <T,>(a: T[], fn: (v: T, i: number) => string) => a.map(fn).join('');
const pol = (a: number, r: number): [number, number] => [Math.cos(a * Math.PI / 180) * r, Math.sin(a * Math.PI / 180) * r];
/** gradient: vertical by default, 'h' = left to right */
const lg = (id: string, stops: string[], dir: 'v' | 'h' = 'v') =>
  `<linearGradient id="${id}" ${dir === 'h' ? 'x1="0" y1="0" x2="1" y2="0"' : 'x1="0" y1="0" x2="0" y2="1"'}>${rep(stops, (c, i) => `<stop offset="${f1(i / (stops.length - 1) * 100)}%" stop-color="${c}"/>`)}</linearGradient>`;
const rg = (id: string, a: string, b: string, o = 1) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}" stop-opacity="${o}"/></radialGradient>`;

/** five-petal blossom with notched petals and stamens */
const blossom = (x: number, y: number, r: number, rot = 0, fill = 'url(#th-p)') =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${f1(r / 10)})">${rep(range(5), (i) => `<path transform="rotate(${i * 72})" d="M0 0C-6 -3 -6.5 -9 -2.4 -11L0 -9.2L2.4 -11C6.5 -9 6 -3 0 0Z" fill="${fill}" stroke="#e887ae" stroke-width=".5"/>`)}${rep(range(5), (i) => { const [a, b] = pol(i * 72 - 54, 4); return `<path d="M0 0L${f1(a)} ${f1(b)}" stroke="#d45f8f" stroke-width=".6"/><circle cx="${f1(a)}" cy="${f1(b)}" r=".9" fill="#f6cf5e"/>`; })}</g>`;
const bud = (x: number, y: number, rot: number) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0C-5 -4 -4 -11 0 -13C4 -11 5 -4 0 0Z" fill="#f58db4"/><path d="M-3 -1Q0 -6 3 -1L0 3Z" fill="#8a5a5a"/></g>`;

const gear = (cx: number, cy: number, r: number, teeth: number, rev = false): Spinner => {
  const st = 360 / teeth; let d = '';
  range(teeth).forEach((i) => {
    const a = i * st;
    [[a, r], [a + st * .12, r * 1.17], [a + st * .42, r * 1.17], [a + st * .54, r]].forEach(([q, s]) => { const [x, y] = pol(q, s); d += `${d ? 'L' : 'M'}${f1(x)} ${f1(y)}`; });
  });
  return { x: cx, y: cy, r: r * 1.2, rev, svg: `<path d="${d}Z" fill="url(#ti-g)" stroke="#7c93ad" stroke-width="1.5"/>
    <circle r="${f1(r * .78)}" fill="var(--bg)" stroke="#7c93ad" stroke-width="1.5"/>
    ${rep(range(6), (i) => `<path transform="rotate(${i * 60})" d="M${f1(-r * .07)} 0L${f1(-r * .05)} ${f1(-r * .8)}H${f1(r * .05)}L${f1(r * .07)} 0Z" fill="#b5c6d8"/>`)}
    <circle r="${f1(r * .26)}" fill="#d9b567" stroke="#a98540" stroke-width="1.5"/><circle r="${f1(r * .1)}" fill="#8a6a30"/>` };
};

/** layered cloud with a lit top and a soft underside */
const cloud = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-46 22C-66 20 -64 -4 -42 -5C-42 -26 -14 -32 -4 -16C8 -34 40 -26 38 -4C60 -8 70 20 46 22Z" fill="url(#sk-c)" stroke="#cbc2e6" stroke-width="1.4"/><path d="M-36 12Q-30 2 -18 6M-6 -4Q4 -14 16 -6M18 12Q28 2 40 8" stroke="#d8d0ee" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;

/** fir with scalloped, snow-laden tiers */
const fir = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-5" y="-14" width="10" height="16" fill="#8b7466"/>${rep([[0, 44, 46], [-30, 36, 42], [-58, 28, 38], [-84, 19, 34]], ([dy, w, h]) =>
    `<path d="M0 ${dy - h - 10}L${w} ${dy - 10}Q${f1(w * .75)} ${dy - 3} ${f1(w * .5)} ${dy - 9}Q${f1(w * .25)} ${dy - 1} 0 ${dy - 8}Q${f1(-w * .25)} ${dy - 1} ${f1(-w * .5)} ${dy - 9}Q${f1(-w * .75)} ${dy - 3} ${-w} ${dy - 10}Z" fill="url(#fr-t)"/>
     <path d="M0 ${dy - h - 11}L${f1(w * .62)} ${f1(dy - 10 - h * .38)}Q${f1(w * .42)} ${f1(dy - 12 - h * .2)} ${f1(w * .26)} ${f1(dy - 10 - h * .42)}Q${f1(w * .06)} ${f1(dy - 8 - h * .22)} ${f1(-w * .14)} ${f1(dy - 10 - h * .46)}Q${f1(-w * .34)} ${f1(dy - 10 - h * .24)} ${f1(-w * .62)} ${f1(dy - 10 - h * .38)}Z" fill="#f8fcff"/>`)}</g>`;

const dandelion = (x: number, h: number, bend: number, r: number) => {
  const tx = x + bend, ty = 258 - h;
  return `<path d="M${x} 260Q${x - bend * .4} ${260 - h * .55} ${tx} ${ty}" stroke="#78b184" stroke-width="3" fill="none"/><g transform="translate(${tx} ${ty})"><circle r="${r}" fill="url(#br-d)"/>
    ${rep(range(18), (i) => { const [a, b] = pol(i * 20, r * (i % 2 ? .96 : .74)); const tip = rep([-32, 0, 32], (o) => { const [c, d] = pol(i * 20 + o, r * .2); return `M${f1(a)} ${f1(b)}l${f1(c)} ${f1(d)}`; }); return `<path d="M0 0L${f1(a)} ${f1(b)}${tip}" stroke="#8cc7a0" stroke-width="1.1" fill="none"/>`; })}<circle r="${f1(r * .16)}" fill="#a98d5c"/></g>`;
};

const lantern = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -62V-38" stroke="#8a5a3a" stroke-width="2"/><circle r="50" fill="url(#ja-glow)"/><path d="M-13 -36H13L16 -28H-16Z" fill="#d8a744"/>
    <path d="M-16 -28C-40 -20 -40 20 -16 28H16C40 20 40 -20 16 -28Z" fill="url(#ja-l)"/><path d="M-8 -28C-20 -14 -20 14 -8 28M8 -28C20 -14 20 14 8 28M0 -28V28" stroke="#b93226" stroke-width="1.3" fill="none"/>
    <path d="M-28 -14Q0 -6 28 -14M-28 14Q0 22 28 14" stroke="#f6c766" stroke-width="1.2" fill="none"/><path d="M-16 28H16L13 36H-13Z" fill="#d8a744"/>
    <circle cy="41" r="4" fill="#4aa38a"/>${rep([-5, -2.5, 0, 2.5, 5], (o) => `<path d="M${o * .5} 45L${o} 70" stroke="#d24b3e" stroke-width="1.5"/>`)}</g>`;

/** tiled, upswept roof: half-width w, height h, eave centre at (x, y) */
const roof = (x: number, y: number, w: number, h: number, top: number) =>
  `<path d="M${x - w} ${y - 12}Q${x - w * .62} ${y - 6} ${x - top} ${y - h}H${x + top}Q${x + w * .62} ${y - 6} ${x + w} ${y - 12}Q${x + w * .86} ${y + 3} ${x + w * .7} ${y + 4}H${x - w * .7}Q${x - w * .86} ${y + 3} ${x - w} ${y - 12}Z" fill="url(#ja-r)"/>
   ${rep(range(13), (i) => { const k = (i - 6) / 6; return `<path d="M${f1(x + k * top)} ${y - h}Q${f1(x + k * w * .5)} ${f1(y - h * .36)} ${f1(x + k * w * .72)} ${y + 3}" stroke="#2d584a" stroke-width="1.1" fill="none" opacity=".7"/>`; })}
   <path d="M${x - w * .7} ${y + 4}H${x + w * .7}" stroke="#e0b452" stroke-width="3"/><path d="M${x - top - 3} ${y - h}H${x + top + 3}" stroke="#e0b452" stroke-width="4" stroke-linecap="round"/>`;

/** ribbed onion dome on its drum; (x, y) is the base centre */
const onion = (x: number, y: number, r: number, id: string) =>
  `<rect x="${x - r * .72}" y="${y}" width="${r * 1.44}" height="${r * 1.1}" fill="url(#fr-w)"/><path d="M${x - r * .82} ${y}H${x + r * .82}" stroke="#d8b35c" stroke-width="3.5"/>
   <path d="M${x - r * .7} ${y}C${x - r * 1.5} ${y - r * .8} ${x - r * .7} ${y - r * 1.5} ${x} ${y - r * 2.4}C${x + r * .7} ${y - r * 1.5} ${x + r * 1.5} ${y - r * .8} ${x + r * .7} ${y}Z" fill="url(#${id})"/>
   ${rep([-.62, -.22, .22, .62], (k) => `<path d="M${f1(x + k * r)} ${y}C${f1(x + k * r * 1.9)} ${f1(y - r * .8)} ${f1(x + k * r * .8)} ${f1(y - r * 1.5)} ${x} ${f1(y - r * 2.4)}" stroke="#fff" stroke-opacity=".45" stroke-width="1.4" fill="none"/>`)}
   <path d="M${x} ${y - r * 2.35}V${y - r * 3}" stroke="#d8b35c" stroke-width="2.4"/><circle cx="${x}" cy="${y - r * 3}" r="${f1(r * .12 + 1)}" fill="#f0cf7a"/>`;

export const SCENES: Record<Realm, Piece[]> = {
  // ---------------------------------------------------------------- windmill country
  breeze: [
    { slot: 'bl', vb: '0 0 420 340', svg: `<defs>${lg('br-h1', ['#b9e6b4', '#86cc96'])}${lg('br-h2', ['#93d69b', '#5fb583'])}${lg('br-w', ['#fffaf0', '#f1e3c8', '#d3bd98'], 'h')}${lg('br-r', ['#e88c69', '#b9573f'], 'h')}</defs>
      <path d="M0 340V262Q90 214 200 246T420 252V340Z" fill="url(#br-h1)"/>
      <path d="M232 296L246 148H294L308 296Z" fill="url(#br-w)"/>
      ${rep([[250, 190], [276, 206], [246, 232], [284, 244], [262, 170], [244, 268], [288, 274]], ([x, y]) => `<path d="M${x} ${y}h9M${x + 4} ${y + 5}h8" stroke="#c9b48f" stroke-width="1.6" stroke-linecap="round"/>`)}
      <path d="M238 240H302" stroke="#a5785a" stroke-width="4"/><path d="M234 240V228M246 240V228M258 240V228M270 240V228M282 240V228M294 240V228M306 240V228M232 228H308" stroke="#a5785a" stroke-width="2"/>
      <path d="M238 150Q244 104 270 92Q296 104 302 150Z" fill="url(#br-r)"/><path d="M243 136Q270 144 297 136M249 120Q270 127 291 120M258 106Q270 110 282 106" stroke="#9c4634" stroke-width="1.6" fill="none"/>
      <path d="M260 296V270Q270 256 280 270V296Z" fill="#8a5f45"/><path d="M270 262V296" stroke="#6f4a35" stroke-width="1.5"/><circle cx="277" cy="282" r="1.6" fill="#f0cf7a"/>
      <path d="M262 206V192Q270 182 278 192V206Z" fill="#7fb6cf" stroke="#a5785a" stroke-width="2.5"/><path d="M270 186V206M262 197H278" stroke="#a5785a" stroke-width="1.5"/>
      <path d="M0 340V304Q130 268 260 294T420 290V340Z" fill="url(#br-h2)"/>
      ${rep([[196, 300], [222, 306], [330, 298], [352, 304], [380, 300], [174, 310]], ([x, y]) => `<path d="M${x} ${y}q-1 -9 -5 -13M${x} ${y}q0 -10 1 -17M${x} ${y}q2 -8 6 -11" stroke="#4d9c70" stroke-width="1.8" fill="none" stroke-linecap="round"/>`)}
      ${rep([[208, 316], [320, 312], [344, 320], [300, 324], [366, 314]], ([x, y]) => `<g transform="translate(${x} ${y})">${rep(range(5), (i) => { const [a, b] = pol(i * 72, 3.4); return `<circle cx="${f1(a)}" cy="${f1(b)}" r="2.4" fill="#fff"/>`; })}<circle r="2" fill="#f6cf5e"/></g>`)}`, spin: [{ x: 270, y: 134, r: 126, svg: `${rep([0, 90, 180, 270], (a) => `<g transform="rotate(${a})"><path d="M-3 0L-2 -122H2L3 0Z" fill="#8a5f45"/><path d="M4 -24L4 -118Q18 -122 31 -116L27 -24Z" fill="#fffdf6" stroke="#a5785a" stroke-width="2"/><path d="M4 -40H27M4 -56H28M4 -72H29M4 -88H29M4 -104H30M16 -24L18 -119" stroke="#cdb08c" stroke-width="1.3"/></g>`)}<circle r="10" fill="#b9573f"/><circle r="4.5" fill="#f0cf7a"/>` }] },
    { slot: 'r', vb: '0 0 200 260', svg: `<defs>${rg('br-d', '#ffffff', '#c9ecd3', .35)}</defs>
      <path d="M40 260Q20 226 34 196Q50 224 48 260ZM92 260Q104 216 86 190Q76 226 82 260ZM150 260Q172 226 164 200Q144 226 142 260Z" fill="#8fcf9c"/>
      ${dandelion(62, 176, 12, 34)}${dandelion(112, 122, -8, 26)}${dandelion(150, 206, 10, 36)}${dandelion(26, 100, -6, 20)}` },
    { slot: 'tr', vb: '0 0 260 120', svg: `<defs>${lg('br-s', ['#8fdcb8', '#4fc79a'], 'h')}</defs>
      <g fill="none" stroke-linecap="round"><path d="M14 54C60 22 104 74 154 48C186 30 178 6 160 12C146 18 154 36 168 32" stroke="url(#br-s)" stroke-width="5"/><path d="M34 82C92 52 132 100 192 72C226 56 220 32 204 38C194 42 198 54 208 52" stroke="url(#br-s)" stroke-width="4"/><path d="M70 104C116 84 150 116 206 98" stroke="#b3e8cd" stroke-width="3"/></g>
      ${rep([[38, 30, -20], [112, 88, 24], [234, 88, -34], [228, 20, 12]], ([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-11 0Q0 -9 12 0Q0 9 -11 0Z" fill="#86cf6f"/><path d="M-11 0H10M-3 0L1 -4M2 0L6 3" stroke="#559c4d" stroke-width="1"/></g>`)}` },
  ],
  // ---------------------------------------------------------------- misty peaks and a tiled pavilion
  jade: [
    { slot: 'bl', vb: '0 0 440 340', svg: `<defs>${lg('ja-m1', ['#a9cdbd', '#e9f2e4'])}${lg('ja-m2', ['#7fb3a0', '#dcebdc'])}${lg('ja-r', ['#5d9a84', '#356554'])}${lg('ja-c', ['#e2604d', '#a93427'], 'h')}</defs>
      <path d="M90 320C104 230 116 120 146 112C172 106 178 190 196 214C204 150 226 78 250 82C282 90 278 190 300 222C314 176 336 140 354 150C380 166 386 250 404 320Z" fill="url(#ja-m1)"/>
      <path d="M120 330C136 270 150 190 172 188C196 190 200 270 222 292C330 280 400 286 430 330Z" fill="url(#ja-m2)"/>
      <path d="M148 132Q152 160 146 190M250 104Q256 140 250 176M354 170Q360 200 356 222M172 204Q178 230 172 256" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M96 236Q170 218 236 232T410 224M130 262Q220 248 300 258" stroke="#fffdf4" stroke-opacity=".85" stroke-width="9" fill="none" stroke-linecap="round"/>
      <rect x="196" y="312" width="188" height="12" fill="#d9c79c"/><rect x="206" y="300" width="168" height="13" fill="#efe1bd"/><path d="M262 324V300H318V324M262 308H318M262 316H318" stroke="#bda878" stroke-width="1.6" fill="none"/>
      <rect x="232" y="238" width="116" height="46" fill="#fbeac4" opacity=".8"/>
      ${rep([218, 252, 318, 352], (x) => `<rect x="${x}" y="232" width="10" height="69" fill="url(#ja-c)"/><rect x="${x - 3}" y="296" width="16" height="6" rx="1" fill="#c9b588"/>`)}
      <path d="M228 246H252M328 246H352M262 246H318" stroke="#a93427" stroke-width="5"/><path d="M262 250Q290 264 318 250" stroke="#d8a744" stroke-width="2.4" fill="none"/>
      <path d="M228 280H252M228 292H252M234 280V292M240 280V292M246 280V292M328 280H352M328 292H352M334 280V292M340 280V292M346 280V292" stroke="#c9473a" stroke-width="2"/>
      ${roof(290, 230, 116, 38, 46)}
      <rect x="250" y="172" width="80" height="20" fill="url(#ja-c)"/><path d="M262 172V192M276 172V192M290 172V192M304 172V192M318 172V192" stroke="#f0cf7a" stroke-width="1.5"/>
      ${roof(290, 170, 78, 42, 12)}
      <path d="M284 128Q290 116 296 128Z" fill="#e0b452"/><circle cx="290" cy="114" r="5.5" fill="#f0cf7a"/><path d="M290 109V98" stroke="#e0b452" stroke-width="2.4"/>
      <path d="M140 340Q210 314 300 326T440 322V340Z" fill="#cfe3cf"/>` },
    { slot: 'tr', vb: '0 0 200 200', svg: `<defs>${rg('ja-glow', '#ffd98a', '#ffd98a', 0)}${lg('ja-l', ['#c8382b', '#f2674f', '#c8382b'], 'h')}</defs>
      <path d="M0 12Q50 30 104 18T200 8" stroke="#7a5138" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M40 20Q30 34 14 36M150 14Q166 26 184 26" stroke="#7a5138" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      ${rep([[14, 37, 30], [26, 32, -20], [184, 28, -10], [170, 24, 40], [92, 16, 10]], ([x, y, r]) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0Q-13 -4 -13 -14Q-4 -18 0 -10Q4 -18 13 -14Q13 -4 0 0Z" fill="#e8b84a" stroke="#c48f2c" stroke-width="1"/>`)}
      ${lantern(62, 84, .92)}${lantern(140, 104, 1.02)}` },
    { slot: 'r', vb: '0 0 200 120', svg: `<defs>${lg('ja-cl', ['#fffdf2', '#f3dfae'])}</defs>
      <path d="M22 86C0 84 2 58 24 58C22 38 48 30 60 44C66 18 104 16 110 42C126 30 150 40 148 60C172 58 180 86 158 88Z" fill="url(#ja-cl)" stroke="#d3a548" stroke-width="3"/>
      <g fill="none" stroke="#d3a548" stroke-width="2.6" stroke-linecap="round"><path d="M34 72C24 70 26 58 36 60C44 62 42 72 36 70"/><path d="M72 62C60 54 68 36 84 40C98 44 94 62 82 60C74 58 78 48 84 51"/><path d="M122 70C112 64 118 52 130 54C142 58 138 70 130 68"/><path d="M50 100H200M96 112H200M10 100H32"/></g>` },
  ],
  // ---------------------------------------------------------------- torii, blossoms, night sky
  thunder: [
    { slot: 'bl', vb: '0 0 420 340', svg: `<defs>${lg('th-v', ['#f0705c', '#d8473a', '#a83029'], 'h')}${lg('th-b', ['#ee6b58', '#bd3a30'])}${lg('th-k', ['#5d4a72', '#33263f'])}${lg('th-g', ['#d9ccf2', '#b7a3dd'])}${lg('th-s', ['#c9c1d6', '#8f86a3'], 'h')}</defs>
      <path d="M60 310C90 220 150 190 196 178C212 170 236 170 252 178C300 190 350 224 420 310Z" fill="#cfc0ee" opacity=".7"/><path d="M196 178C212 170 236 170 252 178L266 190L250 198L238 188L222 200L208 190L184 192Z" fill="#fff" opacity=".85"/>
      <path d="M38 56C130 80 310 80 402 56L394 80C310 100 130 100 46 80Z" fill="url(#th-k)"/><path d="M40 58C130 82 310 82 400 58" stroke="#8d78a8" stroke-width="2.5" fill="none"/>
      <path d="M54 84C134 102 306 102 386 84L382 100C306 116 134 116 58 100Z" fill="url(#th-b)"/>
      <path d="M128 110H152L160 312H122Z" fill="url(#th-v)"/><path d="M288 110H312L318 312H280Z" fill="url(#th-v)"/>
      <rect x="84" y="156" width="272" height="18" rx="1" fill="url(#th-b)"/><path d="M84 158H356" stroke="#ff9c8a" stroke-width="1.6"/>
      <path d="M120 152H130V178H120ZM150 152H160V178H150ZM280 152H290V178H280ZM310 152H320V178H310Z" fill="#8f2a24"/>
      <rect x="205" y="108" width="30" height="50" fill="#33263f"/><rect x="209" y="112" width="22" height="42" fill="#4c3b5e" stroke="#e0b452" stroke-width="2"/><path d="M220 118L213 134H219L216 148L228 130H221L225 118Z" fill="#f0cf7a"/>
      <path d="M152 186Q186 214 220 196T288 186" stroke="#efe2bd" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M158 188l6 8M170 195l6 8M184 200l6 7M200 201l5 7M216 198l6 6M234 194l5 7M252 192l5 7M270 189l5 7" stroke="#c9b27c" stroke-width="2"/>
      ${rep([[180, 206], [220, 204], [260, 198]], ([x, y]) => `<path d="M${x} ${y}l8 7l-7 5l8 7l-7 5l7 8" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="round"/><path d="M${x} ${y}l8 7l-7 5l8 7l-7 5l7 8" stroke="#cfc4e0" stroke-width="1" fill="none"/>`)}
      <path d="M116 296H166V312H116ZM274 296H324V312H274Z" fill="#33263f"/>
      <path d="M190 340L206 306H238L254 340Z" fill="url(#th-s)"/><path d="M203 312H241M199 320H245M195 330H249" stroke="#7d7392" stroke-width="1.6"/>
      <path d="M0 340V322Q110 300 206 308V340ZM238 308Q330 300 420 318V340H238Z" fill="url(#th-g)"/>
      <g transform="translate(350 312)"><path d="M-14 0H14L10 -8H-10ZM-6 -8H6V-30H-6ZM-13 -30H13V-34H-13ZM-9 -34H9V-50H-9ZM-18 -50Q0 -66 18 -50Z" fill="url(#th-s)"/><rect x="-5" y="-47" width="10" height="10" fill="#ffd98a"/><circle cy="-62" r="3.5" fill="#8f86a3"/></g>` },
    { slot: 'tr', vb: '0 0 300 190', svg: `<defs>${rg('th-p', '#fff3f8', '#ffa9cb')}${lg('th-w', ['#8d6a72', '#5b414c'])}</defs>
      <path d="M300 8C258 22 226 26 196 44C160 64 130 70 98 92C74 108 52 112 26 132C56 124 80 118 104 102C136 84 166 80 200 60C232 44 262 42 300 30Z" fill="url(#th-w)"/>
      <path d="M212 46C204 78 188 96 160 118M128 82C118 110 104 128 82 148M166 66C150 46 138 38 118 34M250 32C248 56 240 70 226 84" stroke="#6b4d57" stroke-width="4" fill="none" stroke-linecap="round"/>
      ${bud(24, 134, -120)}${bud(80, 152, -150)}${bud(116, 32, -70)}${bud(158, 122, -140)}
      ${rep([[262, 30, 17, 10], [232, 50, 15, 40], [206, 46, 18, 0], [224, 88, 14, 22], [182, 72, 14, 50], [176, 104, 15, 12], [152, 70, 18, 30], [134, 44, 13, 8], [122, 96, 15, 44], [100, 126, 14, 18], [94, 94, 13, 60], [60, 114, 15, 5]], ([x, y, r, o]) => blossom(x, y, r, o))}
      ${rep([[40, 168, 30], [140, 160, -20], [200, 140, 60]], ([x, y, r]) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0C-5 -3 -5 -9 -2 -11L0 -9L2 -11C5 -9 5 -3 0 0Z" fill="#ffb3cf"/>`)}` },
    { slot: 'r', vb: '0 0 180 220', svg: `<defs>${lg('th-m', ['#efe6ff', '#b89cf5'])}${rg('th-mg', '#d9c7ff', '#d9c7ff', 0)}${lg('th-z', ['#e6d9ff', '#8b66f0'])}</defs>
      <circle cx="88" cy="88" r="86" fill="url(#th-mg)"/><path d="M112 22A68 68 0 1 0 144 128A58 58 0 1 1 112 22Z" fill="url(#th-m)"/><g fill="#a98be6" opacity=".45"><circle cx="46" cy="72" r="6"/><circle cx="40" cy="98" r="4"/><circle cx="60" cy="122" r="7"/><circle cx="62" cy="48" r="4"/></g>
      <g fill="#fffaff" stroke="#c4b2ee" stroke-width="1.6"><path d="M50 160C32 160 32 140 50 140C52 122 80 120 86 134C98 126 114 134 112 146C126 146 126 160 114 160Z"/></g>
      <path d="M88 160L68 190H82L72 216L104 180H89L100 160Z" fill="url(#th-z)" stroke="#7a56dc" stroke-width="1.5" stroke-linejoin="round"/>` },
  ],
  // ---------------------------------------------------------------- dunes, domes, big leaves
  bazaar: [
    { slot: 'bl', vb: '0 0 440 340', svg: `<defs>${lg('ba-s1', ['#f6e3a8', '#e2bf6e'])}${lg('ba-s2', ['#efd48c', '#cfa653'])}${lg('ba-w', ['#fff6dc', '#f0dcae', '#d6b67e'], 'h')}${lg('ba-d', ['#a8dc8a', '#5fae6e', '#3d8a5c'], 'h')}</defs>
      <path d="M0 340V278Q110 236 240 268T440 258V340Z" fill="url(#ba-s1)"/>
      ${rep([188, 384], (x) => `<rect x="${x - 10}" y="136" width="20" height="160" fill="url(#ba-w)"/><rect x="${x - 15}" y="176" width="30" height="7" rx="2" fill="#d8a744"/><path d="M${x - 5} 168V154Q${x} 144 ${x + 5} 154V168ZM${x - 4} 222V206Q${x} 198 ${x + 4} 206V222Z" fill="#8a6a45"/><path d="M${x - 14} 136Q${x - 18} 114 ${x} 98Q${x + 18} 114 ${x + 14} 136Z" fill="url(#ba-d)"/><path d="M${x - 15} 136H${x + 15}" stroke="#d8a744" stroke-width="4"/><path d="M${x} 98V84" stroke="#d8a744" stroke-width="2.4"/><circle cx="${x}" cy="84" r="3.4" fill="#f0cf7a"/>`)}
      <rect x="212" y="200" width="148" height="96" fill="url(#ba-w)"/><path d="M212 200H360" stroke="#d8a744" stroke-width="6"/>
      ${rep(range(12), (i) => `<path d="M${216 + i * 12} 208l5 5l-5 5l-5 -5Z" fill="${i % 2 ? '#4f9f8a' : '#d8a744'}"/>`)}
      <rect x="244" y="176" width="84" height="24" fill="url(#ba-w)"/>${rep(range(5), (i) => `<path d="M${251 + i * 16} 196V186Q${255 + i * 16} 180 ${259 + i * 16} 186V196Z" fill="#8a6a45"/>`)}
      <path d="M240 176C216 130 262 106 286 78C310 106 356 130 332 176Z" fill="url(#ba-d)"/><path d="M262 176C246 136 274 110 286 80M286 80V176M310 176C326 136 298 110 286 80" stroke="#e9f7cf" stroke-opacity=".55" stroke-width="2" fill="none"/><path d="M238 176H334" stroke="#d8a744" stroke-width="5"/><path d="M286 80V58" stroke="#d8a744" stroke-width="3"/><circle cx="286" cy="66" r="4" fill="#f0cf7a"/><circle cx="286" cy="56" r="3" fill="#f0cf7a"/>
      <path d="M264 296V250C264 232 278 228 286 218C294 228 308 232 308 250V296Z" fill="#4f9f8a" stroke="#d8a744" stroke-width="3"/><path d="M272 296V254C272 242 280 238 286 232C292 238 300 242 300 254V296Z" fill="#6b4f36"/>
      ${rep([222, 324], (x) => `<path d="M${x} 284V254Q${x + 13} 234 ${x + 26} 254V284Z" fill="#8a6a45" stroke="#d8a744" stroke-width="2"/><path d="M${x + 13} 244V284M${x} 262H${x + 26}" stroke="#d8a744" stroke-width="1.2"/>`)}
      <path d="M0 340V316Q150 280 290 304T440 296V340Z" fill="url(#ba-s2)"/><path d="M150 318Q230 300 300 314M300 326Q360 310 424 320" stroke="#fbeab8" stroke-width="2" fill="none" stroke-linecap="round"/>
      <g transform="translate(414 302)"><path d="M0 0Q-8 -48 4 -92" stroke="#a5784a" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-6 -16l8 -3M-7 -32l9 -3M-6 -48l8 -3M-4 -64l8 -3M-1 -80l7 -3" stroke="#7f5834" stroke-width="1.6"/>${rep([-168, -140, -104, -70, -36, -8], (a) => { const [x, y] = pol(a, 52); return `<path d="M4 -92Q${f1(4 + x * .5)} ${f1(-112 + y * .6)} ${f1(4 + x)} ${f1(-76 + y * .5)}Q${f1(4 + x * .6)} ${f1(-94 + y * .4)} 4 -92Z" fill="#5fae5c" stroke="#3f8a48" stroke-width="1"/>`; })}<circle cx="1" cy="-87" r="4" fill="#b5713a"/><circle cx="8" cy="-86" r="4" fill="#a3622f"/></g>` },
    { slot: 'r', vb: '0 0 200 300', svg: `<defs>${lg('ba-l1', ['#a5dd78', '#4f9f58'])}${lg('ba-l2', ['#c9ea8c', '#7cbf5c'])}</defs>
      <path d="M204 262C150 206 104 214 72 252C112 288 164 292 204 262ZM204 48C158 6 108 16 84 50C118 84 170 82 204 48Z" fill="url(#ba-l2)"/><path d="M74 252Q140 240 204 262M86 50Q146 38 204 48M104 246l10 -18M132 246l10 -22M108 250l14 20M140 250l14 22M112 45l8 -15M140 43l8 -18M116 49l14 16M146 46l14 18" stroke="#69a84c" stroke-width="2" fill="none"/>
      <path d="M204 150C176 78 106 70 34 138L72 132L46 156L86 146L62 176L104 160L88 198L128 170L124 208L156 174C176 184 194 174 204 150Z" fill="url(#ba-l1)"/>
      <path d="M36 139Q120 112 204 150M96 124L110 92M128 126L146 94M160 134L174 106M88 126L82 142M112 125L102 154M138 129L126 166M164 138L156 170" stroke="#3b8048" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      ${rep([[58, 110], [96, 226], [66, 78]], ([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#f7efa0" opacity=".5"/><circle cx="${x}" cy="${y}" r="4" fill="#eccf54"/>`)}` },
    { slot: 'tr', vb: '0 0 140 140', svg: `<defs>${rg('ba-sun', '#fff2b0', '#f0b840')}</defs>
      <g transform="translate(70 70)"><circle r="66" fill="none" stroke="#e5bb4e" stroke-width="1.6" stroke-dasharray="2 6"/>${rep(range(16), (i) => `<path transform="rotate(${i * 22.5})" d="${i % 2 ? 'M-3 -38L0 -50L3 -38Z' : 'M-5 -37Q-7 -50 0 -62Q7 -50 5 -37Z'}" fill="#eec152"/>`)}<circle r="33" fill="url(#ba-sun)" stroke="#d8a033" stroke-width="2"/><circle r="25" fill="none" stroke="#fff6cf" stroke-width="1.5"/>${rep(range(8), (i) => `<path transform="rotate(${i * 45})" d="M0 0Q-6 -10 0 -20Q6 -10 0 0Z" fill="none" stroke="#d8a033" stroke-width="1.4"/>`)}</g>` },
  ],
  // ---------------------------------------------------------------- fountain, clockwork, waves
  tide: [
    { slot: 'bl', vb: '0 0 420 340', svg: `<defs>${lg('ti-s', ['#f4f8fc', '#c5d4e4', '#8ea6c0'], 'h')}${lg('ti-g', ['#d6e2ee', '#a3b8ce'])}${lg('ti-w', ['#c9ecff', '#62b2ea'])}</defs>
      <g fill="none" stroke-linecap="round"><path d="M260 66C234 44 204 74 198 138M260 66C286 44 316 74 322 138" stroke="#69b9ee" stroke-width="5"/><path d="M260 66C246 48 226 70 222 136M260 66C274 48 294 70 298 136" stroke="#b5e0fb" stroke-width="3"/><path d="M184 148C158 146 134 196 128 262M336 148C362 146 386 196 392 262" stroke="#69b9ee" stroke-width="5"/><path d="M204 154C184 160 166 206 162 262M316 154C336 160 354 206 358 262" stroke="#b5e0fb" stroke-width="3"/></g>
      <path d="M260 40C253 52 251 58 260 64C269 58 267 52 260 40Z" fill="url(#ti-w)"/>
      <path d="M252 92Q248 80 260 68Q272 80 268 92L272 136H248Z" fill="url(#ti-s)"/><path d="M246 92H274" stroke="#d9b567" stroke-width="4" stroke-linecap="round"/>
      <path d="M178 140H342Q330 168 280 174H240Q190 168 178 140Z" fill="url(#ti-s)"/><ellipse cx="260" cy="140" rx="82" ry="9" fill="url(#ti-w)" stroke="#d9b567" stroke-width="3"/>${rep(range(9), (i) => `<path d="M${200 + i * 15} 150Q${207 + i * 13.2} 160 ${f1(232 + i * 7)} 172" stroke="#8ea6c0" stroke-width="1.3" fill="none"/>`)}
      <path d="M242 174H278Q270 192 274 208Q290 226 276 246L284 264H236L244 246Q230 226 246 208Q250 192 242 174Z" fill="url(#ti-s)"/><path d="M246 208H274M242 246H278" stroke="#d9b567" stroke-width="3"/><path d="M252 214Q246 228 254 242M268 214Q274 228 266 242M260 212V243" stroke="#8ea6c0" stroke-width="1.3" fill="none"/>
      <ellipse cx="260" cy="268" rx="156" ry="17" fill="url(#ti-w)" stroke="#e8f1f8" stroke-width="5"/><path d="M190 268q14 -5 28 0M290 272q16 -6 32 0M226 277q12 -4 24 0M140 268q9 -4 18 0M350 266q10 -4 20 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M102 272Q110 318 150 322H370Q410 318 418 272Q380 290 260 290T102 272Z" fill="url(#ti-s)"/><path d="M106 286Q160 304 260 304T414 286" stroke="#d9b567" stroke-width="2.5" fill="none"/>${rep(range(9), (i) => `<circle cx="${148 + i * 28}" cy="${f1(311 - Math.abs(i - 4) * .9)}" r="4.5" fill="none" stroke="#8ea6c0" stroke-width="1.6"/>`)}
      <path d="M92 322H428V340H92Z" fill="#aec1d6"/><path d="M92 323H428M120 331H408" stroke="#eef5fb" stroke-width="1.6"/>` },
    { slot: 'tr', vb: '0 0 220 180', svg: '', spin: [gear(82, 78, 56, 16), gear(170, 132, 32, 10, true)] },
    { slot: 'r', vb: '0 0 200 160', svg: `<defs>${lg('ti-v1', ['#a8dcfa', '#4a9fe0'])}${lg('ti-v2', ['#d3effe', '#86c8f2'])}</defs>
      <path d="M200 160H6C30 150 40 128 46 104C54 62 92 30 134 40C164 48 172 82 148 92C130 98 118 82 130 72C112 70 98 88 108 108C122 130 164 126 200 104Z" fill="url(#ti-v1)"/>
      <path d="M62 112C70 78 98 52 132 54M76 124C82 100 92 84 104 72M84 138C120 154 164 146 200 124" stroke="#e6f7ff" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M200 160H0C18 154 34 136 60 138C84 140 94 154 120 150C148 146 168 134 200 140Z" fill="url(#ti-v2)"/><path d="M18 154C36 146 48 146 64 148M120 156C146 152 170 144 196 148" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <g fill="#8fd0f6"><circle cx="122" cy="24" r="5"/><circle cx="148" cy="20" r="3.5"/><circle cx="90" cy="30" r="4"/><circle cx="66" cy="48" r="3"/><circle cx="170" cy="40" r="4"/></g>` },
  ],
  // ---------------------------------------------------------------- step pyramid, volcano, sun disc
  ember: [
    { slot: 'bl', vb: '0 0 440 340', svg: `<defs>${lg('em-a', ['#f7c68a', '#e09a58'])}${lg('em-b', ['#d98a4e', '#b5683a'])}${lg('em-g', ['#f3c79a', '#dc9862'])}${lg('em-f', ['#ffe08a', '#ff7a3d'])}</defs>
      <path d="M0 340V312Q200 286 440 308V340Z" fill="url(#em-g)"/>
      ${rep(range(5), (i) => { const x = 130 + i * 24, w = 260 - i * 48, y = 272 - i * 32; return `<path d="M${x} ${y + 34}L${x + 8} ${y}H${x + w - 8}L${x + w} ${y + 34}Z" fill="url(#em-a)"/><path d="M${x + w - 44} ${y + 34}L${x + w - 40} ${y}H${x + w - 8}L${x + w} ${y + 34}Z" fill="url(#em-b)" opacity=".6"/><path d="M${x + 6} ${y + 2}H${x + w - 6}" stroke="#ffe3b5" stroke-width="3"/><path d="M${x + 5} ${y + 18}H${x + w - 5}" stroke="#b5683a" stroke-width="1.2" opacity=".7"/>${rep(range(Math.floor(w / 26)), (k) => `<path d="M${x + 16 + k * 26} ${y + 3}v15M${x + 27 + k * 26} ${y + 18}v15" stroke="#b5683a" stroke-width="1.1" opacity=".6"/>`)}`; })}
      <path d="M230 308L240 144H280L290 308Z" fill="#e8ab6c"/><path d="M230 308L240 144M290 308L280 144" stroke="#a8582f" stroke-width="5"/>${rep(range(15), (i) => `<path d="M${f1(241 - i * .55)} ${152 + i * 10.6}H${f1(279 + i * .55)}" stroke="#b5683a" stroke-width="2"/>`)}
      <rect x="226" y="104" width="68" height="40" fill="url(#em-a)"/><path d="M250 144V118H270V144Z" fill="#6b3426"/><rect x="220" y="96" width="80" height="10" rx="1" fill="#c9703e"/><path d="M226 96V88H236V80H284V88H294V96Z" fill="url(#em-b)"/>
      ${rep([232, 276], (x) => `<path d="M${x} 112h12v12h-8v-6h3" stroke="#2f9c8c" stroke-width="2.6" fill="none"/>`)}${rep(range(6), (i) => `<path d="M${224 + i * 13} 106h7v5h-7Z" fill="${i % 2 ? '#2f9c8c' : '#ffd27a'}"/>`)}
      ${rep([206, 314], (x) => `<path d="M${x - 10} 142L${x - 7} 128H${x + 7}L${x + 10} 142Z" fill="#a8582f"/><path d="M${x} 98C${x + 12} 110 ${x + 9} 124 ${x} 128C${x - 9} 124 ${x - 11} 114 ${x - 4} 108C${x - 2} 112 ${x + 1} 108 ${x} 98Z" fill="url(#em-f)"/>`)}
      <path d="M40 340Q230 300 440 318V340Z" fill="#d88f58"/>
      ${rep([[396, 316, 1], [160, 322, .8]], ([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">${rep([-62, -36, -12, 12, 36, 62], (a) => `<path transform="rotate(${a})" d="M-5 0Q-7 -22 0 -40Q7 -22 5 0Z" fill="#5fa878" stroke="#37805a" stroke-width="1.2"/>`)}</g>`)}` },
    { slot: 'r', vb: '0 0 200 260', svg: `<defs>${lg('em-v', ['#a9604c', '#6f3b34'])}${lg('em-l', ['#fff0a0', '#ff8a3c', '#e8452c'])}${rg('em-gl', '#ffb56b', '#ffb56b', 0)}</defs>
      <circle cx="122" cy="84" r="66" fill="url(#em-gl)"/><g fill="#e3cdc2" stroke="#c9aa9c" stroke-width="1.4"><path d="M112 76C92 72 94 52 110 52C106 34 128 24 138 36C150 22 172 32 166 48C182 52 178 70 162 70C154 80 130 82 112 76Z"/></g>
      <path d="M0 260C50 220 76 150 94 88Q122 78 150 88C164 140 182 176 204 200V260Z" fill="url(#em-v)"/><path d="M150 88C164 140 182 176 204 200V260H150C160 200 146 140 134 86Z" fill="#572c2a" opacity=".45"/>
      <ellipse cx="122" cy="88" rx="28" ry="7" fill="#ffd27a"/><path d="M98 90Q122 98 146 90C150 112 146 124 142 140C138 130 134 122 130 128C124 150 134 176 122 206C112 180 116 150 110 132C104 138 102 152 94 164C92 140 96 112 98 90Z" fill="url(#em-l)"/><path d="M118 98C114 120 122 140 120 168M134 98C136 106 136 112 137 120" stroke="#fff6c0" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M60 206l14 -22M40 238l20 -18M160 170l10 26M170 220l16 20M82 244l8 -26" stroke="#8f4f42" stroke-width="3" stroke-linecap="round"/><g fill="#ff8a3c"><circle cx="90" cy="62" r="4"/><circle cx="154" cy="68" r="3.4"/><circle cx="76" cy="84" r="3"/><circle cx="170" cy="90" r="3"/></g>` },
    { slot: 'tr', vb: '0 0 150 150', svg: `<defs>${rg('em-s', '#fff0a8', '#ffb13d')}</defs>
      <g transform="translate(75 75)">${rep(range(8), (i) => `<g transform="rotate(${i * 45})"><path d="M-11 -42L0 -70L11 -42Z" fill="#ff8445" stroke="#d85a28" stroke-width="1.5"/><path d="M-4 -44L0 -56L4 -44Z" fill="#ffe08a"/><path transform="rotate(22.5)" d="M-4 -43L0 -56L4 -43Z" fill="#2f9c8c"/></g>`)}<circle r="42" fill="#e8663a" stroke="#c44f24" stroke-width="2"/>${rep(range(16), (i) => `<rect transform="rotate(${i * 22.5})" x="-3" y="-39" width="6" height="7" fill="#ffd27a"/>`)}<circle r="29" fill="url(#em-s)" stroke="#c44f24" stroke-width="2"/><path d="M-17 -7h10v6h-6M17 -7h-10v6h6M-9 12h18M-9 12v-4M9 12v-4M0 -5v9h-4" stroke="#c44f24" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>` },
  ],
  // ---------------------------------------------------------------- onion domes, firs, aurora
  frost: [
    { slot: 'bl', vb: '0 0 440 340', svg: `<defs>${lg('fr-w', ['#f7fbff', '#d5e3f0', '#a9c1d8'], 'h')}${lg('fr-d1', ['#8fd0f2', '#3f86c4', '#2c649f'], 'h')}${lg('fr-d2', ['#c7bdf2', '#8577cc', '#6357a8'], 'h')}${lg('fr-t', ['#7fa9bf', '#466f8c'])}${lg('fr-s', ['#ffffff', '#cfe0ee'])}</defs>
      <path d="M90 320Q170 250 250 276T440 262V330H90Z" fill="#dbe8f3"/>
      ${onion(194, 190, 20, 'fr-d2')}${onion(366, 190, 20, 'fr-d2')}${onion(236, 152, 17, 'fr-d1')}${onion(324, 152, 17, 'fr-d1')}
      <rect x="172" y="208" width="216" height="104" fill="url(#fr-w)"/><rect x="218" y="168" width="124" height="46" fill="url(#fr-w)"/>
      ${onion(280, 132, 31, 'fr-d1')}
      <path d="M214 170Q249 150 280 170Q311 150 346 170" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M168 210H392" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M172 218H388M218 178H342" stroke="#d8b35c" stroke-width="2"/>
      ${rep([228, 252, 296, 320], (x) => `<path d="M${x} 204V190Q${x + 6} 182 ${x + 12} 190V204Z" fill="#ffdf9a" stroke="#7f9cb8" stroke-width="1.6"/>`)}<path d="M274 144V156H286V144Q280 137 274 144Z" fill="#ffdf9a" stroke="#7f9cb8" stroke-width="1.4"/>
      ${rep([186, 220, 324, 358], (x) => `<path d="M${x} 276V246Q${x + 9} 234 ${x + 18} 246V276Z" fill="#ffdf9a" stroke="#7f9cb8" stroke-width="2.2"/><path d="M${x + 9} 240V276M${x} 258H${x + 18}" stroke="#7f9cb8" stroke-width="1.4"/>`)}
      <path d="M254 312V262Q280 228 306 262V312Z" fill="#c9d9e8" stroke="#fff" stroke-width="4"/><path d="M264 312V268Q280 246 296 268V312Z" fill="#6d5a78"/><path d="M280 256V312M270 282h4M286 282h4" stroke="#d8b35c" stroke-width="2"/>
      ${fir(142, 320, .92)}${fir(414, 318, .86)}
      <path d="M0 340V322Q130 292 270 310T440 304V340Z" fill="url(#fr-s)"/><path d="M180 322Q230 312 280 320M320 326Q360 316 410 322" stroke="#b9cfe2" stroke-width="2" fill="none" stroke-linecap="round"/>` },
    { slot: 'r', vb: '0 0 200 280', svg: `${fir(50, 268, 1.1)}${fir(176, 270, 1.35)}${fir(112, 274, 1.75)}<path d="M0 280Q50 256 110 268T200 262V280Z" fill="#f4f9fd"/><path d="M40 272Q80 264 120 273" stroke="#c3d7e8" stroke-width="2" fill="none"/>` },
    { slot: 'tr', vb: '0 0 320 150', svg: `<defs>${lg('fr-a1', ['#7fe3c8', '#a6ecd8', '#c9f4ea'], 'h')}<linearGradient id="fr-a2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa8f0" stop-opacity="0"/><stop offset=".75" stop-color="#8fd8e8" stop-opacity=".75"/><stop offset="1" stop-color="#63dcb8"/></linearGradient><linearGradient id="fr-a3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c79af0" stop-opacity="0"/><stop offset="1" stop-color="#a58cf0" stop-opacity=".85"/></linearGradient><linearGradient id="fr-mg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000"/><stop offset=".25" stop-color="#fff"/><stop offset=".75" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="fr-m" maskUnits="userSpaceOnUse" x="0" y="-20" width="320" height="190"><rect y="-20" width="320" height="190" fill="url(#fr-mg)"/></mask></defs>
      <g mask="url(#fr-m)"><path d="M20 12C70 -10 110 44 170 22C230 0 270 30 316 8V64C270 86 230 54 170 78C110 100 70 46 20 68Z" fill="url(#fr-a3)"/>
      <path d="M4 50C60 20 100 84 160 60C220 36 260 74 312 48V108C260 132 220 94 160 118C100 142 60 78 4 108Z" fill="url(#fr-a2)"/><path d="M4 108C60 78 100 142 160 118C220 94 260 132 312 108" stroke="#4fd0ac" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>
      ${rep([[40, 20, 5], [140, 10, 4], [236, 18, 5], [290, 136, 4], [84, 134, 4]], ([x, y, r]) => `<path transform="translate(${x} ${y})" d="M0 ${-r}Q0 0 ${r} 0Q0 0 0 ${r}Q0 0 ${-r} 0Q0 0 0 ${-r}Z" fill="#7fa6dc"/>`)}` },
  ],
  // ---------------------------------------------------------------- floating isle, clouds, armillary
  sky: [
    { slot: 'bl', vb: '0 0 420 340', svg: `<defs>${lg('sk-r', ['#b9aee0', '#7f72b5'])}${lg('sk-g', ['#bfe8b4', '#7cc596'])}${lg('sk-p', ['#fffdf5', '#eadfc0', '#c9b68a'], 'h')}${lg('sk-d', ['#ffe9a8', '#e0b548', '#b98a2c'], 'h')}${lg('sk-c', ['#ffffff', '#e9e4f7'])}${rg('sk-h', '#ffeeb8', '#ffeeb8', 0)}</defs>
      <circle cx="262" cy="124" r="118" fill="url(#sk-h)"/><circle cx="262" cy="120" r="88" fill="none" stroke="#e6c668" stroke-width="2"/><circle cx="262" cy="120" r="98" fill="none" stroke="#e6c668" stroke-width="1.4" stroke-dasharray="3 8"/>
      <path d="M132 222C150 244 160 252 176 262L190 290L206 282L226 318L244 300L258 336L276 302L292 314L306 278L330 284L342 256C366 248 384 236 392 222Z" fill="url(#sk-r)"/><path d="M176 262L206 240L206 282M226 318L238 252L244 300M276 302L284 246L306 278M342 256L326 240" stroke="#665a9c" stroke-width="1.8" fill="none" opacity=".7"/><path d="M190 246L198 268M258 260L262 300M312 244L318 268" stroke="#d8d0f2" stroke-width="2.2"/>
      <path d="M126 220Q200 200 262 204T398 220Q380 236 352 230Q334 244 312 232Q288 246 262 234Q236 246 212 232Q190 244 170 230Q146 236 126 220Z" fill="url(#sk-g)"/>
      <path d="M190 212H334V204H190ZM198 204H326V196H198ZM206 196H318V189H206Z" fill="url(#sk-p)" stroke="#c9b68a" stroke-width="1"/>
      ${rep([212, 234, 256, 278, 300], (x) => `<rect x="${x}" y="128" width="11" height="58" fill="url(#sk-p)"/><path d="M${x + 3.5} 130V185M${x + 7.5} 130V185" stroke="#c9b68a" stroke-width=".9"/><path d="M${x - 3} 189V185H${x + 14}V189ZM${x - 3} 124H${x + 14}L${x + 11} 130H${x}Z" fill="#e0b548"/>`)}
      <path d="M204 124H320V114H204Z" fill="url(#sk-p)"/><path d="M204 114H320" stroke="#e0b548" stroke-width="3"/>${rep(range(8), (i) => `<circle cx="${212 + i * 14.3}" cy="119" r="2.4" fill="#e0b548"/>`)}
      <path d="M214 113C214 74 240 56 262 54C284 56 310 74 310 113Z" fill="url(#sk-d)"/><path d="M238 113C238 82 250 64 262 55M262 55V113M286 113C286 82 274 64 262 55" stroke="#fff4cf" stroke-width="1.8" fill="none"/><path d="M262 55V36" stroke="#d8a93c" stroke-width="3"/><path d="M262 18Q262 30 273 30Q262 30 262 42Q262 30 251 30Q262 30 262 18Z" fill="#f3cf64" stroke="#d8a93c" stroke-width="1"/>
      ${rep([[168, 208, 1], [358, 210, .9], [182, 212, .7]], ([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-2 4V-10H2V4Z" fill="#9b7a5a"/><path d="M0 -44C14 -34 14 -12 0 -8C-14 -12 -14 -34 0 -44Z" fill="#7cc596"/><path d="M0 -38V-10M0 -24L6 -30M0 -18L-6 -25" stroke="#4d9c70" stroke-width="1.2"/></g>`)}
      ${cloud(150, 282, .8)}${cloud(370, 296, .85)}${cloud(250, 318, .6)}` },
    { slot: 'r', vb: '0 0 200 200', svg: `${cloud(118, 62, 1.2)}${cloud(78, 128, .9)}${cloud(150, 156, 1)}` },
    { slot: 'tr', vb: '0 0 200 200', svg: `<defs>${lg('sk-o', ['#f7dc86', '#cf9f35'])}${rg('sk-k', '#fff8dc', '#f0c95a')}</defs>
      <g transform="translate(100 100)" fill="none"><circle r="84" stroke="url(#sk-o)" stroke-width="5"/><circle r="76" stroke="#dcb450" stroke-width="1.4"/>${rep(range(36), (i) => `<path transform="rotate(${i * 10})" d="M0 -83V${i % 3 ? -78 : -72}" stroke="#b98a2c" stroke-width="1.4"/>`)}
      <ellipse rx="84" ry="26" transform="rotate(-24)" stroke="url(#sk-o)" stroke-width="4"/><ellipse rx="84" ry="26" transform="rotate(38)" stroke="#b3a3ea" stroke-width="3.4"/><ellipse rx="30" ry="84" transform="rotate(12)" stroke="#dcb450" stroke-width="2.4"/>
      <circle r="15" fill="url(#sk-k)" stroke="#cf9f35" stroke-width="1.6"/>${rep(range(8), (i) => `<path transform="rotate(${i * 45})" d="M-3 -18L0 ${i % 2 ? -25 : -32}L3 -18Z" fill="#eec152"/>`)}<circle cx="66" cy="-52" r="6" fill="#b3a3ea"/><circle cx="-76" cy="34" r="5" fill="#f0c95a"/></g>` },
  ],
};
