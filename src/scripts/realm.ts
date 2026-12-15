// Realm mode: while a track with a `realm` plays, the page takes on that track's look —
// colours (CSS in global.css), drifting background particles, and the tab icon.
// Pausing or switching to a track without a realm fades everything back.

import { SCENES } from './scenes';

export type Realm = 'breeze' | 'jade' | 'thunder' | 'bazaar' | 'tide' | 'ember' | 'frost' | 'sky';
type Pt = { x: number; y: number; vx: number; vy: number; r: number; a: number; s: number; ph: number; sp: number };
type Spec = {
  n: number; // particles per 1000×800 px
  cols: string[];
  spawn: (p: Pt, w: number, h: number, init: boolean) => void;
  step: (p: Pt, t: number, k: number, w: number, h: number) => void;
  draw: (c: CanvasRenderingContext2D, p: Pt, col: string, t: number) => void;
  icon: string; // favicon background
};

const root = document.documentElement;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- glow
// a canvas shadow blur is a per-draw gaussian and very slow; a cached radial sprite looks the same.
const glows = new Map<string, HTMLCanvasElement>();
function glow(c: CanvasRenderingContext2D, col: string, r: number) {
  let g = glows.get(col);
  if (!g) {
    g = document.createElement('canvas'); g.width = g.height = 64;
    const x = g.getContext('2d')!, grd = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, col); grd.addColorStop(.35, col + '99'); grd.addColorStop(1, col + '00');
    x.fillStyle = grd; x.fillRect(0, 0, 64, 64); glows.set(col, g);
  }
  c.drawImage(g, -r, -r, r * 2, r * 2);
}

// ---------------------------------------------------------------- shapes
function leaf(c: CanvasRenderingContext2D, r: number) {
  c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * 0.75, r, 0); c.quadraticCurveTo(0, r * 0.75, -r, 0); c.fill();
}
function seed(c: CanvasRenderingContext2D, r: number) {
  c.lineWidth = Math.max(1, r * 0.12); c.beginPath();
  c.moveTo(0, r * 0.9); c.lineTo(0, 0);
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.32; c.moveTo(0, 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.stroke(); c.beginPath(); c.arc(0, r * 0.9, r * 0.14, 0, 7); c.fill();
}
function petal(c: CanvasRenderingContext2D, r: number) {
  c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.9, -r * 0.6, r * 0.7, r * 0.6, 0, r);
  c.bezierCurveTo(-r * 0.7, r * 0.6, -r * 0.9, -r * 0.6, 0, -r); c.fill();
}
function lantern(c: CanvasRenderingContext2D, r: number) {
  c.beginPath(); c.ellipse(0, 0, r * 0.75, r, 0, 0, 7); c.fill();
  c.fillRect(-r * 0.4, -r * 1.15, r * 0.8, r * 0.25); c.fillRect(-r * 0.4, r * 0.9, r * 0.8, r * 0.25);
}
function sparkle(c: CanvasRenderingContext2D, r: number) {
  c.beginPath(); c.moveTo(0, -r);
  for (let i = 1; i <= 4; i++) { const a = -Math.PI / 2 + i * Math.PI / 2; c.quadraticCurveTo(0, 0, Math.cos(a) * r, Math.sin(a) * r); }
  c.fill();
}
function flake(c: CanvasRenderingContext2D, r: number) {
  c.lineWidth = Math.max(1, r * 0.16); c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, x = Math.cos(a) * r, y = Math.sin(a) * r;
    c.moveTo(0, 0); c.lineTo(x, y);
    const bx = Math.cos(a) * r * 0.55, by = Math.sin(a) * r * 0.55;
    c.moveTo(bx, by); c.lineTo(bx + Math.cos(a + 0.7) * r * 0.3, by + Math.sin(a + 0.7) * r * 0.3);
    c.moveTo(bx, by); c.lineTo(bx + Math.cos(a - 0.7) * r * 0.3, by + Math.sin(a - 0.7) * r * 0.3);
  }
  c.stroke();
}
function flame(c: CanvasRenderingContext2D, r: number) {
  c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.8, -r * 0.1, r * 0.7, r * 0.8, 0, r);
  c.bezierCurveTo(-r * 0.7, r * 0.8, -r * 0.8, -r * 0.1, 0, -r); c.fill();
}
function drop(c: CanvasRenderingContext2D, r: number) {
  c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.2, -r * 0.5, r * 0.75, 0, r * 0.75, r * 0.3);
  c.arc(0, r * 0.3, r * 0.75, 0, Math.PI); c.bezierCurveTo(-r * 0.75, 0, -r * 0.2, -r * 0.5, 0, -r); c.fill();
}
function sprout(c: CanvasRenderingContext2D, r: number) {
  c.lineWidth = Math.max(1, r * 0.16); c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, r); c.lineTo(0, -r * 0.1); c.stroke();
  c.save(); c.translate(-r * 0.4, -r * 0.3); c.rotate(-0.5); leaf(c, r * 0.5); c.restore();
  c.save(); c.translate(r * 0.4, -r * 0.45); c.rotate(0.5); leaf(c, r * 0.5); c.restore();
}

