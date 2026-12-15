// Global client behaviour. Runs once; page-specific setup re-runs on every `astro:page-load`.
import { navigate } from 'astro:transitions/client';
import { initRealm } from './realm';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s) as T | null;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
const root = document.documentElement;
// After a redeploy, navigating from an already open tab can load the new bundle next to the old one.
// Only the first copy may bind listeners; later copies attach to a dummy target and stay inert.
const FIRST = !(window as any).__jyBooted;
(window as any).__jyBooted = true;
const inert = new EventTarget();
const bind = <T extends EventTarget>(t: T): EventTarget => (FIRST ? t : inert);
const lang = () => (root.dataset.lang === 'zh' ? 'zh' : 'en');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------------ toast
let toastTimer = 0;
function toast(en: string, zh: string = en) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = lang() === 'zh' ? zh : en;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove('show'), 2200);
}

// ------------------------------------------------------------------ theme & language
function setTheme(t: 'light' | 'dark') {
  const swap = () => { root.dataset.theme = t; try { localStorage.setItem('theme', t); } catch {} };
  const d = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (d.startViewTransition && !reduced()) d.startViewTransition(swap); else swap();
}
function toggleTheme() { setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'); }
function toggleLang() {
  const l = lang() === 'zh' ? 'en' : 'zh';
  root.dataset.lang = l; root.lang = l === 'zh' ? 'zh-CN' : 'en';
  try { localStorage.setItem('lang', l); } catch {}
  toast('Switched to English', '已切换到中文');
}
bind(matchMedia('(prefers-color-scheme: dark)')).addEventListener('change', (e) => {
  if (!(e instanceof MediaQueryListEvent)) return;
  let stored = null; try { stored = localStorage.getItem('theme'); } catch {}
  if (!stored) root.dataset.theme = e.matches ? 'dark' : 'light';
});

async function copyEmail(email = 'junyangwang@stu.pku.edu.cn') {
  try { await navigator.clipboard.writeText(email); toast('Email copied — talk soon!', '邮箱已复制，期待你的来信'); confetti(18); }
  catch { location.href = `mailto:${email}`; }
}

// ------------------------------------------------------------------ player
type Track = { id: string; title: string; file: string; album: string; albumId: string; cover: string; realm?: string };
const P = {
  tracks: [] as Track[],
  idx: -1,
  audio: null as HTMLAudioElement | null,
  ctx: null as AudioContext | null,
  analyser: null as AnalyserNode | null,
  data: null as Uint8Array<ArrayBuffer> | null,
  raf: 0,
  order: [] as number[], // play queue (indices into tracks)
  pos: -1, // position in order
  shuffle: localStorage.getItem('jy-shuffle') !== '0', // on by default
};
function pEl() { return $('#player'); }
function initPlayer() {
  if (P.audio) return;
  const dataEl = $('#track-data');
  P.tracks = dataEl ? JSON.parse(dataEl.textContent || '[]') : [];
  P.audio = $<HTMLAudioElement>('#player-audio');
  const a = P.audio!;
  a.addEventListener('play', () => syncPlayer());
  a.addEventListener('pause', () => syncPlayer());
  a.addEventListener('ended', () => next(true));
  a.addEventListener('timeupdate', updateProgress);
  a.addEventListener('loadedmetadata', updateProgress);
  a.addEventListener('error', () => {
    toast("This browser can't play this track — try Chrome or Firefox.", '这个浏览器播不了这首歌，换 Chrome 或 Firefox 试试。');
    syncPlayer();
  });
  const seek = $<HTMLInputElement>('[data-seek]', pEl()!);
  seek?.addEventListener('input', () => { if (a.duration) a.currentTime = (Number(seek.value) / 1000) * a.duration; });
  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', () => a.play());
    navigator.mediaSession.setActionHandler('pause', () => a.pause());
    navigator.mediaSession.setActionHandler('previoustrack', () => prev());
    navigator.mediaSession.setActionHandler('nexttrack', () => next());
  }
}
function setupAnalyser() {
  if (P.ctx || !P.audio) return;
  try {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    P.ctx = new AC();
    const src = P.ctx.createMediaElementSource(P.audio);
    P.analyser = P.ctx.createAnalyser();
    P.analyser.fftSize = 128;
    P.analyser.smoothingTimeConstant = 0.82;
    src.connect(P.analyser); P.analyser.connect(P.ctx.destination);
    P.data = new Uint8Array(P.analyser.frequencyBinCount);
  } catch { P.ctx = null; }
}
function load(i: number) {
  const a = P.audio!; const t = P.tracks[i];
  if (!t) return;
  P.idx = i; a.src = t.file; a.load();
  const pl = pEl()!;
  $('[data-title]', pl)!.textContent = t.title;
  $('[data-album]', pl)!.textContent = t.album;
  const tpl = $<HTMLTemplateElement>(`template[data-cover-tpl="${t.cover}"]`, pl);
  const slot = $('[data-cover]', pl)!;
  slot.replaceChildren(); if (tpl) slot.append(tpl.content.cloneNode(true));
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: 'Junyang Wang', album: t.album });
}
function play(i?: number) {
  initPlayer(); setupAnalyser();
  if (typeof i === 'number' && i !== P.idx) load(i);
  if (P.idx < 0) load(0);
  P.ctx?.resume();
  const pl = pEl(); if (pl?.dataset.state === 'min') pl.dataset.state = 'paused';
  P.audio!.play().catch(() => {});
}
// Queue: in shuffle mode, `first` plays, then everything else in random order;
// otherwise tracks continue in list order from `first`.
function buildOrder(first: number) {
  const n = P.tracks.length;
  let rest = Array.from({ length: n - 1 }, (_, k) => (first + 1 + k) % n);
  if (P.shuffle) {
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  }
  P.order = [first, ...rest]; P.pos = 0;
}
function pick(albumId?: string, avoid = -1): number {
  const c = P.tracks.map((t, i) => i).filter((i) => (!albumId || P.tracks[i].albumId === albumId) && i !== avoid);
  if (!c.length) return Math.max(0, avoid);
  return P.shuffle ? c[Math.floor(Math.random() * c.length)] : c[0];
}
function start(i: number) { initPlayer(); if (i < 0) return; buildOrder(i); play(i); }
function toggle() { initPlayer(); if (P.idx < 0) return start(pick()); if (P.audio!.paused) play(); else P.audio!.pause(); }
function next(auto = false) {
  initPlayer();
  if (P.idx < 0) return start(pick());
  if (P.pos < P.order.length - 1) { P.pos++; return play(P.order[P.pos]); }
  // end of the queue
  if (P.shuffle) return start(pick(undefined, P.idx));
  if (auto) { P.audio!.pause(); return; }
  start(0);
}
function prev() {
  if (P.audio && P.audio.currentTime > 3) { P.audio.currentTime = 0; return; }
  if (P.pos > 0) { P.pos--; return play(P.order[P.pos]); }
  if (P.audio) P.audio.currentTime = 0;
}
function toggleShuffle() {
  P.shuffle = !P.shuffle;
  localStorage.setItem('jy-shuffle', P.shuffle ? '1' : '0');
  if (P.idx >= 0) buildOrder(P.idx);
  syncShuffle();
  toast(P.shuffle ? 'Shuffle on' : 'Shuffle off', P.shuffle ? '随机播放' : '顺序播放');
}
function syncShuffle() {
  $$('[data-action="shuffle"]').forEach((b) => { b.classList.toggle('is-on', P.shuffle); b.setAttribute('aria-pressed', String(P.shuffle)); });
}
function playRef(ref: string) {
  initPlayer();
  const [kind, id] = ref.split(':');
  const cur = P.tracks[P.idx];
  if (kind === 'all') {
    if (cur) return toggle();
    start(pick());
  } else if (kind === 'track') {
    if (cur?.id === id) return toggle();
    start(P.tracks.findIndex((t) => t.id === id));
  } else if (kind === 'album') {
    if (cur?.albumId === id) return toggle();
    start(pick(id));
  }
}
const fmt = (s: number) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
function updateProgress() {
  const a = P.audio, pl = pEl(); if (!a || !pl) return;
  const p = a.duration ? (a.currentTime / a.duration) * 1000 : 0;
  const seek = $<HTMLInputElement>('[data-seek]', pl)!;
  seek.value = String(p); seek.style.setProperty('--p', `${p / 10}%`);
  $('[data-cur]', pl)!.textContent = fmt(a.currentTime);
  $('[data-dur]', pl)!.textContent = fmt(a.duration);
}
function syncPlayer() {
  const pl = pEl(); if (!pl || !P.audio) return;
  const playing = !P.audio.paused && P.idx >= 0;
  if (P.idx < 0) pl.dataset.state = 'idle';
  else if (pl.dataset.state !== 'min') pl.dataset.state = playing ? 'playing' : 'paused';
  const cur = P.tracks[P.idx];
  root.dataset.playing = playing ? cur?.albumId : '';
  $$('[data-play]').forEach((b) => {
    const ref = b.dataset.play!;
    const on = playing && cur && (ref === 'all' || ref === `track:${cur.id}` || ref === `album:${cur.albumId}`);
    b.classList.toggle('is-on', !!on);
    const cur2 = cur && (ref === `track:${cur.id}`);
    b.closest('[data-track-row]')?.classList.toggle('is-current', !!cur2);
  });
  $$('[data-album-block]').forEach((el) => el.classList.toggle('is-spinning', playing && el.dataset.albumBlock === cur?.albumId));
  document.dispatchEvent(new CustomEvent('jy:player', { detail: { playing, track: cur } }));
  cancelAnimationFrame(P.raf);
  if (playing) P.raf = requestAnimationFrame(drawViz);
  else drawViz();
}
function bars(n: number): number[] {
  if (P.analyser && P.data && P.audio && !P.audio.paused) {
    P.analyser.getByteFrequencyData(P.data);
    const out: number[] = []; const step = Math.floor(P.data.length * 0.75 / n) || 1;
    for (let i = 0; i < n; i++) out.push(P.data[i * step] / 255);
    return out;
  }
  const t = performance.now() / 600;
  return Array.from({ length: n }, (_, i) => 0.12 + 0.08 * Math.sin(t + i * 0.6));
}
// overall loudness 0..1, used by the realm particles
function loudness(): number {
  if (!P.analyser || !P.data || !P.audio || P.audio.paused) return 0;
  P.analyser.getByteFrequencyData(P.data);
  let sum = 0; for (let i = 0; i < P.data.length; i++) sum += P.data[i];
  return Math.min(1, sum / P.data.length / 140);
}
if (FIRST) initRealm(loudness);
// palette colours for the visualisers; reading computed style every frame forces a style pass, so cache briefly
let vizCols: { at: number; coral: string; all: string[] } = { at: -1e9, coral: '', all: [] };
function palette() {
  const now = performance.now();
  if (now - vizCols.at > 500) {
    const css = getComputedStyle(root);
    vizCols = { at: now, coral: css.getPropertyValue('--coral'), all: ['--coral', '--sun', '--mint', '--sky', '--lilac', '--pink'].map((k) => css.getPropertyValue(k)) };
  }
  return vizCols;
}
function drawViz() {
  const pal = palette();
  const mini = $<HTMLCanvasElement>('[data-viz]', pEl() || document);
  if (mini) {
    const c = mini.getContext('2d')!; const v = bars(5);
    c.clearRect(0, 0, mini.width, mini.height); c.fillStyle = pal.coral;
    v.forEach((h, i) => { const bh = Math.max(4, h * mini.height); c.beginPath(); c.roundRect(i * 13 + 2, mini.height - bh, 8, bh, 4); c.fill(); });
  }
  const big = $<HTMLCanvasElement>('[data-big-viz]');
  if (big) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = big.clientWidth, h = big.clientHeight;
    if (big.width !== w * dpr) { big.width = w * dpr; big.height = h * dpr; }
    const c = big.getContext('2d')!; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const n = Math.max(24, Math.floor(w / 22)); const v = bars(n);
    const cols = pal.all;
    const bw = w / n;
    v.forEach((x, i) => {
      const bh = Math.max(8, x * h * 0.95);
      c.fillStyle = cols[i % cols.length];
      c.beginPath(); c.roundRect(i * bw + bw * 0.18, h - bh, bw * 0.64, bh, bw * 0.32); c.fill();
    });
  }
  // only animate while music plays; when paused the bars stay still instead of redrawing every frame
  if (P.audio && !P.audio.paused) P.raf = requestAnimationFrame(drawViz);
}

