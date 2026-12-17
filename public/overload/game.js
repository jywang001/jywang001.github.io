/* 画面、手感、音效、流程。规则全部在 core.js */
const $ = id => document.getElementById(id), { BALLS, MODS } = Core;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ovl_' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('ovl_' + k, JSON.stringify(v)) } catch {} } };
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- 音效：全部实时合成 ---------- */
const snd = (() => {
  let ac, out, nz, muted = store.get('mute', false), hum, humG, humF;
  const SC = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24];
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : .6;
    const cp = ac.createDynamicsCompressor(); out.connect(cp); cp.connect(ac.destination);
    nz = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    hum = ac.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 48; humF = ac.createBiquadFilter(); humF.frequency.value = 120; humG = ac.createGain(); humG.gain.value = 0; hum.connect(humF); humF.connect(humG); humG.connect(out); hum.start();
  }
  function tone(f, o = {}) {
    if (!ac) return; const { t = 'triangle', d = .3, v = .3, at = 0, to } = o, n = ac.currentTime + at, os = ac.createOscillator(), g = ac.createGain();
    os.type = t; os.frequency.setValueAtTime(f, n); if (to) os.frequency.exponentialRampToValueAtTime(to, n + d);
    g.gain.setValueAtTime(.0001, n); g.gain.linearRampToValueAtTime(v, n + .005); g.gain.exponentialRampToValueAtTime(.0001, n + d);
    os.connect(g); g.connect(out); os.start(n); os.stop(n + d + .02);
  }
  function noise(o = {}) {
    if (!ac) return; const { d = .3, v = .3, f = 800, to, q = 1, ty = 'lowpass', at = 0 } = o, n = ac.currentTime + at, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = nz; s.loop = true; fl.type = ty; fl.Q.value = q; fl.frequency.setValueAtTime(f, n); if (to) fl.frequency.exponentialRampToValueAtTime(to, n + d);
    g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0001, n + d); s.connect(fl); fl.connect(g); g.connect(out); s.start(n); s.stop(n + d);
  }
  const N = i => 261.63 * Math.pow(2, SC[Math.min(i, SC.length - 1)] / 12);
  return {
    init, get muted() { return muted },
    toggle() { muted = !muted; store.set('mute', muted); if (out) out.gain.value = muted ? 0 : .6 },
    plop(i) { const f = N(i); tone(f, { d: .5, v: .34 }); tone(f * 2, { t: 'sine', d: .35, v: .16 }); tone(f * 3.01, { t: 'sine', d: .12, v: .08 }); noise({ d: .12, v: .22, f: 2400, to: 300 }); tone(150, { t: 'sine', d: .12, to: 60, v: .4 }) },
    zone(z) { tone(z === 2 ? 220 : 330, { t: 'sawtooth', d: .4, to: z === 2 ? 440 : 880, v: .13 }) },
    rise(ms) { tone(160, { t: 'sawtooth', d: ms / 1000, to: 900, v: .09 }); noise({ d: ms / 1000, v: .06, f: 400, to: 5000, ty: 'bandpass', q: 3 }) },
    beat(h) { tone(62, { t: 'sine', d: .16, to: 38, v: h ? .85 : .5 }); tone(58, { t: 'sine', d: .14, to: 36, v: h ? .6 : .35, at: .16 }) },
    hum(v) { if (ac) { humG.gain.setTargetAtTime(v, ac.currentTime, .15); humF.frequency.setTargetAtTime(90 + v * 900, ac.currentTime, .15) } },
    perfect() { [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => { const f = 261.63 * Math.pow(2, s / 12); tone(f, { d: 1.8, v: .2, at: i * .055 }); tone(f * 2, { t: 'sine', d: 1.2, v: .1, at: i * .055 }) }); tone(65, { t: 'sine', d: .9, to: 32, v: .9 }); noise({ d: 1.1, v: .22, f: 9000, to: 2000, ty: 'highpass' }) },
    boom() { noise({ d: 1.5, v: .95, f: 3500, to: 45 }); tone(120, { t: 'square', d: .9, to: 24, v: .45 }); for (let i = 0; i < 9; i++) tone(rnd(1800, 5200), { d: .18, v: .08, at: rnd(0, .35) }); tone(440, { t: 'sawtooth', d: 1.3, to: 50, v: .13, at: .08 }) },
    slam(i) { tone(110 * Math.pow(1.26, i), { t: 'square', d: .22, to: 50, v: .28 }); tone(392 * Math.pow(1.26, i), { d: .5, v: .28 }); noise({ d: .16, v: .4, f: 3000, to: 200 }) },
    tick(p) { tone(600 + p * 1400, { t: 'square', d: .035, v: .06 }) },
    coin(i) { tone(988 + i * 24, { t: 'square', d: .05, v: .08 }); tone(1318 + i * 30, { t: 'square', d: .14, v: .08, at: .045 }) },
    buy() { tone(523, { d: .1 }); tone(784, { d: .22, at: .06 }) }, no() { tone(130, { t: 'square', d: .13, v: .14 }) },
    burn() { noise({ d: .6, v: .5, f: 600, to: 4500, ty: 'bandpass' }); tone(300, { t: 'sawtooth', d: .4, to: 50, v: .15 }) },
    fail() { [392, 330, 262, 196].forEach((f, i) => tone(f, { d: .4, at: i * .14, v: .22 })) },
    shield() { tone(1200, { d: .7, v: .25 }); tone(1800, { t: 'sine', d: .9, v: .2 }); noise({ d: .25, v: .3, f: 5000, to: 900 }) },
  };
})();
const buzz = p => { try { navigator.vibrate?.(p) } catch {} };