// ---------------------------------------------------------------- realms
const fromTop = (p: Pt, w: number, h: number, init: boolean) => { p.x = rnd(-40, w + 40); p.y = init ? rnd(-20, h) : rnd(-60, -10); };
const fromBottom = (p: Pt, w: number, h: number, init: boolean) => { p.x = rnd(0, w); p.y = init ? rnd(0, h + 20) : rnd(h + 10, h + 60); };

const R: Record<Realm, Spec> = {
  breeze: {
    n: 34, cols: ['#4fd1a5', '#8fdc6a', '#b6e3a0'], icon: '#4fd1a5',
    spawn: (p, w, h, init) => { p.x = init ? rnd(0, w) : rnd(-80, -20); p.y = rnd(0, h); p.vx = rnd(0.6, 1.4); p.vy = rnd(-0.15, 0.25); p.r = rnd(5, 11); p.s = Math.random() < 0.35 ? 1 : 0; },
    step: (p, t, k) => { p.x += p.vx * k; p.y += (p.vy + Math.sin(t / 900 + p.ph) * 0.5) * k; p.a += 0.02 * k; },
    draw: (c, p, col) => { c.fillStyle = col; c.strokeStyle = col; c.rotate(p.s ? Math.sin(p.a) * 0.4 : p.a); p.s ? seed(c, p.r * 1.2) : leaf(c, p.r); },
  },
  jade: {
    n: 16, cols: ['#f0a640', '#e8783a', '#f4c862'], icon: '#f0b54a',
    spawn: (p, w, h, init) => { fromBottom(p, w, h, init); p.vx = rnd(-0.08, 0.08); p.vy = -rnd(0.25, 0.55); p.r = rnd(7, 13); },
    step: (p, t, k) => { p.x += (p.vx + Math.sin(t / 1600 + p.ph) * 0.15) * k; p.y += p.vy * k; },
    draw: (c, p, col, t) => { c.globalAlpha *= 0.75 + 0.25 * Math.sin(t / 500 + p.ph); glow(c, col, p.r * 2.6); c.fillStyle = col; lantern(c, p.r); },
  },
  thunder: {
    n: 36, cols: ['#ff9cc8', '#f7b9d8', '#c9a8ff'], icon: '#a98bff',
    spawn: (p, w, h, init) => { fromTop(p, w, h, init); p.vx = rnd(0.3, 0.9); p.vy = rnd(0.5, 1.1); p.r = rnd(4, 8); },
    step: (p, t, k) => { p.x += (p.vx + Math.sin(t / 700 + p.ph) * 0.4) * k; p.y += p.vy * k; p.a += 0.025 * k; },
    draw: (c, p, col) => { c.fillStyle = col; c.rotate(p.a); c.scale(1, 0.6 + 0.4 * Math.abs(Math.cos(p.a * 1.3))); petal(c, p.r); },
  },
  bazaar: {
    n: 40, cols: ['#c4e36a', '#f2cf63', '#8fd06a'], icon: '#9fd65a',
    spawn: (p, w, h, init) => { fromBottom(p, w, h, init); p.vx = rnd(-0.15, 0.15); p.vy = -rnd(0.2, 0.5); p.r = rnd(1.8, 4); },
    step: (p, t, k) => { p.x += (p.vx + Math.sin(t / 800 + p.ph) * 0.35) * k; p.y += p.vy * k; },
    draw: (c, p, col, t) => { c.globalAlpha *= 0.55 + 0.45 * Math.sin(t / 380 + p.ph); glow(c, col, p.r * 3.2); c.fillStyle = col; c.beginPath(); c.arc(0, 0, p.r, 0, 7); c.fill(); },
  },
  tide: {
    n: 30, cols: ['#6bb8f0', '#8fd6e8', '#a9c8ff'], icon: '#6bb8f0',
    spawn: (p, w, h, init) => { fromBottom(p, w, h, init); p.vx = 0; p.vy = -rnd(0.35, 0.9); p.r = rnd(3, 10); },
    step: (p, t, k) => { p.x += Math.sin(t / 600 + p.ph) * 0.4 * k; p.y += p.vy * k; },
    draw: (c, p, col) => {
      c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, p.r, 0, 7); c.stroke();
      c.fillStyle = col; c.globalAlpha *= 0.5; c.beginPath(); c.arc(-p.r * 0.35, -p.r * 0.35, p.r * 0.22, 0, 7); c.fill();
    },
  },
  ember: {
    n: 44, cols: ['#ff7a3d', '#ffb347', '#ff5a3c'], icon: '#ff8a4c',
    spawn: (p, w, h, init) => { fromBottom(p, w, h, init); p.vx = rnd(-0.2, 0.2); p.vy = -rnd(0.6, 1.4); p.r = rnd(1.5, 3.5); },
    step: (p, t, k) => { p.x += (p.vx + Math.sin(t / 300 + p.ph) * 0.3) * k; p.y += p.vy * k; },
    draw: (c, p, col, t) => { c.globalAlpha *= 0.6 + 0.4 * Math.sin(t / 120 + p.ph * 3); glow(c, col, p.r * 3); c.fillStyle = col; c.beginPath(); c.arc(0, 0, p.r, 0, 7); c.fill(); },
  },
  frost: {
    n: 44, cols: ['#8fcdee', '#b9def5', '#9fb8e8'], icon: '#8fcdee',
    spawn: (p, w, h, init) => { fromTop(p, w, h, init); p.vx = rnd(-0.2, 0.2); p.vy = rnd(0.35, 0.9); p.r = rnd(3, 8); p.s = Math.random() < 0.55 ? 1 : 0; },
    step: (p, t, k) => { p.x += (p.vx + Math.sin(t / 1100 + p.ph) * 0.35) * k; p.y += p.vy * k; p.a += 0.006 * k; },
    draw: (c, p, col) => { c.fillStyle = col; c.strokeStyle = col; c.rotate(p.a); if (p.s) flake(c, p.r); else { c.beginPath(); c.arc(0, 0, p.r * 0.35, 0, 7); c.fill(); } },
  },
  sky: {
    n: 38, cols: ['#e2c062', '#f3e3a4', '#b9a6ff'], icon: '#e2c062',
    spawn: (p, w, h, init) => { p.x = rnd(0, w); p.y = init ? rnd(0, h) : rnd(h * 0.2, h); p.vx = rnd(-0.05, 0.05); p.vy = -rnd(0.03, 0.12); p.r = rnd(3, 8); p.sp = rnd(0.6, 1.6); },
    step: (p, t, k) => { p.x += p.vx * k; p.y += p.vy * k; },
    draw: (c, p, col, t) => { const tw = Math.max(0, Math.sin(t / 700 * p.sp + p.ph)); c.globalAlpha *= 0.15 + 0.85 * tw; glow(c, col, p.r * 1.8); c.fillStyle = col; sparkle(c, p.r * (0.7 + 0.3 * tw)); },
  },
};