// ------------------------------------------------------------------ command palette
let palSel = 0;
function palItems() { return $$('.pal-item').filter((i) => !i.hidden); }
function openPalette() {
  const p = $('#palette'); if (!p) return;
  p.hidden = false; const inp = $<HTMLInputElement>('#pal-input')!; inp.value = ''; filterPalette(); inp.focus();
}
function closePalette() { const p = $('#palette'); if (p) p.hidden = true; }
function filterPalette() {
  const q = ($<HTMLInputElement>('#pal-input')?.value || '').trim().toLowerCase();
  let shown = 0;
  $$('.pal-item').forEach((i) => { const ok = !q || q.split(/\s+/).every((w) => i.dataset.key!.includes(w)); i.hidden = !ok; if (ok) shown++; });
  const empty = $('.pal-empty'); if (empty) empty.hidden = shown > 0;
  palSel = 0; markSel();
}
function markSel() {
  const items = palItems();
  $$('.pal-item').forEach((i) => i.classList.remove('sel'));
  const s = items[palSel]; if (s) { s.classList.add('sel'); s.scrollIntoView({ block: 'nearest' }); }
}
function runItem(i: HTMLElement) {
  closePalette();
  if (i.dataset.href) { if (i.dataset.ext) window.open(i.dataset.href, '_blank', 'noopener'); else navigate(i.dataset.href); return; }
  const a = i.dataset.act || '';
  if (a.startsWith('play:')) playRef(`track:${a.slice(5)}`); else runAction(a);
}