/* ---------- 画布：液体、球、粒子 ---------- */
const cv = $('cv'), fx = $('fx'), g = cv.getContext('2d'), f = fx.getContext('2d');
let W = 0, H = 0, J = { x: 0, y: 0, w: 1, h: 1, b: 1 };
const V = { heat: 0, col: [70, 190, 255], balls: [], parts: [], rings: [], txt: [], coins: [], bub: [], cracks: null, shake: 0, flash: 0, flashC: '255,255,255', ts: 1, stop: 0, num: 0, drop: null, dead: 0, beat: 0, t: 0 };
const NS = 30, sh = new Float32Array(NS), sv = new Float32Array(NS);
function layout() {
  const a = $('app').getBoundingClientRect(), j = $('jar').getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  W = a.width; H = a.height;
  for (const c of [cv, fx]) { c.width = W * d; c.height = H * d; c.getContext('2d').setTransform(d, 0, 0, d, 0, 0) }
  const w = Math.min(j.width - 96, j.height * .8, 215), x = j.left - a.left + (j.width - w - 30) / 2, y = j.top - a.top + 46;
  J = { x, y, w, b: j.bottom - a.top - 12 }; J.h = J.b - J.y;
}
addEventListener('resize', layout);
const lvl = h => J.b - clamp(h / (S ? S.maxHeat : 10), 0, 1.12) * J.h * .86;
const surfAt = x => { const i = clamp((x - J.x) / J.w * (NS - 1), 0, NS - 1.001), k = i | 0; return lvl(V.heat) + sh[k] + (sh[k + 1] - sh[k]) * (i - k) };
const splash = (x, p) => { const i = clamp(Math.round((x - J.x) / J.w * (NS - 1)), 0, NS - 1); for (let k = -3; k <= 3; k++) if (sv[i + k] !== undefined) sv[i + k] += p * (1 - Math.abs(k) / 4) };
function burst(x, y, n, sp, cs, o = {}) { for (let i = 0; i < n; i++) { const a = o.up ? rnd(-2.6, -.54) : rnd(0, 6.283), v = sp * rnd(.25, 1); V.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(1.5, o.r || 4), l: 1, d: rnd(.6, 1.8), c: cs[i % cs.length], g: o.g ?? 700 }) } if (V.parts.length > 500) V.parts.splice(0, V.parts.length - 500) }
const ring = (x, y, c, s = 700) => V.rings.push({ x, y, r: 8, c, s, l: 1 });
const pop = (x, y, s, c, z = 26) => V.txt.push({ x, y, s, c, z, l: 1 });
const shake = n => { if (!calm) V.shake = Math.max(V.shake, n) };
const flash = (n, c = '255,255,255') => { V.flash = calm ? n * .25 : n; V.flashC = c };
const zcol = () => { if (!S) return [70, 190, 255]; const z = Core.zone(S.heat, S.maxHeat); return V.dead ? [110, 25, 30] : z === 5 ? [255, 222, 130] : z === 3 ? [255, 62, 66] : z === 2 ? [255, 160, 48] : [70, 190, 255] };