const ICON: Record<Realm, (c: CanvasRenderingContext2D, r: number) => void> = {
  breeze: (c, r) => { c.rotate(-0.6); leaf(c, r); }, jade: lantern, thunder: petal, bazaar: sprout,
  tide: drop, ember: flame, frost: flake, sky: sparkle,
};

// ---------------------------------------------------------------- engine
type Layer = { realm: Realm; ps: Pt[]; alpha: number; target: number };
let layers: Layer[] = [];
let cv: HTMLCanvasElement | null = null;
let raf = 0, last = 0, level = 0;
let current: Realm | null = null;
let clearTimer = 0, fadeTimer = 0;
let getLevel: () => number = () => 0;

function canvas() {
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'realm-fx'; cv.setAttribute('aria-hidden', 'true'); }
  if (!cv.isConnected) document.body.prepend(cv);
  return cv;
}
function makeLayer(realm: Realm): Layer {
  const s = R[realm], w = innerWidth, h = innerHeight;
  const count = Math.round(s.n * Math.min(1.6, Math.max(0.5, (w * h) / 800000)));
  const ps = Array.from({ length: count }, () => {
    const p: Pt = { x: 0, y: 0, vx: 0, vy: 0, r: 4, a: rnd(0, 6.3), s: 0, ph: rnd(0, 6.3), sp: 1 };
    s.spawn(p, w, h, true); return p;
  });
  return { realm, ps, alpha: 0, target: 1 };
}
function frame(t: number) {
  const c = canvas(); const ctx = c.getContext('2d')!;
  const dpr = 1, w = innerWidth, h = innerHeight; // soft particles don't need retina pixels
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  const dt = Math.min(50, last ? t - last : 16); last = t;
  level += (getLevel() - level) * 0.08;
  const k = (dt / 16.7) * (0.85 + level * 1.1); // music nudges the drift
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  const dark = root.dataset.theme === 'dark';
  for (const L of layers) {
    L.alpha += (L.target - L.alpha) * Math.min(1, dt / 450);
    const s = R[L.realm];
    for (let i = 0; i < L.ps.length; i++) {
      const p = L.ps[i];
      s.step(p, t, k, w, h);
      if (p.x < -100 || p.x > w + 100 || p.y < -100 || p.y > h + 100) { if (L.target > 0) s.spawn(p, w, h, false); continue; }
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.globalAlpha = L.alpha * (dark ? 0.55 : 0.5);
      s.draw(ctx, p, s.cols[i % s.cols.length], t);
      ctx.restore();
    }
  }
  layers = layers.filter((L) => L.target > 0 || L.alpha > 0.01);
  if (layers.length) raf = requestAnimationFrame(frame);
  else { ctx.clearRect(0, 0, w, h); raf = 0; last = 0; }
}