function runAction(a: string, el?: HTMLElement) {
  switch (a) {
    case 'theme': return toggleTheme();
    case 'lang': return toggleLang();
    case 'palette': return openPalette();
    case 'palette-close': return closePalette();
    case 'toggle': return toggle();
    case 'shuffle': return toggleShuffle();
    case 'next': return next();
    case 'prev': return prev();
    case 'minimize': { const pl = pEl(); if (pl) pl.dataset.state = 'min'; return; }
    case 'copy-email': return copyEmail(el?.dataset.email);
    case 'menu': {
      const m = $('#mobile-menu'); const b = $('[data-action="menu"]');
      if (m && b) { m.hidden = !m.hidden; b.setAttribute('aria-expanded', String(!m.hidden)); }
      return;
    }
  }
}

// ------------------------------------------------------------------ global listeners (bound once)
bind(document).addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const play = t.closest<HTMLElement>('[data-play]');
  if (play) {
    e.preventDefault();
    const pl = pEl(); if (play.classList.contains('pl-launch') && pl?.dataset.state === 'min') { pl.dataset.state = P.audio?.paused ? 'paused' : 'playing'; return; }
    return playRef(play.dataset.play!);
  }
  const act = t.closest<HTMLElement>('[data-action]');
  if (act) { e.preventDefault(); return runAction(act.dataset.action!, act); }
  const item = t.closest<HTMLElement>('.pal-item');
  if (item) return runItem(item);
  const m = $('#mobile-menu');
  if (m && !m.hidden && !t.closest('#mobile-menu')) runAction('menu');
});
bind(document).addEventListener('input', (e) => { if ((e.target as HTMLElement).id === 'pal-input') filterPalette(); });