function drawBall(c, x, y, r, id, hid) {
  const b = BALLS[id], col = hid ? '#5b6d75' : b.c, gr = c.createRadialGradient(x - r * .35, y - r * .4, r * .08, x, y, r);
  gr.addColorStop(0, '#fff'); gr.addColorStop(.42, col); gr.addColorStop(.75, col); gr.addColorStop(1, 'rgba(0,0,0,.6)');
  c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.fillStyle = '#081016'; c.font = `700 ${r * .95}px "DIN Alternate","Bahnschrift","PingFang SC",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(hid ? '?' : b.g, x, y + 1);
}
function jarPath(c) { const { x, y, w, b } = J, r = 30; c.beginPath(); c.moveTo(x - 8, y - 6); c.quadraticCurveTo(x, y - 4, x, y + 10); c.lineTo(x, b - r); c.quadraticCurveTo(x, b, x + r, b); c.lineTo(x + w - r, b); c.quadraticCurveTo(x + w, b, x + w, b - r); c.lineTo(x + w, y + 10); c.quadraticCurveTo(x + w, y - 4, x + w + 8, y - 6) }

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const real = Math.min(.034, (now - last) / 1000 || 0); last = now;
  let dt = real * V.ts; if (V.stop > 0) { V.stop -= real; dt = 0 } V.t += dt;
  step(dt, real); paint();
}
function step(dt, real) {
  V.shake = Math.max(0, V.shake - real * 34); V.flash = Math.max(0, V.flash - real * 2.6);
  const tc = zcol(); for (let i = 0; i < 3; i++) V.col[i] += (tc[i] - V.col[i]) * Math.min(1, real * 9);
  document.documentElement.style.setProperty('--z', V.col.map(v => v | 0).join(','));
  if (S) {
    V.heat += (S.heat - V.heat) * Math.min(1, dt * 9);
    const goal = V.numTo ?? Core.scoreOf(S), p = V.num; V.num += (goal - V.num) * Math.min(1, real * 12); if (Math.abs(goal - V.num) < .6) V.num = goal;
    if ((p | 0) !== (V.num | 0)) $('num').textContent = Math.round(V.num).toLocaleString();
    const hot = S.phase === 'PLAYING' ? Core.zone(S.heat, S.maxHeat) : 1;
    if (hot >= 2) { V.beat -= real; if (V.beat <= 0) { V.beat = hot === 3 ? .6 : 1; snd.beat(hot === 3); if (hot === 3) shake(3) } if (Math.random() < dt * hot * 9) V.bub.push({ x: rnd(J.x + 10, J.x + J.w - 10), y: J.b - 6, r: rnd(2, 6), v: rnd(60, 150) }) }
    else if (Math.random() < dt * 1.5) V.bub.push({ x: rnd(J.x + 10, J.x + J.w - 10), y: J.b - 6, r: rnd(1, 3), v: rnd(30, 60) });
  }
  for (let k = 0; k < 2; k++) for (let i = 0; i < NS; i++) { const l = sh[i - 1] ?? sh[i], r = sh[i + 1] ?? sh[i]; sv[i] += ((l + r - 2 * sh[i]) * 220 - sh[i] * 34) * dt / 2; sv[i] *= 1 - 1.6 * dt; sh[i] = clamp(sh[i] + sv[i] * dt / 2, -34, 34) }
  if (V.drop) { const d = V.drop; if (d.fall) { d.k += dt / d.dur; const e = d.k * d.k, y1 = Math.min(lvl(V.heat), J.b - 16); d.y = d.y0 + (y1 - d.y0) * Math.min(1, e); if (d.k >= 1) { const r = d.done; V.drop = null; r() } } else { d.k += real; d.x = d.x0 + (calm ? 0 : Math.sin(d.k * 70) * (1 + d.k * 5)) } }
  const B = V.balls, R = J.w * .085;
  for (const b of B) {
    const s = surfAt(b.x), under = b.y - (s + R * .5); b.vy += (under > 0 ? -Math.min(620, under * 14) : 900) * dt; b.vx += rnd(-60, 60) * dt * (S && S.heat >= S.maxHeat - 2 ? 8 : 1);
    const q = Math.exp(-dt * (under > 0 ? 3.2 : .4)); b.vx *= q; b.vy *= q; b.x += b.vx * dt; b.y += b.vy * dt;
  }
  for (let it = 0; it < 3; it++) {
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01; if (d < R * 2) { const o = (R * 2 - d) / 2; dx /= d; dy /= d; a.x -= dx * o; a.y -= dy * o; b.x += dx * o; b.y += dy * o; const v = (b.vx - a.vx) * dx + (b.vy - a.vy) * dy; if (v < 0) { a.vx += dx * v * .6; a.vy += dy * v * .6; b.vx -= dx * v * .6; b.vy -= dy * v * .6 } } }
    for (const b of B) { if (b.x < J.x + R + 2) { b.x = J.x + R + 2; b.vx = Math.abs(b.vx) * .5 } if (b.x > J.x + J.w - R - 2) { b.x = J.x + J.w - R - 2; b.vx = -Math.abs(b.vx) * .5 } if (b.y > J.b - R - 3) { b.y = J.b - R - 3; b.vy = -Math.abs(b.vy) * .3 } }
  }
  V.bub = V.bub.filter(b => (b.y -= b.v * dt) > surfAt(b.x));
  V.parts = V.parts.filter(p => { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; return (p.l -= dt * p.d) > 0 });
  V.rings = V.rings.filter(r => { r.r += r.s * dt; return (r.l -= dt * 1.7) > 0 });
  V.txt = V.txt.filter(t => { t.y -= 70 * real * t.l; return (t.l -= real * 1.15) > 0 });
  V.coins = V.coins.filter(c => { c.t += real / c.d; if (c.t >= 1) { c.hit(); return false } return true });
}
function paint() {
  g.clearRect(0, 0, W, H); f.clearRect(0, 0, W, H); if (!S) return;
  const c = V.col.map(v => v | 0).join(','), sx = rnd(-V.shake, V.shake), sy = rnd(-V.shake, V.shake), lv = lvl(V.heat), max = S.maxHeat;
  g.save(); g.translate(sx, sy);
  const gl = g.createRadialGradient(J.x + J.w / 2, J.b - J.h * .35, 10, J.x + J.w / 2, J.b - J.h * .35, J.w * 1.5); gl.addColorStop(0, `rgba(${c},${.14 + .02 * V.heat})`); gl.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gl; g.fillRect(0, 0, W, H);
  g.save(); jarPath(g); g.clip();
  g.fillStyle = 'rgba(160,215,230,.04)'; g.fillRect(J.x, J.y - 6, J.w, J.h + 6);
  const lg = g.createLinearGradient(0, lv, 0, J.b); lg.addColorStop(0, `rgba(${c},.85)`); lg.addColorStop(1, `rgba(${c},.28)`);
  const path = () => { g.beginPath(); for (let i = 0; i < NS; i++) g[i ? 'lineTo' : 'moveTo'](J.x + i / (NS - 1) * J.w, lv + sh[i]) };
  if (V.heat > .03) { path(); g.lineTo(J.x + J.w, J.b); g.lineTo(J.x, J.b); g.fillStyle = lg; g.fill(); path(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.stroke() }
  g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1; for (const b of V.bub) { g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.stroke() }
  for (const b of V.balls) drawBall(g, b.x, b.y, J.w * .085, b.id);
  g.restore();
  jarPath(g); g.strokeStyle = 'rgba(205,238,245,.6)'; g.lineWidth = 3; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.roundRect(J.x + 9, J.y + 18, 7, J.h - 60, 4); g.fill();
  g.textBaseline = 'middle'; g.textAlign = 'left'; if (S.phase === 'SETTLE' || S.phase === 'MELTDOWN') g.globalAlpha = .18;
  for (let i = 1; i <= max; i++) {
    const y = lvl(i), z = Core.zone(i, max), on = V.heat >= i - .3, cc = z === 5 ? '255,224,138' : z === 3 ? '255,80,80' : z === 2 ? '255,165,60' : '160,215,230';
    g.strokeStyle = `rgba(${cc},${on || z > 1 ? .95 : .4})`; g.lineWidth = z > 1 ? 3 : 1.5; g.beginPath(); g.moveTo(J.x + J.w - (z > 1 ? 20 : 9), y); g.lineTo(J.x + J.w, y); g.stroke();
    if (z > 1) { const now = S.heat === i; g.fillStyle = `rgba(${cc},${on ? 1 : .6})`; g.font = `700 ${now ? 28 : z === 5 ? 23 : 18}px "DIN Alternate","Bahnschrift",sans-serif`; g.fillText('×' + z, J.x + J.w + 9, y) }
  }
  if (S.heat < max - 2 || S.heat > max) { g.fillStyle = `rgb(${c})`; g.font = '700 22px "DIN Alternate","Bahnschrift",sans-serif'; g.fillText(S.heat + '°', J.x + J.w + 9, clamp(lv, lvl(max) - 24, J.b - 12)) }
  g.globalAlpha = 1;
  if (S.shields.length) { g.strokeStyle = `rgba(255,233,168,${.5 + .3 * Math.sin(V.t * 5)})`; g.lineWidth = 3; g.beginPath(); g.roundRect(J.x - 11, J.y - 14, J.w + 22, J.h + 25, 36); g.stroke() }
  if (V.cracks) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.6; for (const p of V.cracks) { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.stroke() } }
  if (V.drop) { if (V.drop.fall) for (let i = 4; i > 0; i--) { g.globalAlpha = .09 * (5 - i); g.fillStyle = BALLS[V.drop.id].c; g.beginPath(); g.arc(V.drop.x, V.drop.y - i * 13, J.w * .085 * (1 - i * .12), 0, 7); g.fill() } g.globalAlpha = 1; drawBall(g, V.drop.x, V.drop.y, J.w * (V.drop.hid ? .115 : .095), V.drop.id, V.drop.hid) }
  g.restore();
  f.save(); f.translate(sx, sy); f.globalCompositeOperation = 'lighter';
  for (const p of V.parts) { f.globalAlpha = Math.min(1, p.l * 1.6); f.fillStyle = p.c; f.beginPath(); f.arc(p.x, p.y, p.r * (.4 + p.l * .6), 0, 7); f.fill() }
  for (const r of V.rings) { f.globalAlpha = r.l; f.strokeStyle = r.c; f.lineWidth = 12 * r.l; f.beginPath(); f.arc(r.x, r.y, r.r, 0, 7); f.stroke() }
  f.globalCompositeOperation = 'source-over'; f.globalAlpha = 1; f.fillStyle = '#ffe08a';
  for (const k of V.coins) { if (k.t < 0) continue; const e = k.t * k.t * (3 - 2 * k.t), x = k.x + (k.x1 - k.x) * e + Math.sin(e * 3.14) * k.o, y = k.y + (k.y1 - k.y) * e; f.beginPath(); f.arc(x, y, 6, 0, 7); f.fill() }
  f.textAlign = 'center'; f.textBaseline = 'middle'; f.lineWidth = 5; f.strokeStyle = 'rgba(4,10,14,.85)'; f.lineJoin = 'round';
  for (const t of V.txt) { f.globalAlpha = Math.min(1, t.l * 2.2); const z = t.z * (1 + Math.max(0, t.l - .85) * 5); f.font = `700 ${z}px "DIN Alternate","Bahnschrift","PingFang SC",sans-serif`; f.strokeText(t.s, t.x, t.y); f.fillStyle = t.c; f.fillText(t.s, t.x, t.y) }
  f.restore(); f.globalAlpha = 1;
  if (V.flash > 0) { f.fillStyle = `rgba(${V.flashC},${Math.min(.95, V.flash)})`; f.fillRect(0, 0, W, H) }
}

/* ---------- 界面 ---------- */
let S = null, busy = false, queued = false, skipFn = null, canSkip = false, burning = false, pickMod = false, lockUntil = 0, screen = 'title';
const ballHtml = (id, big) => `<span class="ball ${big ? 'big' : ''}" style="--c:${BALLS[id].c}">${BALLS[id].g}</span>`;
const order = Object.keys(BALLS), group = a => order.map(id => [id, a.filter(b => b.id === id).length]).filter(x => x[1]);
const wait = (ms, skippable) => new Promise(r => { const end = () => { clearTimeout(t); skipFn = null; r() }, t = setTimeout(end, ms); skipFn = skippable ? end : null });
let tipT; const tip = s => { $('tip').textContent = s; $('tip').classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => $('tip').classList.remove('on'), 1500) };
const mid = (cls, html) => { const d = document.createElement('div'); d.className = cls + ' slam'; d.innerHTML = html; $('mid').append(d); return d };

function render() {
  $('app').className = screen === 'title' ? 'title' : S.phase === 'SETTLE' || S.phase === 'MELTDOWN' ? 'dim' : '';
  const st = S.stage;
  $('pips').innerHTML = S.endless ? `<b class="gold">无尽 ${st}</b>` : Array.from({ length: 7 }, (_, i) => `<i class="${i + 1 < st ? 'ok' : i + 1 === st ? 'now' : ''}"></i>`).join('');
  $('fuses').innerHTML = [0, 1, 2].map(i => `<i class="${i < S.fuses ? '' : 'off'}"></i>`).join('');
  $('mods').innerHTML = [0, 1, 2].map(i => S.mods[i] ? `<button class="mod on" data-tip="${MODS[S.mods[i]].n}：${MODS[S.mods[i]].d}">${MODS[S.mods[i]].g}</button>` : '<span class="mod"></span>').join('');
  $('credits').textContent = S.credits;
  const sc = Core.scoreOf(S), ok = sc >= S.target, z = Core.zone(S.heat, S.maxHeat), o = Core.odds(S), play = S.phase === 'PLAYING';
  $('num').classList.toggle('ok', ok); $('bar').classList.toggle('ok', ok); $('bar').firstChild.style.transform = `scaleX(${Math.min(1, sc / S.target)})`;
  $('formula').innerHTML = S.base ? `${S.base} <b>×${z}</b>${S.gm > 1 ? ` <b class="gold">×${S.gm}</b>` : ''}${S.nextMult > 1 ? ' <b class="gold">下颗 ×2</b>' : ''}` : '';
  $('gt').textContent = S.target; $('gl').textContent = ok && sc > S.target ? `超额 +${sc - S.target}` : '';
  const pc = v => v > 0 && v < 1 ? '1%' : Math.round(v) + '%';
  $('oB').style.width = o.bust + '%'; $('oP').style.width = o.perfect + '%';
  $('oB').textContent = o.bust >= 22 ? '爆炉 ' + pc(o.bust) : o.bust ? pc(o.bust) : ''; $('oP').textContent = o.perfect >= 22 ? '×5 ' + pc(o.perfect) : o.perfect ? pc(o.perfect) : '';
  $('oS').textContent = !o.n ? '袋子空了' : S.shields.length ? '保险生效' : o.bust + o.perfect > 72 ? '' : '安全';
  $('draw').disabled = play && !o.n; $('draw').className = play ? (z === 3 ? 'beat2' : z === 2 ? 'beat1' : '') : '';
  $('cash').textContent = sc ? (ok ? `见好就收 +${Core.gainOf(sc, S.target, S.stage)}` : `还差 ${S.target - sc}`) : '见好就收'; $('cash').classList.toggle('ok', ok && play);
  const left = Object.fromEntries(group(S.pile));
  $('bag').innerHTML = `<div class="left">袋中 ${S.pile.length}</div>` + group(S.master).map(([id]) => { const n = left[id] || 0, br = Core.branches(S, id), c = !n ? 'gone' : br.some(r => r.perfect) ? 'perf' : br.some(r => r.bust) ? 'bust' : ''; return `<button class="br ${play || !n ? c : ''}" data-tip="${BALLS[id].n}：${BALLS[id].d}">${ballHtml(id)}<span>×${n}</span></button>` }).join('')
    + (S.slot ? `<button id="slot" data-act="slot">${ballHtml(S.slot.id)}<span>投入</span></button>` : '');
  guide();
  snd.hum(play && z === 3 ? .16 : play && z === 2 ? .08 : 0);
}
/* ---------- 新手引导：第一局边玩边讲，一次一句，不挡操作 ---------- */
let lesson = false;
const STEPS = [
  ['#draw', '点这里抽一颗丢进炉子<br>球上的数字 = 升几度'],
  ['#jar', '<b>超过 10 度就爆炉</b>，这手分数全没<br>还断一根保险丝，断光 3 根就结束'],
  ['#score', '还差一点到目标，再抽一颗'],
  ['#cash', '够目标了，随时能收手过关<br>但越烫越值钱，正好 10 度 ×5'],
  ['#draw', '红条：爆炉概率，金条：正好 10 度<br>收手，还是再搏一颗？'],
];
function coach(sel, html, above) {
  const el = sel && document.querySelector(sel), c = $('coach'), h = $('halo');
  if (!el) { c.style.display = h.style.display = 'none'; return }
  const a = $('app').getBoundingClientRect(), r = el.getBoundingClientRect(), p = 5, l = Math.max(3, r.left - a.left - p);
  Object.assign(h.style, { display: 'block', left: l + 'px', top: r.top - a.top - p + 'px', width: (sel === '#jar' ? J.x + J.w + 46 - l : Math.min(r.width + p * 2, W - l - 3)) + 'px', height: r.height + p * 2 + 'px' });
  c.innerHTML = html + '<br><button data-act="skip">跳过引导</button>'; c.style.display = 'block';
  c.style.bottom = a.bottom - document.querySelector(above).getBoundingClientRect().top + 14 + 'px';
}
function guide() {
  if (!lesson) return coach();
  if (screen === 'shop') return burning || pickMod ? coach() : coach('#ov .cards', '花钱改造袋子，整局都有效', '#ov .go');
  if (screen !== 'play' || S.phase !== 'PLAYING') return coach();
  if (S.attempt > 1) return S.drawn.length ? coach() : coach('#fuses', '这手没成，保险丝可能会少一根<br>袋子和钱都还在，这关重来', '#draw');
  const st = STEPS[S.drawn.length];
  if (st) coach(st[0], st[1], st[0] === '#score' ? '#num' : '#draw'); else coach();
}
function endLesson() { lesson = false; store.set('taught', true); coach() }

function clearJar() { V.balls = []; V.cracks = null; V.dead = 0; V.heat = 0; V.num = 0; V.numTo = null; V.ts = 1; V.beat = 0; $('num').textContent = '0'; $('mid').innerHTML = '' }

/* ---------- 流程 ---------- */
function start(daily, teach) {
  lesson = !!teach;
  const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  S = Core.newGame(daily ? Core.hash('daily', day) : (Math.random() * 2 ** 32) >>> 0, daily, lesson); S.day = day;
  begin();
}
function begin() { $('ov').className = ''; screen = 'play'; clearJar(); busy = false; queued = false; canSkip = false; render() }

async function doDraw(slot) {
  if (screen !== 'play' || S.phase !== 'PLAYING') return;
  if (busy) { if (!slot && !lesson) queued = true; return }
  if (slot ? !S.slot : !S.pile.length) { snd.no(); return }
  busy = true; queued = false; coach(); $('draw').classList.add('hit'); setTimeout(() => $('draw').classList.remove('hit'), 80);
  const o = Core.odds(S), risk = slot ? 0 : o.bust, pz = Core.zone(S.heat, S.maxHeat), { s: N, ev } = Core.draw(S, slot), id = ev.ball.id, x0 = J.x + J.w * rnd(.35, .65);
  const hold = risk > 0 ? 170 + Math.min(480, risk * 8) : 0;
  V.drop = { id, x: x0, x0, y: J.y - 22, y0: J.y - 22, k: 0, hid: hold > 0 };
  if (hold) { snd.rise(hold); await wait(hold) }
  const big = ev.bust || ev.perfect || ev.saved;
  Object.assign(V.drop, { hid: false, k: 0, x: x0, dur: big ? .42 : .17 });
  await new Promise(r => { V.drop.done = r; V.drop.fall = true });
  const y = Math.min(lvl(V.heat), J.b - 14), n = S.drawn.length; S = N; buzz(12);
  const R = J.w * .085;
  if (!ev.saved) V.balls.push({ id, x: x0, y, vx: rnd(-60, 60), vy: 260 });
  splash(x0, 330 + Math.max(0, ev.dh) * 70); burst(x0, y, 10 + ev.h * 4 | 0 || 12, 260, [BALLS[id].c, '#fff'], { up: true });
  if (ev.saved) {
    V.num = Core.scoreOf(S); snd.shield(); ring(x0, y, '#ffe9a8'); flash(.5, '255,233,168'); shake(10); V.stop = .12; burst(x0, y, 50, 520, ['#ffe9a8', BALLS[id].c]); pop(J.x + J.w / 2, y - 40, '挡住了！', '#ffe9a8', 44); render(); await wait(350);
  } else if (ev.bust) return meltdown(ev);
  else {
    snd.plop(n); shake(2 + n * .5); render();
    pop(x0, y - 26, '+' + ev.y, ev.y >= 80 ? '#ffe08a' : '#fff', clamp(22 + ev.y / 5, 24, 52));
    if (ev.g) pop(J.x + J.w / 2, y - 66, `倍率 +${ev.g}`, '#ff7ac0', 32);
    if (ev.perfect) return perfect();
    const z = Core.zone(S.heat, S.maxHeat);
    if (z > pz) { snd.zone(z); ring(x0, y, `rgb(${zcol().join(',')})`); pop(J.x + J.w / 2, lvl(S.heat) - 60, '×' + z, z === 3 ? '#ff5a5a' : '#ffb347', z === 3 ? 76 : 60); flash(z === 3 ? .35 : .18, zcol().join(',')); shake(z * 3); V.stop = .05 }
    await wait(50);
  }
  busy = false;
  if (queued) { queued = false; if (Core.odds(S).bust === 0 && S.pile.length) doDraw() } // 连点只自动连投安全的球
}

async function perfect() {
  const x = J.x + J.w / 2, y = lvl(S.maxHeat);
  V.stop = .25; flash(1, '255,240,190'); snd.perfect(); buzz([40, 30, 90]); shake(16);
  await wait(230);
  for (let i = 0; i < 3; i++) ring(x, y, ['#fff', '#ffe08a', '#ffb347'][i], 500 + i * 330);
  burst(x, y, 170, 900, ['#fff', '#ffe08a', '#ffb347', '#7fe9ff'], { r: 6, g: 500 }); for (let i = 0; i < NS; i++) sv[i] += rnd(-300, 300);
  mid('h gold', '完美临界'); await wait(380); tally();
}
async function doCash() {
  if (busy || screen !== 'play' || S.phase !== 'PLAYING') return;
  const sc = Core.scoreOf(S);
  if (sc < S.target && S.pile.length && !doCash.sure) { snd.no(); shake(4); tip(sc ? `还差 ${S.target - sc}，再点一次会烧保险丝` : '先抽一颗'); if (sc) { doCash.sure = true; setTimeout(() => doCash.sure = false, 1500) } return }
  doCash.sure = false; busy = true; tally();
}
function nearMiss(force) {
  const nb = S.pile[0]; if (!nb || (!force && S.heat < S.maxHeat - 2)) return;
  const b = BALLS[nb.id], br = Core.branches(S, nb.id); let t = '';
  if (!force) t = br.length > 1 ? '，听天由命' : br[0].bust ? '，会爆。收得漂亮' : br[0].perfect ? '，正好临界 ×5' : '，还能再贪';
  mid('p', ballHtml(nb.id) + `<span>${force ? '再下一颗' : '下一颗'}是${b.n}${t}</span>`);
}
async function tally() {
  const snap = S, { s: N, ev } = Core.settle(S); $('mid').innerHTML = ''; S.phase = 'SETTLE'; render();
  const cx = W / 2, ny = $('num').getBoundingClientRect(), cy = ny.top - $('app').getBoundingClientRect().top + 30;
  canSkip = true; V.numTo = ev.base; V.num = 0;
  if (ev.perfect) mid('h gold', '完美临界');
  const big = mid('x', ev.base); snd.slam(0); shake(5); await wait(300, true);
  const hit = async (m, i, c) => { big.remove(); big.innerHTML = `<span class="${c}">×${m}</span>`; $('mid').append(big); V.numTo = Math.floor(V.numTo * m + 1e-6); snd.slam(i); shake(6 + i * 4); buzz(25); flash(.12 * i, zcol().join(',')); burst(cx, cy - 190, 30 + i * 22, 420 + i * 130, [`rgb(${zcol().join(',')})`, '#fff']); await wait(380, true) };
  if (ev.zone > 1) await hit(ev.zone, 2, '');
  if (ev.gm > 1) await hit(ev.gm, 4, 'gold');
  V.numTo = ev.score; big.innerHTML = `<span class="${ev.pass ? 'gold' : 'red'}">${ev.score.toLocaleString()}</span>`; big.classList.remove('slam'); void big.offsetWidth; big.classList.add('slam');
  for (let i = 0; i < 10; i++) setTimeout(() => snd.tick(i / 10), i * 28);
  if (ev.pass) {
    const ratio = ev.score / ev.target, tier = ratio >= 8 ? '熔穿天际' : ratio >= 4 ? '超临界' : ratio >= 2 ? '过载' : '过关';
    mid('h gold', tier + (ratio >= 1.5 ? ` ${ratio.toFixed(1)} 倍` : '')); snd.slam(ratio >= 4 ? 6 : 4); shake(Math.min(24, 5 + ratio * 2)); ring(cx, cy - 190, '#ffe08a', 800);
    burst(cx, cy - 190, Math.min(220, 40 + ratio * 24), 500 + Math.min(600, ratio * 60), ['#ffe08a', '#fff', '#ffb347'], { r: 5 });
    if (ev.fuse) mid('p txt gold', '保险丝 +1');
    if (!ev.perfect) nearMiss();
    const cr = $('credits').getBoundingClientRect(), a = $('app').getBoundingClientRect(), nC = Math.min(26, 6 + ev.gain / 20 | 0), c0 = snap.credits;
    for (let i = 0; i < nC; i++) V.coins.push({ x: cx + rnd(-70, 70), y: cy - 150 + rnd(-30, 30), x1: cr.left - a.left + 8, y1: cr.top - a.top + 12, o: rnd(-90, 90), t: -i * .07 - .4, d: .5, hit() { snd.coin(i); const e = $('credits'); e.textContent = Math.round(c0 + ev.gain * (i + 1) / nC); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump') } });
    await wait(650); await wait(S.heat >= S.maxHeat - 2 && !ev.perfect ? 1700 : 1150, true);
    V.coins = []; S = N; record(); canSkip = false;
    if (ev.victory) return endScreen(true);
    shop();
  } else {
    snd.fail(); mid('h red', ev.mercy ? '临界保护，再来' : '功率不足'); nearMiss(); S = { ...snap, fuses: N.fuses, phase: 'SETTLE' }; render();
    await wait(500); await wait(1200, true); S = N; canSkip = false; retry();
  }
}
async function meltdown(ev) {
  const x = J.x + J.w / 2, y = J.b - J.h * .5; V.num = V.numTo = 0; $('num').textContent = '0'; render();
  V.stop = .12; flash(.95, '255,60,40'); snd.boom(); snd.hum(0); buzz([80, 40, 160]); shake(30); V.ts = .28; V.dead = 1;
  V.cracks = Array.from({ length: 11 }, (_, i) => { let a = i / 11 * 6.28 + rnd(-.2, .2), px = x, py = y; const p = [[px, py]]; for (let k = 0; k < 5; k++) { a += rnd(-.5, .5); px = clamp(px + Math.cos(a) * rnd(14, 38), J.x, J.x + J.w); py = clamp(py + Math.sin(a) * rnd(18, 46), J.y, J.b); p.push([px, py]) } return p });
  burst(x, y, 180, 1100, ['#ff4d4d', '#ffb347', '#fff', '#ff7a3c'], { r: 6 }); ring(x, y, '#ff5a3c', 1300); for (const b of V.balls) { b.vx = rnd(-700, 700); b.vy = rnd(-900, -200) }
  mid('h red', ev.over === 1 ? '就差 1 度' : `超了 ${ev.over} 度`);
  await wait(600); V.ts = 1; canSkip = true;
  if (ev.before) mid('p txt', `<span>烧掉了 <b class="red">${ev.before}</b> 分${ev.salvage ? `，回收 ${ev.salvage}` : ''}</span>`);
  nearMiss(true);
  await wait(400); await wait(1000, true); canSkip = false; retry();
}
function retry() { record(); if (S.fuses <= 0) return endScreen(false); S = Core.startRound(S); begin() }
function record() {
  store.set('best', Math.max(store.get('best', 0), S.best)); store.set('stage', Math.max(store.get('stage', 0), S.stage));
  if (S.daily) { const d = store.get('daily', {}); store.set('daily', { day: S.day, best: Math.max(d.day === S.day ? d.best : 0, S.best) }) }
}

/* ---------- 商店与结算页 ---------- */
function show(html, cls = '') { $('ov').innerHTML = html; $('ov').className = 'on ' + cls; $('mid').innerHTML = '' }
function shop(keep) {
  if (!keep) { burning = pickMod = false; lockUntil = performance.now() + 550 } screen = 'shop'; V.numTo = 0;
  const c = S.credits, m = S.offers.mod, pc = Core.purgeCost(S), rc = Core.rerollCost(S), canBurn = S.master.length > Core.MIN_BAG;
  show(`<div class="row"><h2>整备</h2><h2 class="gold">● ${c}</h2></div>
  <div class="cards">${S.offers.balls.map((id, i) => id ? `<button class="card ${c < BALLS[id].p ? 'poor' : ''}" data-act="ball" data-i="${i}">${ballHtml(id, 1)}<b>${BALLS[id].n}</b><small>${BALLS[id].d}</small><em>${BALLS[id].p}</em></button>` : '<span class="card sold"></span>').join('')}</div>
  ${m ? `<button class="wide ${c < MODS[m].p ? 'poor' : ''}" data-act="mod"><span class="mod on">${MODS[m].g}</span><div><b>${MODS[m].n}</b><small>${MODS[m].d}</small></div><em>${MODS[m].p}</em></button>` : ''}
  ${S.mods.length ? `<div class="row" style="justify-content:center">${S.mods.map((k, i) => `<button class="mod on ${pickMod ? 'burn' : ''}" data-act="rep" data-i="${i}" data-tip="${MODS[k].n}：${MODS[k].d}">${MODS[k].g}</button>`).join('')}${pickMod ? '<span>换掉哪个？</span>' : ''}</div>` : ''}
  <div class="row"><button class="wide ${burning ? 'burn' : ''} ${c < pc || !canBurn ? 'poor' : ''}" data-act="burn"><div><b>焚烧炉</b><small>${burning ? '点下面的球烧掉' : canBurn ? '永久删掉一颗球' : '至少留 5 颗'}</small></div><em>${pc}</em></button><button class="wide ${c < rc ? 'poor' : ''}" style="width:42%" data-act="roll"><div><b>换一批</b></div><em>${rc}</em></button></div>
  <div id="inv">${group(S.master).map(([id, n]) => `<button data-act="inv" data-id="${id}" data-tip="${BALLS[id].n}：${BALLS[id].d}">${ballHtml(id)}×${n}</button>`).join('')}</div>
  <span style="flex:1"></span><button class="go" data-act="next">下一关 · 目标 ${Core.targetOf(S.stage + 1).toLocaleString()}</button>`, burning ? 'burning' : '');
  if (keep) { $('ov').style.animation = 'none'; guide() } else { $('ov').style.animation = ''; setTimeout(guide, 260) }
}
function buy(n, sound = 'buy', el) { if (!n) { snd.no(); buzz(30); tip('资金不够'); return false } S = n; snd[sound](); buzz(15); if (el) { const r = el.getBoundingClientRect(), a = $('app').getBoundingClientRect(); burst(r.left - a.left + r.width / 2, r.top - a.top + r.height / 2, 34, 420, sound === 'burn' ? ['#ff5a3c', '#ffb347', '#ffe08a'] : ['#ffe08a', '#fff', '#7fe9ff']) } return true }
function endScreen(win) {
  screen = win ? 'win' : 'over'; if (lesson) endLesson(); lockUntil = performance.now() + 350; snd.hum(0);
  if (win) { snd.perfect(); for (let i = 0; i < 7; i++) setTimeout(() => burst(rnd(40, W - 40), rnd(80, H * .5), 60, 600, ['#ffe08a', '#7fe9ff', '#ff7ac0', '#fff'], { r: 5 }), i * 260) } else snd.fail();
  show(`<h1 class="${win ? 'gold' : 'red'}">${win ? '炉心征服' : '炉心熄灭'}</h1>
  <div class="stats"><span><b>${S.stage}</b>关卡</span><span><b>${S.best.toLocaleString()}</b>最高单手</span><span><b>${S.perfects}</b>完美临界</span></div>
  ${win ? '<button class="go" data-act="endless">进入无尽</button><button class="alt" data-act="again">再来一把</button>' : '<button class="go" data-act="again">再来一把</button>'}
  <button class="alt" data-act="share">战绩卡</button><button class="alt" data-act="title">主菜单</button>`, 'center');
}
function title() {
  screen = 'title'; S = Core.newGame(1); S.heat = 8; clearJar(); ['s1', 'ice', 's3', 'core', 's2', 's4', 'twin'].forEach((id, i) => V.balls.push({ id, x: J.x + 30 + i * 22, y: J.y + 20 + i * 8, vx: 0, vy: 0 })); S.phase = 'TITLE'; render(); const b = store.get('best', 0), d = store.get('daily', {}), n = new Date(), day = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
  show(`<h1>炉心临界</h1><h2 style="color:rgb(var(--z))">OVERLOAD</h2>${b ? `<div class="stats"><span><b>${b.toLocaleString()}</b>最高单手</span><span><b>${store.get('stage', 1)}</b>最远关卡</span></div>` : '<div style="height:26px"></div>'}<button class="go" data-act="play">点火</button><button class="alt" data-act="daily">每日挑战${d.day === day ? ` · 今日 ${d.best.toLocaleString()}` : ''}</button>${store.get('taught', false) ? '<button class="alt" data-act="teach">新手引导</button>' : ''}`, 'center title');
}
function shareCard() {
  const c = document.createElement('canvas'); c.width = 720; c.height = 960; const x = c.getContext('2d'), F = (s, t, X, Y, col, al = 'left') => { x.font = `700 ${s}px "DIN Alternate","Bahnschrift","PingFang SC","Microsoft YaHei",sans-serif`; x.fillStyle = col; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillText(t, X, Y) };
  x.fillStyle = '#071016'; x.fillRect(0, 0, 720, 960); const gr = x.createRadialGradient(360, 330, 20, 360, 330, 520); gr.addColorStop(0, 'rgba(255,90,60,.5)'); gr.addColorStop(1, 'rgba(255,90,60,0)'); x.fillStyle = gr; x.fillRect(0, 0, 720, 960);
  F(44, '炉心临界 OVERLOAD', 50, 90, '#e4f3f6'); F(150, S.best.toLocaleString(), 50, 320, '#ffe08a'); F(32, '最高单手分', 50, 370, '#9db4bc');
  F(60, `${S.stage}`, 50, 490, '#fff'); F(26, '到达关卡', 50, 530, '#9db4bc'); F(60, `×${S.bestMult}`, 280, 490, '#fff'); F(26, '最高倍率', 280, 530, '#9db4bc'); F(60, `${S.topHeat}°`, 510, 490, '#fff'); F(26, '最高温度', 510, 530, '#9db4bc');
  const r = Math.min(32, 1400 / S.master.length), per = Math.floor(620 / (r * 2.2)); S.master.slice().sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)).slice(0, per * 4).forEach((b, i) => drawBall(x, 50 + r + (i % per) * r * 2.2, 630 + Math.floor(i / per) * r * 2.2, r, b.id));
  F(28, S.daily ? `每日挑战 ${S.day}` : `种子 ${S.seed}`, 50, 910, '#9db4bc');
  const back = screen; show(`<img alt="战绩卡" src="${c.toDataURL('image/png')}"><div style="text-align:center">长按或右键保存图片</div><button class="go" data-act="back">返回</button>`); screen = 'share'; shareCard.back = back;
}

/* ---------- 输入 ---------- */
function act(a, el) {
  const i = +el?.dataset.i;
  if (a === 'slot') return doDraw(true);
  if (performance.now() < lockUntil) return;
  if (a === 'play') { snd.slam(3); start(false, !store.get('taught', false)) }
  else if (a === 'teach') { snd.slam(3); start(false, true) }
  else if (a === 'skip') endLesson();
  else if (a === 'daily') { snd.slam(3); start(true) }
  else if (a === 'again') { snd.slam(3); start(S.daily) } else if (a === 'title') title(); else if (a === 'share') shareCard();
  else if (a === 'back') { const w = shareCard.back === 'win'; endScreen(w) }
  else if (a === 'endless') { S.endless = true; shop() }
  else if (a === 'next') { if (lesson) endLesson(); snd.slam(2); S = Core.nextStage(S); begin() }
  else if (a === 'ball') { if (S.offers.balls[i] && buy(Core.buyBall(S, i), 'buy', el)) shop(true) }
  else if (a === 'mod') { if (!S.offers.mod) return; if (S.mods.length >= 3 && S.credits >= MODS[S.offers.mod].p) { pickMod = !pickMod; shop(true) } else if (buy(Core.buyMod(S), 'buy', el)) shop(true) }
  else if (a === 'rep') { if (pickMod) { if (buy(Core.buyMod(S, i), 'buy', el)) { pickMod = false; shop(true) } } else tip(el.dataset.tip) }
  else if (a === 'burn') { if (S.credits < Core.purgeCost(S)) return buy(null); burning = !burning && S.master.length > Core.MIN_BAG; shop(true) }
  else if (a === 'inv') { if (!burning) return tip(el.dataset.tip); if (buy(Core.purge(S, el.dataset.id), 'burn', el)) { burning = S.credits >= Core.purgeCost(S) && S.master.length > Core.MIN_BAG; shop(true) } }
  else if (a === 'roll') { if (buy(Core.reroll(S), 'tick')) { snd.coin(3); shop(true) } }
}
document.addEventListener('pointerdown', e => {
  snd.init(); if (e.button) return; const b = e.target.closest('button');
  if (b?.id === 'mute') { snd.toggle(); b.textContent = snd.muted ? '×' : '♪'; return }
  if (canSkip && skipFn) return skipFn();
  if (!b) return; if (b.id === 'draw') doDraw(); else if (b.id === 'cash') doCash(); else if (!b.dataset.act && b.dataset.tip) tip(b.dataset.tip);
});
// 覆盖层按钮用 click，避免切屏时同一次按下误触新按钮
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act, b) });
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(), sp = k === ' ' || k === 'enter';
  if (sp) e.preventDefault(); if (e.repeat) return; snd.init();
  if (canSkip && skipFn && sp) return skipFn();
  const click = a => { const el = $('ov').querySelector(a); if (el) act(el.dataset.act, el) };
  if (screen === 'play') { if (k === ' ') doDraw(); else if (k === 'enter' || k === 'c') doCash(); else if (k === 'm') doDraw(true) }
  else if (sp) click('.go');
  else if (screen === 'shop') { if ('123'.includes(k)) click(`[data-act=ball][data-i="${k - 1}"]`); else if (k === '4') click('[data-act=mod]'); else if (k === '5') click('[data-act=burn]'); else if (k === 'r') click('[data-act=roll]') }
});
$('mute').textContent = snd.muted ? '×' : '♪';
layout(); title(); requestAnimationFrame(frame);