// ---------------------------------------------------------------- tab icon
let baseIcon: string | null = null;
function iconLink() { return document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]'); }
function setIcon(realm: Realm | null) {
  const link = iconLink(); if (!link) return;
  if (baseIcon === null) baseIcon = link.getAttribute('href');
  if (!realm) { if (baseIcon) link.href = baseIcon; return; }
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = R[realm].icon; x.strokeStyle = '#1d1a2b'; x.lineWidth = 4;
  x.beginPath(); x.arc(32, 32, 29, 0, 7); x.fill(); x.stroke();
  x.translate(32, 32); x.fillStyle = '#1d1a2b'; x.strokeStyle = '#1d1a2b';
  ICON[realm](x, 16);
  link.href = c.toDataURL('image/png');
}

// ---------------------------------------------------------------- scenery
let stage: HTMLDivElement | null = null;
const built = new Map<Realm, HTMLElement>();
function stageEl() {
  if (!stage) { stage = document.createElement('div'); stage.id = 'realm-scene'; stage.setAttribute('aria-hidden', 'true'); }
  if (!stage.isConnected) document.body.prepend(stage);
  return stage;
}
function showScene(realm: Realm | null) {
  const st = stageEl();
  if (realm && !built.has(realm)) {
    const g = document.createElement('div'); g.className = 'rs-set'; g.dataset.realm = realm;
    g.innerHTML = SCENES[realm].map((p) => {
      const [, , vw, vh] = p.vb.split(' ').map(Number);
      const spins = (p.spin || []).map((q) => `<svg class="rs-spin${q.rev ? ' rev' : ''}" viewBox="${-q.r} ${-q.r} ${q.r * 2} ${q.r * 2}" style="left:${(q.x - q.r) / vw * 100}%;top:${(q.y - q.r) / vh * 100}%;width:${q.r * 2 / vw * 100}%;height:${q.r * 2 / vh * 100}%">${q.svg}</svg>`).join('');
      return `<div class="rs rs-${p.slot}" style="aspect-ratio:${vw}/${vh}"><svg viewBox="${p.vb}">${p.svg}</svg>${spins}</div>`;
    }).join('');
    st.append(g); built.set(realm, g);
    void g.offsetWidth; // so the slide-in starts from the hidden state
  }
  built.forEach((g, r) => g.classList.toggle('on', r === realm));
}

// ---------------------------------------------------------------- public
function apply(realm: Realm | null) {
  if (realm === current) return;
  current = realm;
  root.classList.add('realm-fade');
  clearTimeout(fadeTimer); fadeTimer = window.setTimeout(() => root.classList.remove('realm-fade'), 1000);
  if (realm) root.dataset.realm = realm; else delete root.dataset.realm;
  setIcon(realm);
  showScene(realm);
  for (const L of layers) if (L.realm !== realm) L.target = 0;
  if (realm && !reduced()) {
    const L = layers.find((x) => x.realm === realm);
    if (L) L.target = 1; else layers.push(makeLayer(realm));
    if (!raf) raf = requestAnimationFrame(frame);
  }
}

export function initRealm(level: () => number) {
  getLevel = level;
  document.addEventListener('jy:player', (e) => {
    const { playing, track } = (e as CustomEvent).detail as { playing: boolean; track?: { realm?: Realm } };
    const want = playing && track?.realm ? track.realm : null;
    clearTimeout(clearTimer);
    // switching tracks briefly reports "paused" — wait a beat before fading back
    if (want || playing) apply(want); else clearTimer = window.setTimeout(() => apply(null), 350);
  });
  // the router swaps <html> attributes and <head> on navigation: put the realm back before paint
  document.addEventListener('astro:after-swap', () => {
    if (current) root.dataset.realm = current;
    baseIcon = null; if (current) setIcon(current);
    if (cv && layers.length) canvas();
    if (stage) stageEl();
  });
}