const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let kpos = 0;
bind(document).addEventListener('keydown', (e) => {
  if (!(e instanceof KeyboardEvent)) return;
  const pal = $('#palette'); const open = pal && !pal.hidden;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); return open ? closePalette() : openPalette(); }
  if (open) {
    const items = palItems();
    if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); palSel = Math.min(items.length - 1, palSel + 1); markSel(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); palSel = Math.max(0, palSel - 1); markSel(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (items[palSel]) runItem(items[palSel]); }
    return;
  }
  const typing = (e.target as HTMLElement).closest('input, textarea, [contenteditable]');
  if (!typing && e.key === '/') { e.preventDefault(); openPalette(); }
  kpos = e.key === konami[kpos] ? kpos + 1 : e.key === konami[0] ? 1 : 0;
  if (kpos === konami.length) { kpos = 0; confetti(160); toast('✦ You found the secret! ✦', '✦ 你发现了彩蛋！✦'); }
});

// ------------------------------------------------------------------ confetti (tiny, no deps)
function confetti(n = 80) {
  if (reduced()) return;
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:120';
  cv.width = innerWidth; cv.height = innerHeight; document.body.append(cv);
  const c = cv.getContext('2d')!;
  const css = getComputedStyle(root);
  const cols = ['--coral', '--sun', '--mint', '--sky', '--lilac', '--pink'].map((k) => css.getPropertyValue(k));
  const ps = Array.from({ length: n }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6, w: 6 + Math.random() * 6, c: cols[(Math.random() * cols.length) | 0], s: Math.random() * .3 }));
  let f = 0;
  (function tick() {
    c.clearRect(0, 0, cv.width, cv.height);
    ps.forEach((p) => { p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += p.s; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); c.restore(); });
    if (++f < 150) requestAnimationFrame(tick); else cv.remove();
  })();
}

// ------------------------------------------------------------------ per-page setup
let io: IntersectionObserver | null = null;
function initReveal() {
  io?.disconnect();
  io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io!.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal, .squiggle').forEach((el) => io!.observe(el));
}

let tagTimer = 0;
function initTagline() {
  clearInterval(tagTimer);
  const el = $('[data-tagline]'); if (!el) return;
  const items: { text: string; by: string }[] = JSON.parse(el.dataset.tagline!);
  const out = $('[data-tagline-text]', el)!;
  const by = $('[data-tagline-by]', el);
  let i = 0;
  const show = () => {
    const q = items[i % items.length];
    out.classList.remove('pop'); void out.offsetWidth;
    out.textContent = q.text; out.classList.add('pop');
    if (by) by.textContent = q.by;
    el.style.setProperty('--hue', ['var(--coral)', 'var(--sun)', 'var(--mint)', 'var(--sky)', 'var(--lilac)'][i % 5]);
    i++;
  };
  show();
  if (!reduced()) tagTimer = window.setInterval(show, 5200);
}

function initAvatar() {
  const av = $('[data-avatar]'); if (!av) return;
  const lines: { en: string; zh: string }[] = JSON.parse(av.dataset.lines!);
  const bubble = $('[data-bubble]')!;
  let i = 0;
  av.addEventListener('click', () => {
    av.classList.remove('wiggle'); void av.offsetWidth; av.classList.add('wiggle');
    bubble.textContent = lines[i++ % lines.length][lang()];
    bubble.classList.add('show');
    clearTimeout((bubble as any)._t); (bubble as any)._t = setTimeout(() => bubble.classList.remove('show'), 2600);
  });
}

function initStickers() {
  $$('[data-sticker]').forEach((s) => {
    let sx = 0, sy = 0, ox = 0, oy = 0, drag = false;
    s.addEventListener('pointerdown', (e) => {
      drag = true; s.setPointerCapture(e.pointerId); sx = e.clientX; sy = e.clientY;
      const m = (s.style.translate || '0px 0px').split(' '); ox = parseFloat(m[0]) || 0; oy = parseFloat(m[1]) || 0;
      s.classList.add('dragging');
    });
    s.addEventListener('pointermove', (e) => { if (drag) s.style.translate = `${ox + e.clientX - sx}px ${oy + e.clientY - sy}px`; });
    const end = () => { drag = false; s.classList.remove('dragging'); };
    s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
  });
}

function initParallax() {
  const hero = $('[data-parallax]'); if (!hero || reduced()) return;
  const items = $$('[data-depth]', hero);
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    items.forEach((it) => { const d = Number(it.dataset.depth); it.style.transform = `translate(${x * d}px, ${y * d}px)`; });
  });
}

function initCounters() {
  const els = $$('[data-count]'); if (!els.length) return;
  const ob = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; ob.unobserve(e.target);
    const el = e.target as HTMLElement; const to = Number(el.dataset.count); const t0 = performance.now();
    const step = (t: number) => { const k = Math.min(1, (t - t0) / 1100); el.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3)))) + (el.dataset.suffix || ''); if (k < 1) requestAnimationFrame(step); };
    reduced() ? (el.textContent = to + (el.dataset.suffix || '')) : requestAnimationFrame(step);
  }));
  els.forEach((e) => ob.observe(e));
}

function initPaperFilter() {
  const bar = $('[data-paper-filter]'); if (!bar) return;
  bar.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-f]'); if (!b) return;
    $$('button[data-f]', bar).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const f = b.dataset.f!;
    $$('[data-paper]').forEach((p) => {
      const show = f === 'all' || p.dataset.paper === f;
      p.classList.toggle('is-hidden', !show);
    });
  });
  $$('[data-authors-more]').forEach((b) => b.addEventListener('click', () => {
    const box = b.closest('.authors')!; box.classList.add('expanded'); b.remove();
  }));
}

function initTilt() {
  if (reduced() || matchMedia('(hover: none)').matches) return;
  $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `perspective(900px) rotateX(${-y * 6}deg) rotateY(${x * 8}deg) translate(-3px,-3px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}


function setupPage() {
  initPlayer();
  closePalette();
  const m = $('#mobile-menu'); if (m) m.hidden = true;
  syncShuffle();
  initReveal(); initTagline(); initAvatar(); initStickers(); initParallax(); initCounters(); initPaperFilter(); initTilt();
  syncPlayer();
}
bind(document).addEventListener('astro:page-load', setupPage);
