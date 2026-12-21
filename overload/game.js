/* 画面、手感、音效、流程。规则全部在 core.js */
const $ = id => document.getElementById(id), { BALLS, MODS, STOVES, STAKES, LAST } = Core;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ovl_' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('ovl_' + k, JSON.stringify(v)) } catch {} } };
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- 埋点分析（PostHog 轻量直连 + ?debug=1 实时调试面板） ---------- */
const ANALYTICS = {
  posthogKey: 'phc_vQgjMyJnUfFyvySsZ5LYrfdyQ73gw8qHo43tP3dVXA7b',
  posthogHost: 'https://us.i.posthog.com',
};
const track = (() => {
  let uid = store.get('uid', '');
  if (!uid) { uid = 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); store.set('uid', uid) }
  const sid = 's_' + Math.random().toString(36).slice(2, 9);
  const qs = new URLSearchParams(location.search);
  const debug = qs.has('debug');
  const srcParam = qs.get('from') || qs.get('utm_source') || '';
  const refHost = (() => { try { return document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : '' } catch { return '' } })();
  const source = srcParam || (refHost && refHost !== location.hostname ? refHost : 'direct');
  const device = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || innerWidth <= 540 ? 'mobile' : 'desktop';
  const log = [];
  let boxEl = null;
  function ensureDebug() {
    if (!debug || boxEl) return;
    boxEl = document.createElement('div');
    boxEl.style.cssText = 'position:fixed;right:8px;bottom:8px;z-index:9999;width:min(320px,92vw);max-height:42vh;overflow:auto;background:rgba(29,26,22,.92);color:#fbf7ea;border:2px solid #f0b429;border-radius:10px;padding:8px 10px;font:12px/1.4 monospace;box-shadow:0 4px 16px rgba(0,0,0,.35)';
    boxEl.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;color:#ffd76a;font-weight:700"><span>📊 埋点实时流 (${ANALYTICS.posthogKey ? 'PostHog已连' : '本地预览'})</span><button style="color:#fff;font-size:12px;text-decoration:underline" onclick="this.parentNode.parentNode.remove()">关</button></div><div id="dbg-list"></div>`;
    document.body.append(boxEl);
  }
  return function send(event, props = {}) {
    const payload = { ...props, source, device, session_id: sid, app_ver: 'v5', vw: Math.round(innerWidth), vh: Math.round(innerHeight) };
    log.unshift({ t: new Date().toTimeString().slice(0, 8), event, props });
    if (log.length > 40) log.pop();
    if (debug) {
      ensureDebug();
      const l = document.getElementById('dbg-list');
      if (l) l.innerHTML = log.map(x => `<div style="border-top:1px solid rgba(255,255,255,.15);padding:3px 0"><b style="color:#ffd76a">${x.t} ${x.event}</b> <span style="opacity:.85">${JSON.stringify(x.props)}</span></div>`).join('');
    }
    if (!ANALYTICS.posthogKey) return;
    const body = JSON.stringify({ api_key: ANALYTICS.posthogKey, event, distinct_id: uid, properties: payload, timestamp: new Date().toISOString() });
    const url = ANALYTICS.posthogHost.replace(/\/$/, '') + '/capture/';
    try {
      if (navigator.sendBeacon) navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }));
      else fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, keepalive: true }).catch(() => {});
    } catch {}
  };
})();

/* ---------- 局外成长：图鉴、成就、锅炉解锁 ---------- */
const ACH = [
  { id: 'first_perf', n: '临界大师', d: '首次「正好烧到顶」×5 过关' },
  { id: 'score_1k', n: '千分炉王', d: '单关烧出超过 1,000 分' },
  { id: 'streak_2', n: '手感发烫', d: '连续 2 天「正好烧到顶」过关' },
  { id: 'day_5', n: '老练司炉', d: '到达第 5 天 · 解锁「稳压铜炉」' },
  { id: 'boom_5', n: '爆破专家', d: '累计炸炉 5 次，越炸越稳' },
  { id: 'frost_3', n: '控温达人', d: '集齐 3 种降温道具 · 解锁「冰霜冷炉」' },
  { id: 'rich_250', n: '腰缠万贯', d: '单局钱包达到 ¥250 · 解锁「黄金金炉」' },
  { id: 'win_1', n: '暖冬英雄', d: '通关 10 天 · 解锁「极简精炉」与大雪难度' },
  { id: 'stake_1', n: '暴雪征服者', d: '在大雪或更高难度下成功通关' },
];
const metaDef = () => ({ runs: 0, wins: 0, totalPerfects: 0, totalBooms: 0, bestDay: store.get('day2', 0), bestScore: store.get('best', 0), maxCredits: 0, maxStake: 0, stickers: {}, seenBalls: ['s1', 's2', 's3', 's4'], seenMods: [], ach: [] });
const getMeta = () => { const m = Object.assign(metaDef(), store.get('meta', {})); m.stickers = m.stickers || {}; return m; };
const saveMeta = m => store.set('meta', m);
const isStoveUnlocked = (id, m = getMeta()) => {
  if (id === 'iron') return true;
  if (id === 'copper') return m.bestDay >= 5;
  if (id === 'steel') return m.totalPerfects >= 3 || m.wins >= 1;
  if (id === 'frost') return ['ice', 'temper', 'snow'].every(x => m.seenBalls.includes(x));
  if (id === 'gold_stv') return (m.maxCredits || 0) >= 250;
  if (id === 'slim') return m.wins >= 1;
  return false;
};
let bannerQ = [], bannerBusy = false;
function showBanner(text) {
  bannerQ.push(text);
  if (bannerBusy) return;
  const next = () => {
    if (!bannerQ.length) { bannerBusy = false; return }
    bannerBusy = true;
    const el = $('ach-toast'); el.textContent = bannerQ.shift(); el.classList.add('on');
    snd.buy();
    setTimeout(() => { el.classList.remove('on'); setTimeout(next, 320) }, 2400);
  };
  next();
}
function discover(kind, id) {
  if (!id) return;
  const m = getMeta(), arr = kind === 'mod' ? m.seenMods : m.seenBalls;
  if (!arr.includes(id)) { arr.push(id); saveMeta(m) }
}
function checkAch(m, ctx = {}) {
  const prevUnlocks = Object.fromEntries(Object.keys(STOVES).map(k => [k, isStoveUnlocked(k, m)]));
  if (ctx.day) m.bestDay = Math.max(m.bestDay, ctx.day);
  if (ctx.score) m.bestScore = Math.max(m.bestScore, ctx.score);
  if (ctx.credits) m.maxCredits = Math.max(m.maxCredits || 0, ctx.credits);
  if (ctx.perfect) m.totalPerfects++;
  if (ctx.boom) m.totalBooms++;
  if (ctx.win) {
    m.wins++;
    const st = ctx.stake || 0, stv = ctx.stove || 'iron';
    if (m.stickers[stv] == null || st > m.stickers[stv]) m.stickers[stv] = st;
    if (st >= m.maxStake && m.maxStake < STAKES.length - 1) { m.maxStake = st + 1; showBanner(`❄️ 解锁新难度：${STAKES[m.maxStake].b} ${STAKES[m.maxStake].n}！`) }
  }
  const grant = (id, cond) => {
    if (cond && !m.ach.includes(id)) {
      m.ach.push(id);
      track('ach_unlock', { ach_id: id });
      const a = ACH.find(x => x.id === id);
      if (a) showBanner(`🏆 成就解锁：${a.n}`);
    }
  };
  grant('first_perf', m.totalPerfects >= 1);
  grant('score_1k', m.bestScore >= 1000);
  grant('streak_2', (ctx.streak || 0) >= 2);
  grant('day_5', m.bestDay >= 5);
  grant('boom_5', m.totalBooms >= 5);
  grant('frost_3', ['ice', 'temper', 'snow'].every(x => m.seenBalls.includes(x)));
  grant('rich_250', (m.maxCredits || 0) >= 250);
  grant('win_1', m.wins >= 1);
  grant('stake_1', ctx.win && (ctx.stake || 0) >= 1);
  saveMeta(m);
  for (const k of Object.keys(STOVES)) {
    if (!prevUnlocks[k] && isStoveUnlocked(k, m)) showBanner(`🔓 解锁新锅炉：${STOVES[k].n}！`);
  }
}
function pulseMods(ids) {
  if (!ids || !ids.length) return;
  for (const id of ids) {
    const el = $('mods-hud').querySelector(`[data-mod="${id}"]`);
    if (el) { el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse') }
  }
}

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
    tick(p = .5) { tone(600 + p * 1400, { t: 'square', d: .035, v: .06 }) },
    coin(i) { tone(988 + i * 24, { t: 'square', d: .05, v: .08 }); tone(1318 + i * 30, { t: 'square', d: .14, v: .08, at: .045 }) },
    buy() { tone(523, { d: .1 }); tone(784, { d: .22, at: .06 }) }, no() { tone(130, { t: 'square', d: .13, v: .14 }) },
    burn() { noise({ d: .6, v: .5, f: 600, to: 4500, ty: 'bandpass' }); tone(300, { t: 'sawtooth', d: .4, to: 50, v: .15 }) },
    fail() { [392, 330, 262, 196].forEach((f, i) => tone(f, { d: .4, at: i * .14, v: .22 })) },
    shield() { tone(1200, { d: .7, v: .25 }); tone(1800, { t: 'sine', d: .9, v: .2 }); noise({ d: .25, v: .3, f: 5000, to: 900 }) },
  };
})();
const buzz = p => { try { navigator.vibrate?.(p) } catch {} };

/* ---------- 画布：锅炉、火、东西、碎片 ---------- */
const cv = $('cv'), fx = $('fx'), g = cv.getContext('2d'), f = fx.getContext('2d'), INK = '#1d1a16', HY = '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';
let W = 0, H = 0, J = { x: 0, y: 0, w: 1, h: 1, b: 1 };
const V = { heat: 0, balls: [], parts: [], rings: [], txt: [], coins: [], puff: [], snow: [], cracks: null, boom: 0, shake: 0, flash: 0, flashC: '255,255,255', ts: 1, stop: 0, num: 0, drop: null, dead: 0, beat: 0, t: 0 };
const NS = 30, sh = new Float32Array(NS), sv = new Float32Array(NS);
function layout() {
  const a = $('app').getBoundingClientRect(), j = $('jar').getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  W = a.width; H = a.height;
  for (const c of [cv, fx]) { c.width = W * d; c.height = H * d; c.getContext('2d').setTransform(d, 0, 0, d, 0, 0) }
  const ti = screen === 'title', jw = ti ? W : j.width, w = Math.min(jw - 110, 232), x = (ti ? 0 : j.left - a.left) + (jw - w - 64) / 2 + 4, top = ti ? 54 : j.top - a.top, bot = ti ? Math.min(H * .54, 450) : j.bottom - a.top;
  J = { x, y: top + 56, w, b: bot - 18 }; J.h = J.b - J.y;
}
addEventListener('resize', () => { layout(); guide() });
const R = () => Math.min(J.w * .105, 19), maxH = () => S ? S.maxHeat : 10;
const lvl = h => J.b - clamp(h / maxH(), 0, 1.15) * J.h * .82;
const surfAt = x => { const i = clamp((x - J.x) / J.w * (NS - 1), 0, NS - 1.001), k = i | 0; return lvl(V.heat) + sh[k] + (sh[k + 1] - sh[k]) * (i - k) };
const splash = (x, p) => { const i = clamp(Math.round((x - J.x) / J.w * (NS - 1)), 0, NS - 1); for (let k = -3; k <= 3; k++) if (sv[i + k] !== undefined) sv[i + k] += p * (1 - Math.abs(k) / 4) };
function burst(x, y, n, sp, cs, o = {}) { for (let i = 0; i < n; i++) { const a = o.up ? rnd(-2.6, -.54) : rnd(0, 6.283), v = sp * rnd(.25, 1); V.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(2.5, o.r || 5), a: rnd(0, 6), s: rnd(-9, 9), l: 1, d: rnd(.6, 1.7), c: cs[i % cs.length], g: o.g ?? 800 }) } if (V.parts.length > 420) V.parts.splice(0, V.parts.length - 420) }
const ring = (x, y, c, s = 700) => V.rings.push({ x, y, r: 8, c, s, l: 1 });
const pop = (x, y, s, c, z = 26) => V.txt.push({ x, y, s, c, z, l: 1 });
const smoke = (n, dark) => { for (let i = 0; i < n; i++) V.puff.push({ x: J.x + 4 + rnd(-5, 5), y: J.y - 62, r: rnd(4, 7), vx: rnd(30, 80), vy: screen === 'title' ? rnd(-44, -20) : rnd(-9, 3), l: 1, c: dark ? '#4a443d' : '#fffdf4' }) };
const shake = n => { if (!calm) V.shake = Math.max(V.shake, n) };
const flash = (n, c = '255,255,255') => { V.flash = calm ? n * .25 : n * .8; V.flashC = c };
const zoneC = () => { const z = S ? Core.zone(S.heat, S.maxHeat) : 1; return z === 5 ? '#f7c948' : z === 3 ? '#d8392b' : z === 2 ? '#f0812b' : '#f0b429' };
function drawItem(c, x, y, r, id, hid, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot);
  if (hid) { c.fillStyle = INK; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = '#fbf7ea'; c.font = `800 ${r * 1.5}px ${HY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 1) }
  else if (Art.img[id].complete && Art.img[id].naturalWidth) c.drawImage(Art.img[id], -r * 1.18, -r * 1.18, r * 2.36, r * 2.36);
  c.restore();
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const real = Math.min(.034, (now - last) / 1000 || 0); last = now;
  if (!['play', 'title'].includes(screen) && !V.parts.length) { f.clearRect(0, 0, W, H); return }
  let dt = real * V.ts; if (V.stop > 0) { V.stop -= real; dt = 0 } V.t += dt;
  step(dt, real); paint();
}
function step(dt, real) {
  V.shake = Math.max(0, V.shake - real * 34); V.flash = Math.max(0, V.flash - real * 2.6); V.boom = Math.max(0, V.boom - real * 1.3);
  if (S) {
    V.heat += (S.heat - V.heat) * Math.min(1, dt * 9);
    const goal = V.numTo ?? Core.scoreOf(S), p = V.num; V.num += (goal - V.num) * Math.min(1, real * 12); if (Math.abs(goal - V.num) < .6) V.num = goal;
    if (Math.round(p) !== Math.round(V.num)) $('num').textContent = Math.round(V.num).toLocaleString();
    const hot = S.phase === 'PLAYING' && screen === 'play' ? Core.zone(S.heat, S.maxHeat) : 1;
    if (hot >= 2) { V.beat -= real; if (V.beat <= 0) { V.beat = hot === 3 ? .6 : 1; snd.beat(hot === 3); shake(hot === 3 ? 3 : 1.2); smoke(hot * 2) } }
    if (Math.random() < dt * (screen === 'title' ? 4 : V.heat > .5 ? 1.5 : 0)) smoke(1);
    if (Math.random() < dt * V.heat * 1.2 && !V.dead) { const x = rnd(J.x + 8, J.x + J.w - 8); V.parts.push({ in: 1, x, y: surfAt(x) - 6, vx: rnd(-14, 14), vy: rnd(-90, -40), r: rnd(1.5, 3), a: 0, s: 3, l: .8, d: 1.2, c: '#f7c948', g: -20 }) }
  }
  if (screen === 'title') { if (V.snow.length < 60) V.snow.push({ x: rnd(0, W), y: rnd(-40, H * .6), r: rnd(1.5, 4), v: rnd(18, 46) }); for (const s of V.snow) { s.y += s.v * real; s.x += Math.sin(V.t + s.r * 9) * .3; if (s.y > H * .6) { s.y = -8; s.x = rnd(0, W) } } } else V.snow.length = 0;
  for (let k = 0; k < 2; k++) for (let i = 0; i < NS; i++) { const l = sh[i - 1] ?? sh[i], r = sh[i + 1] ?? sh[i]; sv[i] += ((l + r - 2 * sh[i]) * 220 - sh[i] * 34) * dt / 2; sv[i] *= 1 - 1.6 * dt; sh[i] = clamp(sh[i] + sv[i] * dt / 2, -30, 30) }
  if (V.drop) { const d = V.drop; if (d.fall) { d.k += dt / d.dur; const y1 = Math.min(lvl(V.heat), J.b - 16); d.y = d.y0 + (y1 - d.y0) * Math.min(1, d.k * d.k); if (d.k >= 1) { const r = d.done; V.drop = null; r() } } else { d.k += real; d.x = d.x0 + (calm ? 0 : Math.sin(d.k * 70) * (1 + d.k * 5)) } }
  const B = V.balls, r0 = R();
  for (const b of B) {
    const s = surfAt(b.x), under = b.y - (s + r0 * .5); b.vy += (under > 0 ? -Math.min(620, under * 14) : 900) * dt; b.vx += rnd(-60, 60) * dt * (S && S.heat >= S.maxHeat - 2 ? 8 : 1);
    const q = Math.exp(-dt * (under > 0 ? 3.2 : .4)); b.vx *= q; b.vy *= q; b.x += b.vx * dt; b.y += b.vy * dt; b.a = clamp((b.a || 0) + b.vx * dt * .02, -.5, .5);
  }
  for (let it = 0; it < 3; it++) {
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01; if (d < r0 * 2) { const o = (r0 * 2 - d) / 2; dx /= d; dy /= d; a.x -= dx * o; a.y -= dy * o; b.x += dx * o; b.y += dy * o; const v = (b.vx - a.vx) * dx + (b.vy - a.vy) * dy; if (v < 0) { a.vx += dx * v * .6; a.vy += dy * v * .6; b.vx -= dx * v * .6; b.vy -= dy * v * .6 } } }
    for (const b of B) { if (b.x < J.x + r0 + 3) { b.x = J.x + r0 + 3; b.vx = Math.abs(b.vx) * .5 } if (b.x > J.x + J.w - r0 - 3) { b.x = J.x + J.w - r0 - 3; b.vx = -Math.abs(b.vx) * .5 } if (b.y > J.b - r0 - 4) { b.y = J.b - r0 - 4; b.vy = -Math.abs(b.vy) * .3 } }
  }
  V.parts = V.parts.filter(p => { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.s * dt; return (p.l -= dt * p.d) > 0 });
  V.puff = V.puff.filter(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.r += 9 * dt; return (p.l -= dt * .75) > 0 });
  V.rings = V.rings.filter(r => { r.r += r.s * dt; return (r.l -= dt * 1.7) > 0 });
  V.txt = V.txt.filter(t => { t.y -= 66 * real * t.l; return (t.l -= real * 1.05) > 0 });
  V.coins = V.coins.filter(c => { c.t += real / c.d; if (c.t >= 1) { c.hit(); return false } return true });
}
const box = (c, x, y, w, h, r, fill, lw = 3) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill() } if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke() } };
function flame(off, amp, seed, col) {
  const base = lvl(V.heat); g.beginPath(); g.moveTo(J.x, J.b + 4);
  for (let i = 0; i <= 44; i++) { const u = i / 44, k = u * (NS - 1), q = Math.min(NS - 2, k | 0), s = sh[q] + (sh[q + 1] - sh[q]) * (k - q), t = Math.abs(Math.sin(u * 8.5 + seed + V.t * 1.7)) * .65 + Math.abs(Math.sin(u * 15 - V.t * 3.1 + seed * 2)) * .35; g.lineTo(J.x + u * J.w, Math.min(J.b, base + off + s + amp * .35 - amp * t)) }
  g.lineTo(J.x + J.w, J.b + 4); g.closePath(); g.fillStyle = col; g.fill();
}
function paint() {
  g.clearRect(0, 0, W, H); f.clearRect(0, 0, W, H); if (!S) return;
  const sx = rnd(-V.shake, V.shake), sy = rnd(-V.shake, V.shake), max = S.maxHeat, h = V.heat, gx = J.x + J.w + 8, gw = 54, bx = J.x - 14, bw = J.w + 14 + 8 + gw + 8, top = J.y - 18;
  if (V.snow.length) { g.fillStyle = '#6f95b3'; g.fillRect(0, 0, W, H * .58); g.fillStyle = '#fff'; for (const s of V.snow) { g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill() } }
  g.save(); g.translate(sx, sy);
  for (const p of V.puff) { g.globalAlpha = Math.min(1, p.l * 2); g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fillStyle = p.c; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke() } g.globalAlpha = 1;
  // 烟囱、炉身、进料口
  box(g, J.x - 6, J.y - 54, 20, 46, 2, '#6b6257'); box(g, J.x - 10, J.y - 60, 28, 10, 3, '#4a443d');
  const mx = J.x + J.w * .56; g.beginPath(); g.moveTo(mx - 44, J.y - 46); g.lineTo(mx + 44, J.y - 46); g.lineTo(mx + 27, top + 2); g.lineTo(mx - 27, top + 2); g.closePath(); g.fillStyle = '#8d8375'; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
  box(g, bx + 12, J.b + 8, 18, 14, 2, INK, 0); box(g, bx + bw - 30, J.b + 8, 18, 14, 2, INK, 0);
  const stoveCols = { iron: '#5a5249', copper: '#9c5a33', steel: '#435666', frost: '#5487a8', gold_stv: '#b8881f', slim: '#36322e' };
  const stoveCol = stoveCols[S.stove] || '#5a5249';
  box(g, bx, top, bw, J.b - top + 13, 16, V.dead ? '#332e29' : stoveCol, 3.5);
  g.fillStyle = '#2a2622'; for (const [x, y] of [[bx + 8, top + 8], [bx + bw - 8, top + 8], [bx + 8, J.b + 5], [bx + bw - 8, J.b + 5]]) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill() }
  // 炉膛
  g.save(); g.beginPath(); g.roundRect(J.x, J.y, J.w, J.h, 10); g.clip(); g.fillStyle = V.dead ? '#17110f' : '#2a1512'; g.fillRect(J.x, J.y, J.w, J.h);
  const uh = J.h * .82 / max, ly = lvl(max) - uh * .5; g.fillStyle = '#5a1712'; g.fillRect(J.x, J.y, J.w, ly - J.y);
  g.strokeStyle = '#7c241c'; g.lineWidth = 7; for (let i = -6; i < 16; i++) { g.beginPath(); g.moveTo(J.x + i * 20, ly); g.lineTo(J.x + i * 20 + 46, J.y - 12); g.stroke() }
  if (h > .03 && !V.dead) { const a = 9 + h * 1.5; flame(-2, a, 0, '#a82a1c'); flame(8 + a * .2, a, 2, h >= max - 2.4 ? '#f0612b' : '#d8552b'); flame(22 + a * .4, a * .9, 4, '#f0a02b'); if (h > 3) flame(44 + a * .5, a * .8, 5.5, '#f7dc7a') }
  else if (!V.dead) { g.fillStyle = '#6b2418'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(J.x + (i + .5) * J.w / 7, J.b, 9 + i % 3 * 3, 0, 7); g.fill() } }
  for (const p of V.parts) if (p.in) { g.globalAlpha = Math.min(1, p.l * 2); g.fillStyle = p.c; g.fillRect(p.x, p.y, p.r, p.r) } g.globalAlpha = 1;
  for (const b of V.balls) drawItem(g, b.x, b.y, R(), b.id, 0, b.a);
  g.strokeStyle = '#ff5a43'; g.lineWidth = 4; g.setLineDash([11, 7]); g.beginPath(); g.moveTo(J.x, ly); g.lineTo(J.x + J.w, ly); g.stroke(); g.setLineDash([]);
  if (ly - J.y > 15 && !V.dead) { g.fillStyle = '#ffd9cf'; g.font = '700 13px "PingFang SC","Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('过线就炸', J.x + J.w / 2, (J.y + ly) / 2 + 1) }
  g.restore(); box(g, J.x, J.y, J.w, J.h, 10, null, 3.5);
  g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(J.x + 11, J.y + 20); g.lineTo(J.x + 11, J.y + J.h * .42); g.stroke(); g.lineCap = 'butt';
  // 温度牌
  box(g, gx, J.y, gw, J.h, 6, '#fbf7ea'); g.save(); g.beginPath(); g.roundRect(gx + 1.5, J.y + 1.5, gw - 3, J.h - 3, 5); g.clip();
  const yOf = i => lvl(i), seg = (i, c) => { g.fillStyle = c; g.fillRect(gx, yOf(i) - uh * .5, gw, uh + .5) };
  g.fillStyle = '#d8392b'; g.fillRect(gx, J.y, gw, ly - J.y); seg(max, '#f7a08f'); seg(max - 1, '#f6b98a'); seg(max - 2, '#f7dc9a');
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; if (ly - J.y > 15) { g.font = `800 17px ${HY}`; g.fillText('炸', gx + gw / 2, (J.y + ly) / 2 + 1) }
  g.fillStyle = INK; const fs = clamp(uh * .62, 11, 15);
  for (let i = 1; i <= max; i++) { const y = yOf(i), z = Core.zone(i, max); g.fillRect(gx, yOf(i) - 1, z > 1 ? 5 : 8, 2); g.font = `800 ${z > 1 ? fs + 1 : fs}px ${HY}`; if (z > 1) { g.textAlign = 'left'; g.fillText(i, gx + 8, y); g.textAlign = 'right'; g.fillText('×' + z, gx + gw - 4, y) } else { g.textAlign = 'center'; g.globalAlpha = .65; g.fillText(i, gx + gw / 2, y); g.globalAlpha = 1 } }
  g.restore();
  // 指针：现在几度
  if (screen !== 'title') { const y = clamp(lvl(h), J.y + 6, J.b - 2); g.beginPath(); g.moveTo(gx + 3, y); g.lineTo(gx - 13, y - 12); g.lineTo(gx - 46, y - 12); g.lineTo(gx - 46, y + 12); g.lineTo(gx - 13, y + 12); g.closePath(); g.fillStyle = '#fbf7ea'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; g.font = `800 14px ${HY}`; g.fillText(S.heat + '度', gx - 27, y + 1) }
  if (S.shields.length) { g.drawImage(Art.img.insure, bx + bw - 30, top - 20, 34, 34) }
  if (V.cracks) { g.strokeStyle = '#fbf7ea'; g.lineWidth = 2.4; for (const p of V.cracks) { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.stroke() } }
  if (V.drop) { drawItem(g, V.drop.x, V.drop.y, R() * (V.drop.hid ? 1.15 : 1.1), V.drop.id, V.drop.hid) }
  g.restore();
  f.save(); f.translate(sx, sy);
  if (V.boom > 0) { const s = calm ? 1 : 1 + (1 - V.boom) * .25, cx = J.x + J.w / 2, cy = J.b - J.h * .42; f.globalAlpha = Math.min(1, V.boom * 3); for (const [c, r] of [['#d8392b', J.w * .85], ['#f7c948', J.w * .58]]) { f.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, q = r * s * (i % 2 ? .62 : 1 + (i * 7 % 5) * .06); f[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q) } f.closePath(); f.fillStyle = c; f.fill(); f.strokeStyle = INK; f.lineWidth = 4; f.stroke() } f.fillStyle = INK; f.font = `800 ${J.w * .5}px ${HY}`; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText('轰', cx, cy); f.globalAlpha = 1 }
  for (const p of V.parts) { if (p.in) continue; f.globalAlpha = Math.min(1, p.l * 2); f.save(); f.translate(p.x, p.y); f.rotate(p.a); f.fillStyle = p.c; f.fillRect(-p.r, -p.r * .7, p.r * 2, p.r * 1.4); f.restore() }
  for (const r of V.rings) { f.globalAlpha = r.l; f.strokeStyle = r.c; f.lineWidth = 12 * r.l; f.beginPath(); f.arc(r.x, r.y, r.r, 0, 7); f.stroke() }
  f.globalAlpha = 1; for (const k of V.coins) { if (k.t < 0) continue; const e = k.t * k.t * (3 - 2 * k.t), x = k.x + (k.x1 - k.x) * e + Math.sin(e * 3.14) * k.o, y = k.y + (k.y1 - k.y) * e; f.beginPath(); f.arc(x, y, 7, 0, 7); f.fillStyle = '#f0b429'; f.fill(); f.strokeStyle = INK; f.lineWidth = 2; f.stroke() }
  f.textAlign = 'center'; f.textBaseline = 'middle'; f.lineWidth = 7; f.strokeStyle = INK; f.lineJoin = 'round';
  for (const t of V.txt) { f.globalAlpha = Math.min(1, t.l * 2.2); const z = t.z * (1 + Math.max(0, t.l - .85) * 5); f.font = `800 ${z}px ${HY}`; f.strokeText(t.s, t.x, t.y); f.fillStyle = t.c; f.fillText(t.s, t.x, t.y) }
  f.restore(); f.globalAlpha = 1;
  if (V.flash > 0) { f.fillStyle = `rgba(${V.flashC},${Math.min(.85, V.flash)})`; f.fillRect(0, 0, W, H) }
}

/* ---------- 界面 ---------- */
let S = null, busy = false, queued = false, skipFn = null, canSkip = false, burning = false, pickMod = false, lockUntil = 0, screen = 'title', lesson = false, tutStep = 0, shopStep = 0, lastBought = '', back = null, runStartAt = 0, openAt = Date.now(), selectedStove = store.get('stove', 'iron'), selectedStake = store.get('stake', 0);
if (!STOVES[selectedStove] || !isStoveUnlocked(selectedStove)) selectedStove = 'iron';
if (selectedStake > (getMeta().maxStake || 0)) selectedStake = 0;
const order = Object.keys(BALLS), group = a => order.map(id => [id, a.filter(b => b.id === id).length]).filter(x => x[1]);
const deg = h => h > 0 ? `+${h}度` : h < 0 ? `−${-h}度` : '0度', cn = n => n.toLocaleString();
// 每样东西写清楚：升几度、给几分
const baseLine = id => id === 'twin' ? '复制上一个' : id === 'quantum' ? '+1或−1度 · 15分' : `${deg(BALLS[id].h)} · ${BALLS[id].y}分`;
const about = id => `${BALLS[id].n}（${baseLine(id)}）：${BALLS[id].d}`;
const wait = (ms, skippable) => new Promise(r => { const end = () => { clearTimeout(t); skipFn = null; r() }, t = setTimeout(end, ms); skipFn = skippable ? end : null });
let tipT; const tip = (s, ms = 2200) => { $('tip').textContent = s; $('tip').classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => $('tip').classList.remove('on'), ms) };
const mid = (cls, html) => { const d = document.createElement('div'); d.className = cls + ' slam'; d.innerHTML = html; $('mid').append(d); return d };
const hearts = (n, max = 3) => Array.from({ length: max }, (_, i) => Art.heart(i < n)).join('');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` };

// 袋子里有几个会炸、几个正好到顶、几个安全
function count() { let bust = 0, perf = 0; for (const b of S.pile) { const br = Core.branches(S, b.id); if (br.some(r => r.bust)) bust++; else if (br.some(r => r.perfect)) perf++ } return { bust, perf, safe: S.pile.length - bust - perf, n: S.pile.length } }
function hint() {
  const sc = Core.scoreOf(S), ok = sc >= S.target, c = count(), left = S.target - sc, z = Core.zone(S.heat, S.maxHeat);
  if (!c.n) return ok ? '袋子空了，点下方收工领钱！' : `袋子空了，还差 ${cn(left)} 分`;
  if (S.shields.length && c.bust) return `有灭火器护体，放心丢！`;
  if (!S.drawn.length) return `攒够 ${cn(S.target)} 分就能过关，超过 ${S.maxHeat} 度会炸`;
  if (z === 3) return `9 度分数 ×3！差 1 度就 ×5，敢再赌吗？`;
  if (z === 2) return `8 度分数 ×2！再丢可能炸，见好就收？`;
  if (!c.bust) return ok ? '分够了！现在可收工，再丢也炸不了' : '安全，放心继续丢！';
  return ok ? `<b>${c.bust}/${c.n} 会炸</b>，见好就收还是再赌？` : `<b>${c.bust}/${c.n} 会炸</b>，还差 ${cn(left)} 分`;
}
const PLAY_TUT = [
  ['tap', '#hud-score', '1/8 · 每天攒够目标分过关', '看这里：这是你当前的<b>分数</b>和<b>今日目标</b>。<br>第 1 天攒够 <b>60 分</b>就能过关！'],
  ['act', '#draw', '2/8 · 先丢一个试试', '点下方「往炉里丢」，从袋里随机抽 1 个丢进炉子！'],
  ['act', '#draw', '3/8 · 抽到了大煤球', '刚才抽到 <b>大煤球</b>：+35 分，炉子升 3 度。<br>再丢 1 个试试！'],
  ['act', '#bag-btn', '4/8 · 看看袋里还剩啥', '抽到 <b>中煤球</b>，现在 55 分。<br>点右上角 <b>🎒</b>，看看袋里还剩哪些东西！'],
  ['act', '#draw', '5/8 · 再丢一个达标', '袋里每种东西加的分和温度都不同。<br>再丢 1 个，先凑够 <b>60 分</b>！'],
  ['tap', '@hotzone', '6/8 · 为什么要进高温区？', '够 60 分就能收工了——但先别急！<br>烧进右侧 <b>8~10 度高温区</b>，不仅分数翻 <b>2~5 倍</b>，过关还会<b>额外发高温奖金（¥）</b>，让你在杂货铺买更多强力道具！<br>（注意：超过 10 度会炸炉）'],
  ['tap', '#odds', '7/8 · 看懂底部概率条', '怕炸？看按钮下方这条概率条：<br><b>红色</b>代表会炸，<b>黄色</b>代表刚好 10 度（×5），<b>白色</b>代表安全。<br>现在大半是白的，趁风险不大，再赌 1 个进高温区拿奖金！'],
  ['act', '#draw', '8/8 · 冲进高温区！', '点「往炉里丢」，搏一把冲进 <b>8 度高温区</b>！'],
];
function shopTutStep() {
  if (shopStep === 0) return ['act', '.shelf', '杂货铺 1/3 · 花钱买道具变强', '过关领到工钱了！赶紧花钱买道具强化袋子——后面关卡越来越难，<b>丰富多样的道具和配件</b>才能帮你过关！点上面任意一个买进袋子。'];
  if (shopStep === 1) return ['tap', '[data-act=roll]', '杂货铺 2/3 · 刷新货架', '没挑到合心意的？点<b>「换一批」</b>可以花钱刷新货架！<br>后期钱花不完时，多刷货架买强力道具和配件，轻松冲出超高分！'];
  if (shopStep === 2) {
    if (S.credits >= Core.purgeCost(S) && S.master.length > Core.MIN_BAG) {
      return ['act', '[data-act=burn]', '杂货铺 3/3 · 花钱精简袋子', '点这里可以永久删掉容易炸炉的「+4度 旺煤球」，点一下试试！'];
    }
    return ['tap', '[data-act=burn]', '杂货铺 3/3 · 花钱精简袋子', '以后钱够时，点这里可以永久删掉容易炸炉的「+4度 旺煤球」，让袋子更稳。<br>点任意处结束教学！'];
  }
  if (shopStep === 3 && burning) return ['act', '#inv', '点一个永久扔掉', '现在点下面任意一个（推荐点红色的 <b>+4度 旺煤球</b>）就能永久删掉！'];
  return null;
}
function halo() { $('halo').style.display = 'none' }
function spotHide() { $('spot').className = ''; lastSpot = null }
let lastSpot = null;
function spotShow(mode, target, title, body) {
  lastSpot = [mode, target, title, body];
  const sp = $('spot'), a = $('app').getBoundingClientRect();
  let rect;
  if (target === '@hotzone') {
    const uh = J.h * .82 / S.maxHeat, gx = J.x + J.w + 8, gw = 54;
    const yTop = lvl(S.maxHeat) - uh * .5, yBot = lvl(S.maxHeat - 2) + uh * .5;
    rect = { l: gx - 4, t: yTop - 4, w: gw + 8, h: yBot - yTop + 8 };
  } else {
    const el = document.querySelector(target);
    if (!el) return spotHide();
    const r = el.getBoundingClientRect(), p = target === '#hud-score' ? 2 : 4;
    rect = { l: Math.max(2, r.left - a.left - p), t: Math.max(2, r.top - a.top - p), w: Math.min(a.width - 4, r.width + p * 2), h: r.height + p * 2 };
  }
  const cut = $('spot-cut');
  Object.assign(cut.style, { left: rect.l + 'px', top: rect.t + 'px', width: rect.w + 'px', height: rect.h + 'px' });
  Object.assign($('sb-t').style, { left: '0px', top: '0px', width: a.width + 'px', height: Math.max(0, rect.t) + 'px' });
  Object.assign($('sb-b').style, { left: '0px', top: (rect.t + rect.h) + 'px', width: a.width + 'px', height: Math.max(0, a.height - rect.t - rect.h) + 'px' });
  Object.assign($('sb-l').style, { left: '0px', top: rect.t + 'px', width: Math.max(0, rect.l) + 'px', height: rect.h + 'px' });
  Object.assign($('sb-r').style, { left: (rect.l + rect.w) + 'px', top: rect.t + 'px', width: Math.max(0, a.width - rect.l - rect.w) + 'px', height: rect.h + 'px' });
  $('spot-h').textContent = title;
  $('spot-b').innerHTML = body;
  $('spot-next').style.display = mode === 'tap' ? 'block' : 'none';
  sp.className = 'on ' + mode;
  const card = $('spot-card'), ch = card.offsetHeight || 120;
  const topPos = rect.t + rect.h / 2 > a.height * .52 ? Math.max(12, rect.t - ch - 12) : Math.min(a.height - ch - 12, rect.t + rect.h + 12);
  card.style.top = topPos + 'px';
}
function guide() {
  if (screen === 'play') {
    const freeHot = lesson && S.stage === 1 && S.attempt === 1 && S.phase === 'PLAYING' && tutStep === 8;
    $('say').className = freeHot ? 'teach' : '';
    $('say').innerHTML = freeHot
      ? `<span>🎉 进 <b>8 度高温区</b> 了！分数 ×2、高温奖金 +¥20！现在既可点「收工领钱」，也可继续赌 10 度（×5）！</span>`
      : `<span>${hint()}</span>`;
    if ($('jar').clientHeight !== guide.h) { guide.h = $('jar').clientHeight; layout() }
    if (lesson && S.stage === 1 && S.attempt === 1 && S.phase === 'PLAYING' && !busy && !$('bag-pop').classList.contains('on')) {
      const step = PLAY_TUT[tutStep];
      if (step) {
        requestAnimationFrame(() => spotShow(...step));
        setTimeout(() => { if (lesson && screen === 'play' && !busy && PLAY_TUT[tutStep] === step) spotShow(...step) }, 120);
        return;
      }
    }
    return spotHide();
  }
  if (screen === 'shop') {
    if (lesson && S.stage === 1) {
      const step = shopTutStep();
      if (step) { requestAnimationFrame(() => spotShow(...step)); return }
    }
    return spotHide();
  }
  spotHide();
}
function endLesson() { lesson = false; store.set('taught9', true); spotHide() }

let wasLives = 3;
function render() {
  $('app').className = screen === 'title' ? 'title' : S.phase === 'PLAYING' ? '' : 'wait';
  $('dayno').innerHTML = `第${S.stage}天<small> ${S.endless ? '加班' : '共' + LAST + '天'}</small>`;
  $('lives').innerHTML = hearts(S.fuses, S.maxFuses || 3); $('lives').setAttribute('aria-label', `剩余 ${S.fuses} 点生命值`); if (S.fuses !== wasLives) { $('lives').children[Math.min((S.maxFuses || 3) - 1, Math.min(S.fuses, wasLives))]?.classList.add('pop'); wasLives = S.fuses }
  $('money').textContent = '💰 ¥' + cn(S.credits);
  const d0 = Core.dayOf(S.stage), evEl = $('day-ev');
  if (screen === 'play' && (d0.start || d0.cap || d0.add)) { evEl.className = 'on'; evEl.textContent = `⚠️ 今日事件：${d0.n} — ${d0.d}` } else { evEl.className = ''; evEl.textContent = '' }
  const sc = Core.scoreOf(S), ok = sc >= S.target, z = Core.zone(S.heat, S.maxHeat), o = Core.odds(S), c = count(), play = S.phase === 'PLAYING', mh = S.maxHeat;
  $('score').className = 'hy' + (ok ? ' ok' : ''); $('bar').className = ok ? 'ok' : ''; $('bar').firstChild.style.transform = `scaleX(${Math.min(1, sc / S.target)})`;
  $('fm').textContent = S.base && z ? (z > 1 || S.gm > 1 ? `${S.base}×${z}${S.gm > 1 ? `×${+S.gm.toFixed(2)}` : ''}=` : '') : '';
  const ht = $('htag'); ht.textContent = `${S.heat}度 / ${mh}炸`; ht.className = z >= 2 ? 'hot' : '';
  $('gt').textContent = cn(S.target);
  $('oB').style.width = o.bust + '%'; $('oP').style.width = o.perfect + '%';
  $('oB').textContent = o.bust >= 26 ? `${c.bust}/${c.n} 会炸` : o.bust >= 13 ? `${c.bust}/${c.n}炸` : '';
  $('oP').textContent = o.perfect >= 34 ? `${c.perf}/${c.n} 刚好${mh}度` : o.perfect >= 15 ? `${c.perf}/${c.n}满${mh}` : '';
  $('oS').textContent = !o.n ? '袋子空了' : o.bust + o.perfect > 78 ? '' : S.shields.length ? '灭火器护体' : `${c.safe}/${c.n} 安全`;
  $('draw').disabled = play && !o.n; $('draw').className = play ? (z === 3 ? 'beat2' : (z === 2 || (S.stage === 1 && !S.drawn.length)) ? 'beat1' : '') : '';
  const pd = Core.payDetail(sc, S.target, S.stage, z);
  const payHint = pd.zBonus || pd.over ? `底薪¥${pd.base}${pd.zBonus ? ` + 高温¥${pd.zBonus}` : ''}${pd.over ? ` + 超额¥${pd.over}` : ''}` : `底薪 ¥${pd.base}`;
  $('cash').innerHTML = ok ? `<span>💰 收工领 ¥${cn(pd.total)}</span><small>${payHint}</small>` : !S.drawn.length ? `<span>攒够 ${cn(S.target)} 分就能收工</span>` : `<span>还差 ${cn(S.target - sc)} 分才能收工</span>`;
  $('cash').classList.toggle('ok', ok && play);
  $('mods-hud').innerHTML = screen === 'play' ? S.mods.map(m => {
    const left = m === 'cold' ? Math.max(0, 2 - S.drawn.length) : m === 'thermo' ? (S.thermoUsed ? 0 : 1) : null;
    const cls = left === 0 ? 'used' : '';
    const badge = left > 0 ? `<b>${left}</b>` : '';
    return `<button class="${cls}" data-mod="${m}" data-tip="【锅炉配件】${MODS[m].n}：${MODS[m].d}">${Art.svg(m, 24)}${badge}</button>`;
  }).join('') : '';
  const bb = $('bag-btn'); bb.className = c.bust && play ? 'hot' : ''; bb.textContent = c.bust && play ? `🎒 剩${c.n} · ${c.bust}炸` : `🎒 剩 ${c.n} 个`;
  const sb = $('slot-btn');
  if (S.slot && play) { sb.className = 'on'; sb.innerHTML = `${Art.svg(S.slot.id, 24)}<span>火钳：点我丢</span>`; } else { sb.className = ''; sb.innerHTML = ''; }
  const pk = $('peek-tag');
  if (S.peeked && play) {
    const br = Core.branches(S, S.peeked), isB = br.some(r => r.bust), isP = !isB && br.some(r => r.perfect);
    const tag = isB ? '会炸!' : isP ? `刚好${mh}度!` : '安全';
    pk.className = 'on' + (isB ? ' bust' : isP ? ' perf' : '');
    pk.innerHTML = `${Art.svg(S.peeked, 22)}<span>下一颗：${BALLS[S.peeked].n} (${tag})</span>`;
  } else { pk.className = ''; pk.innerHTML = ''; }
  const bp = $('btn-peek'), bs = $('btn-skip');
  bp.disabled = !play || !o.n || !S.peeks || !!S.peeked;
  bp.classList.toggle('on', play && !!S.peeks && !S.peeked && c.bust > 0);
  bp.textContent = S.peeked ? '👁️ 已偷看' : `🔍 偷看下一颗 (${S.peeks || 0})`;
  bs.disabled = !play || !o.n || !S.skips;
  bs.classList.toggle('on', play && !!S.skips && (!!S.peeked || c.bust > 0));
  bs.textContent = `💨 跳过这一颗 (${S.skips || 0})`;
  const left = Object.fromEntries(group(S.pile)), all = group(S.master.concat(S.pile.filter(b => b.temp))); all.sort((a, b) => !left[a[0]] - !left[b[0]]);
  $('bag-list').innerHTML = all.map(([id]) => {
    const n = left[id] || 0, br = Core.branches(S, id), cls = !n ? 'gone' : !play ? '' : br.some(r => r.bust) ? 'bust' : br.some(r => r.perfect) ? 'perf' : '', r = br[0];
    const d = br.length > 1 ? '±1度' : deg(r.dh), tag = cls === 'bust' ? ' 炸' : cls === 'perf' ? ' ×5' : '';
    return `<button class="br ${cls}" data-tip="${about(id)}">${Art.svg(id, 28)}<span><b>${d}</b> +${Math.round(r.y)}分<em>${tag}</em></span><span class="no" style="flex:none">×${n}</span></button>`
  }).join('');
  guide();
  snd.hum(play && screen === 'play' && z === 3 ? .16 : play && screen === 'play' && z === 2 ? .08 : 0);
}
function clearJar() { V.balls = []; V.cracks = null; V.dead = V.boom = 0; V.heat = 0; V.num = 0; V.numTo = null; V.ts = 1; V.beat = 0; $('num').textContent = '0'; $('mid').innerHTML = '' }

/* ---------- 流程 ---------- */
function start(daily, learn, instant) {
  lesson = !!learn; tutStep = 0; shopStep = 0; const day = today(); runStartAt = Date.now();
  const stv = daily || learn ? 'iron' : selectedStove, stk = daily || learn ? 0 : selectedStake;
  S = Core.newGame(daily ? Core.hash('daily', day) : (Math.random() * 2 ** 32) >>> 0, daily, lesson, stv, stk); S.day = day; wasLives = S.fuses;
  const m = getMeta(); if (!learn) { m.runs++; saveMeta(m) }
  S.master.forEach(b => discover('ball', b.id)); S.mods.forEach(id => discover('mod', id));
  track('game_start', { stove: stv, stake: stk, daily: !!daily, is_lesson: lesson, run_count: m.runs });
  if (instant || learn) begin(); else dayPage();
}
function begin() { $('ov').className = ''; screen = 'play'; lockUntil = 0; clearJar(); busy = false; queued = false; canSkip = false; render(); layout(); guide(); if (S.heat) V.heat = S.heat }

async function doDraw(slot) {
  if (screen !== 'play' || S.phase !== 'PLAYING') return;
  if (busy) { if (!slot && !lesson) queued = true; return }
  if (slot ? !S.slot : !S.pile.length) { snd.no(); return }
  busy = true; queued = false; spotHide(); $('draw').classList.add('hit'); setTimeout(() => $('draw').classList.remove('hit'), 80);
  const o = Core.odds(S), risk = slot ? 0 : o.bust, pz = Core.zone(S.heat, S.maxHeat), { s: N, ev } = Core.draw(S, slot), id = ev.ball.id, x0 = J.x + J.w * rnd(.48, .64);
  const hold = (!S.peeked && risk > 0) ? 170 + Math.min(480, risk * 8) : 0;
  V.drop = { id, x: x0, x0, y: J.y - 46, y0: J.y - 46, k: 0, hid: hold > 0 };
  if (hold) { $('say').innerHTML = '<span>抽到的是……</span>'; snd.rise(hold); await wait(hold) }
  const big = ev.bust || ev.perfect || ev.saved;
  Object.assign(V.drop, { hid: false, k: 0, x: x0, dur: big ? .42 : .18 });
  await new Promise(r => { V.drop.done = r; V.drop.fall = true });
  const y = Math.min(lvl(V.heat), J.b - 14), n = S.drawn.length; S = N; buzz(12);
  discover('ball', id);
  if (!ev.saved) V.balls.push({ id, x: x0, y, vx: rnd(-60, 60), vy: 260 });
  splash(x0, 330 + Math.max(0, ev.dh) * 70); burst(x0, y, 14 + Math.max(0, ev.dh) * 4, 270, ['#f7c948', '#f0812b', BALLS[id].c], { up: true });
  if (ev.cash) { snd.coin(2); pop(x0, y - 48, `钱包 +¥${ev.cash}`, '#ffd76a', 26); const me = $('money'); me.style.animation = 'none'; void me.offsetWidth; me.style.animation = 'bump .25s' }
  if (ev.saved) {
    V.num = Core.scoreOf(S); snd.shield(); ring(x0, y, '#fbf7ea'); flash(.5); shake(10); V.stop = .12; burst(x0, y, 60, 520, ['#fff', '#cfeaf2']); pop(J.x + J.w / 2, y - 30, '灭火器挡住了', '#fff', 30); render(); await wait(450);
  } else if (ev.bust) return meltdown(ev);
  else {
    snd.plop(n); shake(2 + n * .5); render();
    if (lesson && S.stage === 1 && S.attempt === 1) track('lesson_step', { step: S.drawn.length, heat: S.heat, score: Core.scoreOf(S) });
    if (ev.mods && ev.mods.length) {
      pulseMods(ev.mods);
      if (ev.mods.includes('cold')) pop(x0, y - 50, '小风门 −1度', '#cfeaf2', 24);
    }
    if (ev.thermo) { snd.shield(); pop(J.x + J.w / 2, y - 78, '稳压表强行压住！', '#ffd76a', 28) }
    pop(x0, y - 22, `+${Math.round(ev.y)}分`, ev.y >= 80 ? '#8bf0ad' : '#e8f4fa', clamp(22 + ev.y / 7, 24, 42));
    if (ev.dh) pop(x0 + (ev.dh > 0 ? 34 : -34), y - 48, ev.dh > 0 ? `+${ev.dh}度` : `降温 ${ev.dh}度`, ev.dh > 0 ? '#ff9f68' : '#8fd8f7', 22);
    const fxTag = ev.twin ? `🪞 镜子变${BALLS[ev.eff].n}！` : ev.eff === 'cata' ? '🔥 火柴：下个分数×2！' : ev.eff === 'insure' ? '🧯 灭火器护盾就位！' : ev.eff === 'ice' ? '❄️ 冰块救命降温！' : ev.eff === 'temper' && ev.y > 20 ? '💧 湿毛巾高温加分！' : ev.eff === 'snow' && ev.y > 15 ? '❄️ 雪球连击加分！' : '';
    if (fxTag) pop(J.x + J.w / 2, y - 82, fxTag, '#ffd76a', 23);
    if (ev.g) pop(J.x + J.w / 2, y - 62, `总分 +${Math.round(ev.g * 100)}%`, '#ffd76a', 28);
    if (ev.perfect) return perfect();
    const z = Core.zone(S.heat, S.maxHeat);
    if (z > pz) { snd.zone(z); ring(x0, y, zoneC()); pop(J.x + J.w / 2, lvl(S.heat) - 42, `分数×${z}`, '#ffd76a', z === 3 ? 48 : 42); flash(z === 3 ? .3 : .15, '240,97,43'); shake(z * 3); V.stop = .05 }
    await wait(50);
  }
  if (lesson && S.stage === 1 && S.attempt === 1) {
    if (tutStep === 1 && S.drawn.length === 1) tutStep = 2;
    else if (tutStep === 2 && S.drawn.length === 2) tutStep = 3;
    else if (tutStep === 4 && S.drawn.length === 3) tutStep = 5;
    else if (tutStep === 7 && S.drawn.length === 4) tutStep = 8;
  }
  busy = false; guide();
  if (checkDeadEnd()) return;
  if (queued) { queued = false; if (Core.odds(S).bust === 0 && S.pile.length) doDraw() } // 连点只自动连丢炸不了的
}
function showDeadAlert(key, title, html) {
  if (store.get(key, false)) { busy = true; setTimeout(tally, 450); return true }
  busy = true; spotHide();
  $('al-h').textContent = title;
  $('al-b').innerHTML = html;
  $('alert-pop').classList.add('on');
  const done = mute => {
    if (mute) store.set(key, true);
    $('alert-pop').classList.remove('on');
    tally();
  };
  $('al-ok').onclick = () => done(false);
  $('al-no').onclick = () => done(true);
  return true;
}
function checkDeadEnd() {
  if (screen !== 'play' || S.phase !== 'PLAYING') return false;
  const sc = Core.scoreOf(S);
  if (sc >= S.target) return false;
  const c = count(), diff = cn(S.target - sc);
  if (!c.n && !S.slot) {
    return showDeadAlert('noHintEmpty', '全投完啦！分数还是不够', `袋子已经空了，还差 <b>${diff} 分</b>没达标，生命值 <b>−1</b>。<br><br>💡 <b>小提示</b>：去杂货铺多买<b>升温 / 加分道具</b>，烧进 <b>8~10 度高温翻倍区</b>拿高分！`);
  }
  if (c.n > 0 && c.bust === c.n && !S.shields.length && !S.slot) {
    return showDeadAlert('noHintMax', '温度到顶啦！但分数还不够', `袋里剩下的每颗扔进去都会炸炉，还差 <b>${diff} 分</b>没达标，生命值 <b>−1</b>。<br><br>💡 <b>小提示</b>：去杂货铺多买<b>降温道具</b>（冰块/雪球/湿毛巾——降温道具也计分哦！）或装上<b>火钳 / 加厚炉壁</b>！`);
  }
  return false;
}
async function perfect() {
  const x = J.x + J.w / 2, y = lvl(S.maxHeat);
  V.stop = .25; flash(1, '255,244,205'); snd.perfect(); buzz([40, 30, 90]); shake(16);
  await wait(230);
  for (let i = 0; i < 3; i++) ring(x, y, ['#fff', '#f7c948', '#f0812b'][i], 500 + i * 330);
  burst(x, y, 150, 900, ['#fff', '#f7c948', '#f0812b', '#d8392b'], { r: 7, g: 600 }); smoke(14); for (let i = 0; i < NS; i++) sv[i] += rnd(-300, 300);
  mid('h good', `正好 ${S.maxHeat} 度！`); await wait(480);
  if (Core.scoreOf(S) < S.target) {
    return showDeadAlert('noHintMax', '温度到顶啦！但分数还不够', `已经烧到 <b>${S.maxHeat} 度</b>红线（×5），但还差 <b>${cn(S.target - Core.scoreOf(S))} 分</b>没达标，生命值 <b>−1</b>。<br><br>💡 <b>小提示</b>：去杂货铺多买<b>降温道具</b>（冰块/雪球/湿毛巾——降温道具也计分哦！）或装上<b>火钳 / 加厚炉壁</b>，在到顶前把分叠更高！`);
  }
  tally();
}
async function doCash() {
  if (busy || screen !== 'play' || S.phase !== 'PLAYING') return;
  const sc = Core.scoreOf(S);
  if (sc < S.target && !doCash.sure) { snd.no(); shake(4); if (!S.drawn.length) return tip('还没往炉里丢东西呢，先点上面的「往炉里丢」！'); tip(`还差 ${cn(S.target - sc)} 分才够过关！现在收工算输，生命值 −1。真要放弃再点一次`, 3200); doCash.sure = true; setTimeout(() => doCash.sure = false, 3200); return }
  doCash.sure = false; $('tip').classList.remove('on'); busy = true; tally();
}
function nextOne() { // 在高温收工时，告诉玩家下一个本来是什么
  const nb = S.pile[0]; if (!nb || S.heat < S.maxHeat - 2) return;
  const br = Core.branches(S, nb.id); const t = br.length > 1 ? '，那就看运气了' : br[0].bust ? '，丢了就炸。收得对！' : br[0].perfect ? `，正好 ${S.maxHeat} 度，可惜了` : '，其实还能再丢';
  mid('p', Art.svg(nb.id, 30) + `<span>下一个是${BALLS[nb.id].n}${t}</span>`);
}
async function tally() {
  const snap = S, { s: N, ev } = Core.settle(S); $('mid').innerHTML = ''; S.phase = 'SETTLE'; render(); $('say').className = ''; $('say').innerHTML = `<span>本关目标 ${cn(ev.target)} 分</span>`;
  const cx = W / 2, cy = H * .3;
  canSkip = true; V.numTo = ev.base; V.num = 0;
  const big = mid('x', ev.base); snd.slam(0); shake(5); await wait(320, true);
  const hit = async (m, i, t) => { big.remove(); big.className = 'x y slam'; big.textContent = '×' + m; $('mid').append(big); V.numTo = Math.floor(V.numTo * m + 1e-6); snd.slam(i); shake(6 + i * 4); buzz(25); flash(.1 * i, '247,201,72'); burst(cx, cy, 30 + i * 18, 420 + i * 130, ['#f7c948', '#f0812b', '#fff']); await wait(400, true) };
  if (ev.zone > 1) await hit(ev.zone, 2);
  if (ev.gm > 1) await hit(ev.gm, 4);
  V.numTo = ev.score; big.className = 'x'; void big.offsetWidth; big.className = 'x slam' + (ev.pass ? ' y' : ''); big.textContent = cn(ev.score);
  for (let i = 0; i < 10; i++) setTimeout(() => snd.tick(i / 10), i * 28);
  if (ev.pass) {
    const ratio = ev.score / ev.target, p = ev.pay || { base: ev.gain, zBonus: 0, over: 0, total: ev.gain };
    mid('h good', ev.perfect ? `完美到顶！领工钱 ¥${cn(ev.gain)}` : `过关！领工钱 ¥${cn(ev.gain)}`); snd.slam(ratio >= 4 ? 6 : 4); shake(Math.min(24, 5 + ratio * 2));
    const lines = [`底薪 ¥${p.base}`, p.zBonus ? `高温奖金 +¥${p.zBonus}` : '', p.over ? `超额奖金 +¥${p.over}` : '', ev.streakBonus ? `连顶奖金 +¥${ev.streakBonus}` : '', ev.interest ? `存钱罐 +¥${ev.interest}` : ''].filter(Boolean).join(' · ');
    mid('p', `<span>工资条：${lines}</span>`);
    burst(cx, cy, Math.min(200, 40 + ratio * 24), 500 + Math.min(600, ratio * 60), ['#f7c948', '#fff', '#d8392b', '#4b9a6f'], { r: 6 });
    if (ev.fuse) { mid('p', Art.heart(1) + '<span>急救包：生命值 +1</span>'); $('lives').innerHTML = hearts(N.fuses, N.maxFuses || 3) }
    if (!ev.perfect) nextOne();
    $('say').innerHTML = `<span>${lines} = 到手 <b>¥${cn(ev.gain)}</b>！</span>`;
    const cr = $('money').getBoundingClientRect(), a = $('app').getBoundingClientRect(), nC = Math.min(22, 6 + ev.gain / 18 | 0), c0 = snap.credits;
    for (let i = 0; i < nC; i++) V.coins.push({ x: cx + rnd(-70, 70), y: cy + 40 + rnd(-30, 30), x1: cr.left - a.left + 14, y1: cr.top - a.top + 14, o: rnd(-90, 90), t: -i * .07 - .4, d: .5, hit() { snd.coin(i); const e = $('money'); e.textContent = '💰 ¥' + cn(Math.round(c0 + ev.gain * (i + 1) / nC)); e.style.animation = 'none'; void e.offsetWidth; e.style.animation = 'bump .18s' } });
    await wait(650); await wait(S.heat >= S.maxHeat - 2 && !ev.perfect ? 1900 : 1250, true);
    V.coins = []; S = N; if (S.stage > 0) { record(); checkAch(getMeta(), { day: S.stage + 1, score: ev.score, credits: S.credits, perfect: ev.perfect, streak: S.perfectStreak, win: ev.victory, stove: S.stove, stake: S.stake }) } canSkip = false;
    track('round_end', { day: S.stage, attempt: S.attempt, result: 'pass', heat: S.heat, max_heat: S.maxHeat, score: ev.score, target: ev.target, ratio: +(ev.score / ev.target).toFixed(2), perfect: ev.perfect, streak: S.perfectStreak, draws: S.drawn.length, fuses_left: S.fuses, credits: S.credits, stove: S.stove, daily: S.daily, is_lesson: lesson });
    if (ev.victory) return endPage(true);
    shop();
  } else {
    snd.fail(); mid('h red', `还差 ${cn(ev.target - ev.score)} 分`); mid('p', `<span>没交够指标，生命值 −1${N.fuses ? `，剩余 ${N.fuses} 点` : ''}</span>`); S = { ...snap, fuses: N.fuses, phase: 'SETTLE' }; render();
    await wait(500); await wait(1600, true); S = N; canSkip = false;
    track('round_end', { day: S.stage, attempt: S.attempt, result: 'low', heat: S.heat, max_heat: S.maxHeat, score: ev.score, target: ev.target, ratio: +(ev.score / ev.target).toFixed(2), perfect: false, draws: S.drawn.length, fuses_left: S.fuses, credits: S.credits, stove: S.stove, daily: S.daily, is_lesson: lesson });
    retry('low', ev);
  }
}
async function meltdown(ev) {
  const x = J.x + J.w / 2, y = J.b - J.h * .5; V.num = V.numTo = 0; $('num').textContent = '0'; render(); $('say').className = ''; $('say').innerHTML = `<span>${S.heat} 度，超过了 ${S.maxHeat} 度红线！</span>`;
  V.stop = .1; flash(.9, '255,244,205'); snd.boom(); snd.hum(0); buzz([80, 40, 160]); shake(30); V.ts = .35; V.boom = 1; smoke(16, true);
  V.cracks = Array.from({ length: 10 }, (_, i) => { let a = i / 10 * 6.28 + rnd(-.2, .2), px = x, py = y; const p = [[px, py]]; for (let k = 0; k < 5; k++) { a += rnd(-.5, .5); px = clamp(px + Math.cos(a) * rnd(14, 34), J.x, J.x + J.w); py = clamp(py + Math.sin(a) * rnd(18, 40), J.y, J.b); p.push([px, py]) } return p });
  burst(x, y, 150, 1100, ['#d8392b', '#f0812b', '#f7c948', '#5a5249', INK], { r: 8 }); for (const b of V.balls) { b.vx = rnd(-700, 700); b.vy = rnd(-900, -200) }
  await wait(850); V.ts = 1; V.dead = 1; canSkip = true;
  if (ev.mods && ev.mods.length) pulseMods(ev.mods);
  if (S.stage > 0) checkAch(getMeta(), { day: S.stage, boom: true });
  track('round_end', { day: S.stage, attempt: S.attempt, result: 'boom', heat: S.heat, max_heat: S.maxHeat, over: ev.over, score: 0, before_score: ev.before, target: S.target, draws: S.drawn.length, fuses_left: S.fuses, credits: S.credits, stove: S.stove, daily: S.daily, is_lesson: lesson });
  const boomTitle = ev.onlyBust ? '天选倒霉蛋！就这1个会炸！' : ev.over === 1 ? '就差 1 度！差点 ×5 封神！' : `炸了，超了 ${ev.over} 度`;
  mid('h red', boomTitle);
  mid('p', `<span>${ev.before ? `这 ${cn(ev.before)} 分烧没了` : '这关白干'}，生命值 −1${S.fuses ? `，剩余 ${S.fuses} 点` : ''}${ev.salvage ? `<br>废铁回收折现 ¥${ev.salvage}` : ''}</span>`);
  await wait(500); await wait(1500, true); canSkip = false; retry('boom', ev);
}
function retry(why, ev) { record(); if (S.fuses <= 0) return endPage(false, why, ev); S = Core.startRound(S); begin(); if (!lesson) { $('say').innerHTML = `<span>第 ${S.stage} 天重来，剩余 ${S.fuses} 点生命值。袋子和钱都还在。</span>` } }
function record() {
  store.set('best', Math.max(store.get('best', 0), S.best)); store.set('day2', Math.max(store.get('day2', 0), S.stage));
  if (S.daily) { const d = store.get('daily2', {}); store.set('daily2', { day: S.day, stage: Math.max(d.day === S.day ? d.stage : 0, S.stage) }) }
}

/* ---------- 各个页面 ---------- */
function show(html, cls = '') { $('tip').classList.remove('on'); $('ov').innerHTML = html; $('ov').className = 'on ' + cls; $('ov').scrollTop = 0; $('mid').innerHTML = ''; spotHide(); snd.hum(0) }
const daysStrip = cur => `<div class="days">${Core.TARGETS.map((t, i) => `<div class="${i + 1 < cur ? 'ok' : i + 1 === cur ? 'now' : ''}"><b class="hy">${i + 1 < cur ? '完成' : t}</b>第${i + 1}天</div>`).join('')}</div>`;
function dayPage() {
  screen = 'day'; lockUntil = performance.now() + 300; const d = Core.dayOf(S.stage), odd = d.start || d.cap || d.add;
  const addIcons = d.add ? `<div class="ev-icons">${d.add.map(id => Art.svg(id, 40)).join('')}</div>` : '';
  show(`<div class="cal" id="cal"><div class="top hy">${S.endless ? '加班模式' : S.daily ? '今日挑战' : '共 ' + LAST + ' 天'}</div><div class="d hy">第 ${S.stage} 天</div></div>
  <div class="ev-card ${odd ? 'hot' : ''}">
    <span class="ev-tag">${odd ? '⚠️ 今日随机事件' : '☀️ 今日天气'}</span>
    <h3>${d.n}</h3>
    <p>${d.d}</p>
    ${addIcons}
  </div>
  <div class="need" style="width:min(340px,92%);align-self:center">
    <div><b class="hy">${cn(S.target)} 分</b>今日目标</div>
    <div class="${odd ? 'hot' : ''}"><b class="hy">${S.maxHeat} 度</b>炸炉红线${d.start ? `<br>开局 ${d.start} 度` : ''}</div>
  </div>
  <div class="row" style="justify-content:center;flex:none">${hearts(S.fuses, S.maxFuses || 3)}<span class="lab">生命值 ${S.fuses} 点</span></div>
  <div class="tap-go">点击任意位置开工 ▸</div>`, 'day-tap');
}
function shop(keep) {
  if (!keep) { burning = pickMod = false; lockUntil = performance.now() + 550; if (lesson && S.stage === 1) shopStep = 0 } screen = 'shop'; V.numTo = 0;
  const c = S.credits, m = S.offers.mod, pc = Core.purgeCost(S), rc = Core.rerollCost(S), can = S.master.length > Core.MIN_BAG, nd = Core.dayOf(S.stage + 1), y = $('ov').scrollTop;
  const price = p => `<div class="price hy">${c < p ? `差¥${p - c}` : '¥' + p}</div>`;
  const isTut = lesson && S.stage === 1;
  const showTip = !isTut && !store.get('shopTip', false);
  show(`<div class="row" style="flex:none"><h2>杂货铺</h2><div style="display:flex;align-items:center;gap:3px">${hearts(S.fuses, S.maxFuses || 3)}</div><div class="hy" style="font-size:16px;white-space:nowrap;background:#ffe9a6;border:2.5px solid var(--k);border-radius:99px;padding:2px 9px;box-shadow:0 2px 0 rgba(29,26,22,.16)">💰 ¥${cn(c)}</div></div>
  ${showTip ? '<div class="shop-tip"><span><b>秘诀：</b>买道具进袋，或花钱删掉「+4度旺煤球」降低炸炉率！</span><button data-act="shopTip">懂了</button></div>' : ''}
  <div class="lab">买道具进袋</div>
  <div class="shelf">${S.offers.balls.map((id, i) => id ? `<button class="card ${c < BALLS[id].p ? 'poor' : ''}" data-act="ball" data-i="${i}"><span class="tag">${BALLS[id].tag}</span>${Art.svg(id, 46)}<b>${BALLS[id].n}</b><span class="v">${baseLine(id)}</span><small>${BALLS[id].d}</small>${price(BALLS[id].p)}</button>` : '<span class="card sold">已入袋</span>').join('')}</div>
  ${m ? `<div class="lab">锅炉配件（永久生效）</div><button class="wide ${c < MODS[m].p ? 'poor' : ''}" data-act="mod">${Art.svg(m, 38)}<div><b>${MODS[m].n}</b><small>${MODS[m].d}</small></div>${price(MODS[m].p)}</button>` : ''}
  <div class="two" style="flex:none"><button class="wide ${burning ? 'on' : ''} ${c < pc || !can ? 'poor' : ''}" data-act="burn"><div><b>${burning ? '点下方道具删' : '花钱精简'}</b><small>${burning ? '再点取消' : can ? '删易炸道具更稳' : '至少留5个'}</small></div><div class="price hy" style="min-width:62px">¥${pc}</div></button><button class="wide ${c < rc ? 'poor' : ''}" data-act="roll"><div><b>换一批</b><small>刷新货架</small></div><div class="price hy" style="min-width:62px">¥${rc}</div></button></div>
  <div class="lab">${burning ? '点下方一个道具永久扔掉（推荐删 +4度旺煤球）：' : `你的袋子 · 共 ${S.master.length} 个`}</div>
  <div id="inv">${group(S.master).map(([id, n]) => `<button class="${id === lastBought ? 'new' : ''}" data-act="inv" data-id="${id}" data-tip="${about(id)}">${Art.svg(id, 28)}×${n}</button>`).join('')}</div>
  <div class="mods"><span class="lab">${pickMod ? '点一个换掉：' : '已装配件'}</span>${[0, 1, 2].map(i => S.mods[i] ? `<button class="${pickMod ? 'pick' : ''}" data-act="rep" data-i="${i}" data-tip="${MODS[S.mods[i]].n}：${MODS[S.mods[i]].d}">${Art.svg(S.mods[i], 28)}</button>` : '<i></i>').join('')}</div>
  <span class="sp"></span><div class="lab" style="text-align:center">明天目标 ${cn(Core.targetOf(S.stage + 1))} 分${nd.start || nd.cap || nd.add ? ` · ${nd.n}` : ''}</div><button class="go" data-act="next">去第 ${S.stage + 1} 天</button>`, burning ? 'burning' : '');
  if (keep) $('ov').scrollTop = y;
  guide();
}
function buy(n, sound = 'buy', el, why = '钱不够') { if (!n) { snd.no(); buzz(30); tip(why); return false } S = n; snd[sound](); buzz(15); if (el) { const r = el.getBoundingClientRect(), a = $('app').getBoundingClientRect(); burst(r.left - a.left + r.width / 2, r.top - a.top + r.height / 2, 30, 420, sound === 'burn' ? ['#d8392b', '#f0812b', INK] : ['#f7c948', '#fff', '#4b9a6f']) } return true }
function endPage(win, why, ev) {
  screen = win ? 'win' : 'over'; endPage.args = [win, why, ev]; lockUntil = performance.now() + 400; if (lesson) endLesson();
  track('run_end', { win: !!win, end_day: S.stage, reason: win ? 'win' : (why || 'over'), best_score: S.best, perfects: S.perfects, duration_sec: runStartAt ? Math.round((Date.now() - runStartAt) / 1000) : 0, stove: S.stove, daily: S.daily, bag_size: S.master.length, mods: S.mods.join(',') });
  if (win) { snd.perfect(); for (let i = 0; i < 7; i++) setTimeout(() => burst(rnd(40, W - 40), rnd(80, H * .5), 45, 600, ['#f7c948', '#d8392b', '#4b9a6f', '#fff'], { r: 7 }), i * 260) } else snd.fail();
  show(`<h2>${win ? '十天都撑过来了！' : `停在第 ${S.stage} 天`}</h2>
  <p>${win ? '全镇暖和了一冬天，多亏你。' : `${why === 'boom' ? `最后一次烧到 ${ev.heat} 度，炸了。` : `最后一次还差 ${cn(ev.target - ev.score)} 分没攒够。`}生命值归零了。${S.endless ? '' : S.stage === LAST ? '就差这最后一天！' : `再撑 ${LAST - S.stage + 1} 天就赢了。`}`}</p>
  <div class="stats"><span><b class="hy">${cn(S.best)}</b>单关最高分</span><span><b class="hy">${S.perfects}次</b>正好烧到顶</span></div>
  ${S.endless ? '' : daysStrip(win ? LAST + 1 : S.stage)}
  ${win ? '<button class="go" data-act="endless">接着加班，没有尽头</button><button class="go" data-act="again">再来一局</button><button class="go" data-act="share">查看本局战绩</button>' : '<button class="go" data-act="again">再来一局</button><button class="go" data-act="share">查看本局战绩</button>'}
  <button class="alt" data-act="title">回首页</button>`, 'center');
}
function title() {
  screen = 'title'; lesson = false; S = Core.newGame(1, false, false, selectedStove, selectedStake); S.heat = 7; S.phase = 'TITLE'; clearJar(); render(); layout();
  ['s1', 'ice', 's3', 'heavy', 's2', 's4', 'quantum'].forEach((id, i) => V.balls.push({ id, x: J.x + 24 + i * 22, y: J.y + 20 + i * 6, vx: 0, vy: 0 }));
  const m = getMeta(), b = Math.max(store.get('day2', 0), m.bestDay), d = store.get('daily2', {});
  const isFresh = m.runs === 0 && !store.get('taught9', false);
  const stoveCards = Object.keys(STOVES).map(id => {
    const stv = STOVES[id], ok = isStoveUnlocked(id, m), on = selectedStove === id, stk = m.stickers?.[id];
    const sticker = stk != null ? `<span class="stk" title="已通关${STAKES[stk].n}">${STAKES[stk].b}</span>` : '';
    return `<button class="stv ${on ? 'on' : ''} ${ok ? '' : 'lock'}" data-act="stove" data-id="${id}">${sticker}${Art.svg(id, 26)}<span>${stv.n}</span><small>${ok ? (on ? '已选' : '切换') : '🔒'}</small></button>`;
  }).join('');
  const stakeBar = `<div class="stakes">${STAKES.map(st => {
    const ok = st.id <= (m.maxStake || 0), on = selectedStake === st.id;
    return `<button class="stk-btn ${on ? 'on' : ''} ${ok ? '' : 'lock'}" data-act="stake" data-i="${st.id}">${st.b} ${st.n}${ok ? '' : '🔒'}</button>`;
  }).join('')}</div>`;
  show(`<div class="plate"><h1>别把炉子烧炸了</h1><p>大雪天替镇上烧锅炉。<br>烧进高温区翻倍拿奖金，烧过红线就炸！${b ? `<br><b>最远第 ${b} 天${m.wins ? ` · 已通关 ${m.wins} 次` : ''}</b>` : ''}</p></div>
  <div class="stoves">${stoveCards}</div>${stakeBar}<p style="text-align:center;font-size:12px;font-weight:700;color:#fff;text-shadow:0 1px 0 var(--k);margin:-4px 0 -2px">${STOVES[selectedStove].n}：${STOVES[selectedStove].d}${selectedStake ? ` · ${STAKES[selectedStake].b}${STAKES[selectedStake].d}` : ''}（点 🔒 看解锁条件）</p>
  <button class="go" data-act="play">开始烧炉${selectedStake ? `（${STAKES[selectedStake].b}${STAKES[selectedStake].n}）` : ''}</button>
  <div class="three"><button class="alt" data-act="daily">今日挑战${d.day === today() ? `·${d.stage}天` : ''}</button><button class="alt" data-act="meta">图鉴成就</button><button class="alt" data-act="help">怎么玩</button></div>
  <div class="copy-foot" style="color:rgba(255,255,255,.78)">© 2026 别把炉子烧炸了 · 版权归作者所有，抄袭必究</div>`, 'title');
}
function metaPage() {
  back = screen; screen = 'meta'; lockUntil = performance.now() + 200;
  const m = getMeta();
  const achHtml = ACH.map(a => {
    const on = m.ach.includes(a.id);
    return `<div class="ach ${on ? 'on' : 'lock'}"><span>${on ? '🏆 ' : '🔒 '}${a.n}</span><small>${a.d}</small></div>`;
  }).join('');
  const ballHtml = order.map(id => {
    const seen = m.seenBalls.includes(id);
    return `<button class="cx ${seen ? '' : 'lock'}" data-tip="${seen ? about(id) : '尚未在局内发现，去杂货铺逛逛吧！'}">${seen ? Art.svg(id, 32) : Art.svg('quantum', 32)}<span>${seen ? BALLS[id].n : '???'}</span></button>`;
  }).join('');
  const modHtml = Object.keys(MODS).map(id => {
    const seen = m.seenMods.includes(id);
    return `<button class="cx ${seen ? '' : 'lock'}" data-tip="${seen ? `${MODS[id].n}：${MODS[id].d}` : '尚未装过此配件，去杂货铺碰碰运气！'}">${seen ? Art.svg(id, 32) : Art.svg('valve', 32)}<span>${seen ? MODS[id].n : '???'}</span></button>`;
  }).join('');
  const stoveList = Object.keys(STOVES).map(id => {
    const stv = STOVES[id], ok = isStoveUnlocked(id, m);
    return `<div class="ach ${ok ? 'on' : 'lock'}"><span>${ok ? '✅ ' : '🔒 '}${stv.n}</span><small>${stv.d}<br>解锁：${stv.unlock}</small></div>`;
  }).join('');
  const stakeList = STAKES.map((st, idx) => {
    const ok = st.id <= (m.maxStake || 0);
    return `<div class="ach ${ok ? 'on' : 'lock'}"><span>${ok ? '✅ ' : '🔒 '}${st.b} ${st.n}</span><small>${st.d}<br>解锁：${idx === 0 ? '默认解锁' : `通关「${STAKES[idx - 1].n}」难度`}</small></div>`;
  }).join('');
  show(`<h2 style="margin-top:0">司炉档案 · 图鉴与成就</h2>
  <div class="stats" style="gap:16px"><span><b class="hy">${m.bestDay || 0}</b>最远天数</span><span><b class="hy">${m.wins}</b>通关次数</span><span><b class="hy">${m.totalPerfects}</b>到顶×5</span><span><b class="hy">${cn(m.bestScore)}</b>单日最高</span></div>
  <h2>6 款锅炉与解锁条件</h2><div class="ach-grid">${stoveList}</div>
  <h2>4 档暴雪难度与解锁条件</h2><div class="ach-grid">${stakeList}</div>
  <h2>成就（${m.ach.length}/${ACH.length}）</h2><div class="ach-grid">${achHtml}</div>
  <h2>道具图鉴（${m.seenBalls.length}/${order.length}）</h2><div class="codex">${ballHtml}</div>
  <h2>锅炉配件（${m.seenMods.length}/${Object.keys(MODS).length}）</h2><div class="codex">${modHtml}</div>
  <button class="go" data-act="close">返回</button>`, 'help');
}
function helpPage() {
  back = screen; screen = 'help'; lockUntil = performance.now() + 250;
  const row = (id, b, s, p) => `<tr><td>${Art.svg(id, 30)}</td><td>${b}<small>${s}</small></td><td style="text-align:right;white-space:nowrap">${p}</td></tr>`;
  show(`<h2 style="margin-top:0">30 秒看懂怎么玩</h2>
  <p><b>1. 盲抽道具攒分：</b>点「往炉里丢」从袋里随机抽 1 个进炉，炉子升温、分数累加。</p>
  <p><b>2. 越热分数越翻倍：</b>烧到 8 度总分直接 ×2，9 度 ×3，正好 10 度 ×5！但超过红线就炸炉归零。</p>
  <p><b>3. 炉边战术技（每关各 1 次）：</b>点「🔍 偷看下一颗」可提前瞄一眼袋口是什么；点「💨 跳过这一颗」可直接把袋口那颗踢飞不进炉！关键时刻用好能保命翻盘。</p>
  <p><b>4. 攒够分过关领工钱：</b>攒够每关目标分就能收工过关，领底薪 + 高温奖金（8度多给 ¥20、9度多给 ¥40、10度多给 ¥80），去杂货铺买道具、装配件、花钱精简！撑过 10 天就赢。</p>
  <h2>温度倍率表（平时 10 度到顶）</h2><table><tr><td></td><td>7 度及以下</td><td>分数 ×1（安全区）</td></tr><tr style="background:#f7dc9a"><td></td><td>8 度</td><td>本关总分 <b>×2</b>（过关多领 ¥20）</td></tr><tr style="background:#f6b98a"><td></td><td>9 度</td><td>本关总分 <b>×3</b>（过关多领 ¥40）</td></tr><tr style="background:#f7a08f"><td></td><td>正好 10 度</td><td>本关总分 <b>×5</b>（过关多领 ¥80）</td></tr><tr style="background:var(--red);color:#fff"><td></td><td>超过 10 度</td><td>炸炉！本关归零，生命值 −1</td></tr></table><p>注：炉壁裂了（9度到顶）或装了加厚炉壁（11度到顶）时，倍率区会跟着红线一起挪。</p>
  <h2>生命值怎么算</h2><p>整局初始 3 点生命值。炸炉或分不够强行收工，生命值 −1，本关重来（袋子和钱包都在）；生命值归零从第 1 天重来。</p>
  <h2>10 天目标与随机事件</h2><table>${Core.DAYS.map((d, i) => `<tr><td class="hy">${i + 1}</td><td>${d.n}<small>${d.d}</small></td><td style="white-space:nowrap">${cn(Core.TARGETS[i])} 分</td></tr>`).join('')}</table>
  <h2>道具图鉴（袋里能抽到的）</h2><table>${order.map(id => row(id, `${BALLS[id].n} <span style="font-size:12px;color:var(--mut)">[${BALLS[id].tag}]</span>`, BALLS[id].d, baseLine(id).replace(' · ', '<br>'))).join('')}</table>
  <h2>锅炉配件（永久生效，最多装 3 个）</h2><table>${Object.keys(MODS).map(id => row(id, MODS[id].n, MODS[id].d, '¥' + MODS[id].p)).join('')}</table>
  <h2>关于游戏</h2><p>《别把炉子烧炸了》（biezha.fun）版权归作者所有，抄袭必究。<br>反馈建议或合作联系作者：<a href="mailto:junyangwang@stu.pku.edu.cn" style="color:var(--blue);font-weight:700">junyangwang@stu.pku.edu.cn</a></p>
  <button class="alt" data-act="teach">重新玩一遍新手引导</button><button class="go" data-act="close">懂了，回去烧炉</button>`, 'help');
}
function menuPage() {
  back = screen; screen = 'menu'; lockUntil = performance.now() + 200;
  show(`<h2 style="margin-top:0;text-align:center">别把炉子烧炸了</h2>
  <button class="go" data-act="close">继续烧炉</button>
  <button class="alt" data-act="title">换锅炉 / 选难度</button>
  <button class="alt" data-act="daily">今日挑战</button>
  <button class="alt" data-act="meta">图鉴与成就</button>
  <button class="alt" data-act="help">怎么玩</button>
  <div class="two"><button class="alt" data-act="mute">${snd.muted ? '🔇 声音：关' : '🔊 声音：开'}</button><button class="alt" data-act="restart">重新开始</button></div>
  <div class="copy-foot">© 2026 别把炉子烧炸了 · 版权归作者所有，抄袭必究<br>联系作者：<a href="mailto:junyangwang@stu.pku.edu.cn">junyangwang@stu.pku.edu.cn</a></div>`, 'center');
}
function closeHelp() { const b = back; back = null; screen = b; if (b === 'title') title(); else if (b === 'play') { $('ov').className = ''; render() } else title() }
function drawQR(ctx, text, ox, oy, size) {
  // ISO/IEC 18004 QR Version 2-L (25x25, <=32 ASCII bytes)
  const N = 25, bytes = [...text].map(c => c.charCodeAt(0));
  const bits = [0, 1, 0, 0];
  for (let i = 7; i >= 0; i--) bits.push((bytes.length >> i) & 1);
  for (const b of bytes) for (let i = 7; i >= 0; i--) bits.push((b >> i) & 1);
  for (let i = 0; i < 4 && bits.length < 272; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) { let v = 0; for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j]; data.push(v); }
  const pads = [0xEC, 0x11];
  for (let i = 0; data.length < 34; i++) data.push(pads[i % 2]);
  // Reed-Solomon GF(256) (poly 0x11D), 10 EC bytes
  const gfMul = (a, b) => { let r = 0; for (let i = 0; i < 8; i++) { if (b & 1) r ^= a; a = (a << 1) ^ (a & 0x80 ? 0x11D : 0); b >>= 1; } return r; };
  let gen = [1];
  for (let i = 0, a = 1; i < 10; i++) {
    const ng = new Array(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) { ng[j] ^= gen[j]; ng[j + 1] ^= gfMul(gen[j], a); }
    gen = ng; a = gfMul(a, 2);
  }
  const rem = data.concat(new Array(10).fill(0));
  for (let i = 0; i < 34; i++) { const f = rem[i]; if (!f) continue; for (let j = 0; j < 11; j++) rem[i + j] ^= gfMul(gen[j], f); }
  const code = data.concat(rem.slice(34));
  const g = Array.from({ length: N }, () => new Int8Array(N)); // 0=empty, 1=dark, -1=light
  const set = (r, c, v) => { if (r >= 0 && r < N && c >= 0 && c < N) g[r][c] = v ? 1 : -1; };
  const finder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const m = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      set(r0 + r, c0 + c, m === 3 || m <= 1);
    }
  };
  finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
  for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(18 + r, 18 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  for (let i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  set(17, 8, 1);
  const fmt = 0x77C4; // EC Level L (01) + Mask 0 (000)
  const fmts1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
  const fmts2 = [[24,8],[23,8],[22,8],[21,8],[20,8],[19,8],[18,8],[8,17],[8,18],[8,19],[8,20],[8,21],[8,22],[8,23],[8,24]];
  for (let i = 0; i < 15; i++) { const v = (fmt >> (14 - i)) & 1; set(fmts1[i][0], fmts1[i][1], v); set(fmts2[i][0], fmts2[i][1], v); }
  let bi = 0;
  for (let col = N - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    const up = (((N - 1 - col) >> 1) & 1) === 0;
    for (let k = 0; k < N; k++) {
      const r = up ? N - 1 - k : k;
      for (const c of [col, col - 1]) {
        if (g[r][c] !== 0) continue;
        const bit = bi < code.length * 8 ? (code[bi >> 3] >> (7 - (bi & 7))) & 1 : 0;
        bi++;
        g[r][c] = (bit ^ ((r + c) % 2 === 0 ? 1 : 0)) ? 1 : -1;
      }
    }
  }
  const qz = 2, cell = size / (N + qz * 2);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(ox, oy, size, size, 10); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = INK;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (g[r][c] === 1) ctx.fillRect(ox + (c + qz) * cell, oy + (r + qz) * cell, Math.ceil(cell), Math.ceil(cell));
}
let shareDataUrl = '', shareText = '';
function shareCard() {
  const c = document.createElement('canvas'); c.width = 720; c.height = 1080; const x = c.getContext('2d'), F = (s, t, X, Y, col = INK, al = 'left', fam = '') => { x.font = `800 ${s}px ${fam}${HY}`; x.fillStyle = col; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillText(t, X, Y) }, win = screen === 'win';
  x.fillStyle = '#efe6cf'; x.fillRect(0, 0, 720, 1080); x.fillStyle = '#2f6b55'; x.fillRect(0, 750, 720, 330); x.fillStyle = INK; x.fillRect(0, 746, 720, 6);
  // 顶部标题条
  box(x, 36, 28, 648, 82, 14, '#d8392b', 4.5); x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.roundRect(46, 38, 628, 62, 9); x.stroke();
  F(36, '别把炉子烧炸了 · 赌性鉴定书', 360, 82, '#fff', 'center');
  const stv = STOVES[S.stove] || STOVES.iron, stk = STAKES[S.stake || 0] || STAKES[0];
  F(24, `${stv.n} · ${stk.b}${stk.n}${S.daily ? ` · 今日挑战 ${S.day}` : ''}`, 360, 142, '#6d6353', 'center');

  // 毒舌人格鉴定与参考百分位
  const logs = S.log || [], booms = logs.filter(l => l.boom), lastRec = logs[logs.length - 1];
  const basePcts = [0, 14, 29, 44, 58, 70, 79, 86, 91, 94, 96];
  const beatPct = win ? Math.min(99, 95 + Math.min(4, Math.floor(S.perfects / 2))) : Math.min(98, (basePcts[Math.min(10, S.stage)] || 14) + Math.min(4, Math.floor(S.best / 600)));
  let stamp = '稳健老六', quote = `绝不贪心、步步为营，稳稳苟到了第 ${S.stage} 天！`, accent = '#2a5d8c';
  if (win) { stamp = '镇上唯一真神'; quote = '10 天暴雪硬扛通关，全镇暖气靠你续命！'; accent = '#c97a00'; }
  else if (lastRec?.boom && lastRec.over === 1) { stamp = '天选非酋'; quote = `差 1 度就 ×5 封神！${lastRec.h} 度当场炸飞心态崩了！`; accent = '#d8392b'; }
  else if (S.perfects >= 2) { stamp = '刀尖舞者'; quote = '贴着红线狂吃 ×5，你是真的不怕把炉子烧炸！'; accent = '#d8392b'; }
  else if (booms.length >= 2) { stamp = '纯血赌狗'; quote = `明明够分就能跑，偏要再贪一颗，${S.topHeat || 11} 度当场炸飞！`; accent = '#d8392b'; }
  else if (S.stage <= 2) { stamp = '速通炸炉王'; quote = `刚上岗第 ${S.stage} 天就把锅炉干废，全镇人都在抖！`; accent = '#d8392b'; }

  // 核心鉴定大卡
  box(x, 36, 162, 648, 224, 16, '#fbf7ea', 4);
  F(22, '经鉴定，本局你是：', 66, 202, '#6d6353');
  F(68, stamp, 64, 276, accent);
  // 右上角倾斜印章
  x.save(); x.translate(588, 232); x.rotate(-0.18);
  box(x, -76, -34, 152, 68, 10, '#fde6df', 4);
  x.strokeStyle = '#d8392b'; x.lineWidth = 2.5; x.strokeRect(-70, -28, 140, 56);
  F(28, win ? '10天通关' : `止步第${S.stage}天`, 0, 10, '#d8392b', 'center');
  x.restore();
  // 毒舌评语
  F(24, quote, 64, 322, INK);
  // 击败全国百分比金条
  box(x, 60, 338, 600, 36, 9, '#ffe9a6', 2);
  F(21, `${win ? '🏆 10 天暴雪全通关' : `🔥 撑到第 ${S.stage} 天`} · 超过全国 ${beatPct}% 的司炉工`, 360, 363, INK, 'center');

  // 3 项核心战绩
  box(x, 36, 404, 648, 102, 14, '#fbf7ea', 3.5);
  F(38, cn(S.best), 148, 456, INK, 'center'); F(19, '单关最高分', 148, 488, '#6d6353', 'center');
  F(38, `${S.perfects} 次`, 360, 456, '#d8392b', 'center'); F(19, '正好到顶(×5)', 360, 488, '#6d6353', 'center');
  F(38, `${S.topHeat || 0} 度`, 572, 456, '#2a5d8c', 'center'); F(19, '最高炉温', 572, 488, '#6d6353', 'center');

  // 紧凑每日心跳轨迹（只画打过的天数，不留空盒子）
  F(23, '每日心跳轨迹', 40, 542, INK);
  const byDay = {}; for (const l of logs) byDay[l.d] = l;
  const maxDay = Math.min(10, Math.max(S.stage, ...logs.map(l => l.d)));
  const emojiLog = [];
  const rows = maxDay > 5 ? 2 : 1;
  for (let d = 1; d <= maxDay; d++) {
    const row = Math.floor((d - 1) / 5), col = (d - 1) % 5;
    const inRow = row === 0 ? Math.min(5, maxDay) : maxDay - 5;
    const bw = 122, bh = rows === 1 ? 116 : 82, gap = 9;
    const totalW = inRow * bw + (inRow - 1) * gap;
    const bx = (720 - totalW) / 2 + col * (bw + gap);
    const by = (rows === 1 ? 574 : 558) + row * (bh + 10);
    const rec = byDay[d];
    const bg = !rec ? '#e4dcc8' : rec.boom ? '#f7c5bc' : rec.perf ? '#ffe9a6' : '#cbe6d4';
    box(x, bx, by, bw, bh, 11, bg, 2.5);
    F(17, `第${d}天`, bx + bw / 2, by + 23, '#6d6353', 'center');
    if (rec) {
      emojiLog.push(`D${d}${rec.boom ? '💥' : rec.perf ? '⭐' : '🟢'}`);
      F(rows === 1 ? 26 : 22, rec.boom ? `💥${rec.h}度` : `${rec.h}度${rec.perf ? '★' : ''}`, bx + bw / 2, by + (rows === 1 ? 64 : 50), rec.boom ? '#b82014' : INK, 'center');
      F(rows === 1 ? 21 : 18, rec.boom ? '炸炉' : `${cn(rec.sc)}分`, bx + bw / 2, by + (rows === 1 ? 98 : 73), rec.boom ? '#b82014' : '#2f6b55', 'center');
    } else {
      F(19, '未过', bx + bw / 2, by + (rows === 1 ? 68 : 54), '#9a907d', 'center');
    }
  }

  // 底部挑衅扫码区（左：挑衅钩子 + 最终袋子；右：大二维码）
  F(30, '10 度翻 5 倍，11 度全归零', 40, 804, '#ffe9a6');
  F(25, win ? '你能破我的 10 天通关纪录吗？' : `你能活过第 ${S.stage} 天吗？扫码来赌一把`, 40, 842, '#fff');
  F(19, `最终袋子 (${S.master.length}个)${S.mods.length ? ` · ${S.mods.length}配件` : ''}`, 40, 886, 'rgba(251,247,234,.85)');
  S.mods.forEach((m, i) => { box(x, 314 + i * 44, 862, 36, 36, 7, '#fbf7ea', 2); drawItem(x, 332 + i * 44, 880, 14, m); });
  const bag = S.master.slice().sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)), r = bag.length > 16 ? 18 : 21, per = Math.floor(430 / (r * 2.2));
  bag.slice(0, per * 2).forEach((b, i) => drawItem(x, 42 + r + (i % per) * r * 2.2, 922 + Math.floor(i / per) * r * 2.2, r, b.id));
  F(22, 'https://biezha.fun', 40, 1042, '#ffe9a6');

  drawQR(x, 'https://biezha.fun/', 496, 782, 188);
  F(21, '长按识别 · 来赌一把', 590, 1002, '#ffe9a6', 'center');
  F(16, '版权归作者所有 · 抄袭必究', 590, 1042, 'rgba(255,255,255,.55)', 'center');

  shareDataUrl = c.toDataURL('image/png');
  shareText = `🔥《别把炉子烧炸了》赌性鉴定：【${stamp}】\n${emojiLog.join(' ')}\n${win ? '10天通关' : `撑到第${S.stage}天`}，超过全国 ${beatPct}% 的司炉工！\n10度翻5倍，11度全归零，你敢赌吗？👇\nhttps://biezha.fun/`;
  screen = 'share';
  show(`<img alt="成绩图" src="${shareDataUrl}" style="max-height:64vh"><p style="text-align:center;font-size:13.5px;color:var(--mut)">点下方按钮保存，或直接长按图片保存分享</p><button class="go" data-act="saveShare">💾 保存成绩图</button><div class="two"><button class="go" data-act="again" style="min-height:48px;font-size:17px">再来一局</button><button class="alt" data-act="back">返回</button></div>`);
}

/* ---------- 操作 ---------- */
function act(a, el) {
  const i = +el?.dataset.i;
  if (a === 'slot') return doDraw(true);
  if (a === 'peek') {
    if (screen !== 'play' || S.phase !== 'PLAYING' || busy) return;
    const N = Core.peek(S); if (!N) { snd.no(); return }
    S = N; snd.buy(); buzz(12); render();
    pop(J.x + J.w / 2, J.y + 18, `👁️ 下一颗：${BALLS[S.peeked].n}`, '#ffd76a', 24);
    track('skill_use', { skill: 'peek', day: S.stage, heat: S.heat, ball_id: S.peeked });
    return;
  }
  if (a === 'skipBall') {
    if (screen !== 'play' || S.phase !== 'PLAYING' || busy) return;
    const res = Core.skip(S); if (!res) { snd.no(); return }
    S = res.s; const bid = res.dropped.id; snd.burn(); buzz(16); render();
    burst(J.x + J.w / 2, J.y - 16, 26, 380, ['#fbf7ea', '#f0b429', BALLS[bid].c]);
    pop(J.x + J.w / 2, J.y + 18, `💨 踢飞了「${BALLS[bid].n}」`, '#cfeaf2', 24);
    track('skill_use', { skill: 'skip', day: S.stage, heat: S.heat, ball_id: bid });
    checkDeadEnd();
    return;
  }
  if (a === 'bagOpen') { $('bag-pop').classList.add('on'); spotHide(); return }
  if (a === 'bagClose') { $('bag-pop').classList.remove('on'); if (lesson && S.stage === 1 && tutStep === 3) tutStep = 4; guide(); return }
  if (a === 'bagBg') { if (el === $('bag-pop')) { $('bag-pop').classList.remove('on'); if (lesson && S.stage === 1 && tutStep === 3) tutStep = 4; guide() } return }
  if (a === 'menu') { if (screen === 'play' && busy) return; return menuPage() }
  if (a === 'mute') { snd.toggle(); return menuPage() }
  if (a === 'restart') { snd.slam(2); return start(false, false, true) }
  if (a === 'skip') { track('lesson_skip', { step: screen === 'shop' ? 8 + shopStep : tutStep }); endLesson(); return guide() }
  if (a === 'tutNext') { shopStep = Math.min(1, shopStep + 1); snd.buy(); return shop(true) }
  if (a === 'shopTip') { store.set('shopTip', true); return shop(true) }
  if (performance.now() < lockUntil) return;
  if (a === 'play') { snd.slam(3); start(false, false, true) }
  else if (a === 'teach') { snd.slam(3); start(false, true, true) }
  else if (a === 'daily') { snd.slam(3); start(true) }
  else if (a === 'day') { snd.slam(1); dayPage() }
  else if (a === 'storyGo') { snd.slam(2); begin() }
  else if (a === 'work') { snd.slam(2); lockUntil = performance.now() + 900; $('cal').classList.add('tear'); setTimeout(begin, calm ? 0 : 260) }
  else if (a === 'help') { if (screen === 'play' && busy) return; track('help_open', { from: screen, day: S?.stage || 0 }); helpPage() }
  else if (a === 'meta') { snd.slam(1); const m = getMeta(); track('meta_open', { best_day: m.bestDay, wins: m.wins, ach_count: m.ach.length }); metaPage() }
  else if (a === 'stove') {
    const id = el.dataset.id, m = getMeta(), ok = isStoveUnlocked(id, m);
    track('stove_select', { stove: id, unlocked: ok });
    if (!ok) { snd.no(); return tip(`${STOVES[id].n}：${STOVES[id].unlock}`) }
    selectedStove = id; store.set('stove', id); snd.buy(); title();
  }
  else if (a === 'stake') {
    const m = getMeta();
    if (i > (m.maxStake || 0)) { snd.no(); return tip(`通关「${STAKES[i - 1].n}」难度后解锁！`) }
    selectedStake = i; store.set('stake', i); snd.buy(); title();
  }
  else if (a === 'close') closeHelp();
  else if (a === 'again') { snd.slam(3); track('again_click', { from: screen, prev_day: S.stage, daily: S.daily }); start(S.daily) } else if (a === 'title') title(); else if (a === 'share') { track('share_card', { win: screen === 'win', day: S.stage, best_score: S.best, daily: S.daily }); shareCard() }
  else if (a === 'saveShare') {
    if (!shareDataUrl) return;
    const fname = `别把炉子烧炸了-第${S.stage}天.png`;
    fetch(shareDataUrl).then(r => r.blob()).then(blob => {
      const file = new File([blob], fname, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: '别把炉子烧炸了', text: shareText }).catch(() => {});
      }
      const link = document.createElement('a'); link.href = shareDataUrl; link.download = fname; document.body.append(link); link.click(); link.remove();
      tip('✅ 成绩图已开始下载！手机端也可长按图片保存', 2600);
    }).catch(() => tip('请直接长按上方图片保存', 2400));
  }
  else if (a === 'copyShare') {
    if (navigator.clipboard && shareText) navigator.clipboard.writeText(shareText).then(() => tip('✅ 战绩已复制，快去发群里！', 2200)).catch(() => tip('复制失败，请保存上方图片分享'));
    else tip('请保存上方图片分享');
  }
  else if (a === 'back') endPage(...endPage.args);
  else if (a === 'endless') { S.endless = true; shop() }
  else if (a === 'next') {
    if (lesson) { endLesson(); track('lesson_done', { shop_step: shopStep }); }
    track('shop_action', { action: 'next_day', day: S.stage, credits_left: S.credits, bag_size: S.master.length, mods_count: S.mods.length }); snd.slam(2); S = Core.nextStage(S); dayPage();
  }
  else if (a === 'ball') { const id = S.offers.balls[i]; if (id && buy(Core.buyBall(S, i), 'buy', el)) { discover('ball', id); checkAch(getMeta(), { credits: S.credits }); lastBought = id; if (lesson && S.stage === 1 && shopStep === 0) shopStep = 1; track('shop_action', { action: 'buy_ball', item_id: id, day: S.stage, credits_left: S.credits, bag_size: S.master.length }); shop(true); tip(`✅ 「${BALLS[id].n}」已放进下方袋子！以后每关都能抽到`, 2400); lastBought = '' } }
  else if (a === 'mod') { const m = S.offers.mod; if (!m) return; if (S.mods.length >= 3 && S.credits >= MODS[m].p) { pickMod = !pickMod; shop(true); if (pickMod) tip('只能装 3 个，点一个换掉') } else if (buy(Core.buyMod(S), 'buy', el)) { discover('mod', m); if (lesson && S.stage === 1 && shopStep === 0) shopStep = 1; track('shop_action', { action: 'buy_mod', item_id: m, day: S.stage, credits_left: S.credits, mods_count: S.mods.length }); shop(true); tip(`🔧 已装上「${MODS[m].n}」！以后每关自动生效`, 2400) } }
  else if (a === 'rep') { const m = S.offers.mod; if (pickMod) { if (buy(Core.buyMod(S, i), 'buy', el)) { discover('mod', m); track('shop_action', { action: 'buy_mod', item_id: m, day: S.stage, credits_left: S.credits, mods_count: S.mods.length }); pickMod = false; shop(true) } } else tip(el.dataset.tip, 3000) }
  else if (a === 'burn') { if (S.master.length <= Core.MIN_BAG) return buy(null, '', null, '袋子里至少留 5 个'); if (S.credits < Core.purgeCost(S)) return buy(null); burning = !burning; if (lesson && S.stage === 1 && shopStep === 2 && burning) shopStep = 3; shop(true) }
  else if (a === 'inv') { if (!burning) return tip(el.dataset.tip, 3000); const pid = el.dataset.id; if (buy(Core.purge(S, pid), 'burn', el)) { if (lesson && S.stage === 1) { endLesson(); track('lesson_done', { shop_step: 2 }) } track('shop_action', { action: 'purge', item_id: pid, day: S.stage, credits_left: S.credits, bag_size: S.master.length }); burning = false; shop(true); tip(`🔥 已永久扔掉「${BALLS[pid].n}」！袋子更干净，更不容易炸了`, 2600) } }
  else if (a === 'roll') { if (buy(Core.reroll(S), 'tick', el)) { snd.coin(3); track('shop_action', { action: 'reroll', day: S.stage, credits_left: S.credits }); shop(true); tip('🔄 货架已刷新！', 1600) } }
}
document.addEventListener('pointerdown', e => {
  snd.init(); if (e.button) return; const b = e.target.closest('button');
  if (b?.id === 'mute') { snd.toggle(); b.textContent = snd.muted ? '×' : '♪'; return }
  if (canSkip && skipFn) return skipFn();
  if (!b) return; if (b.id === 'draw') doDraw(); else if (b.id === 'cash') doCash(); else if (!b.dataset.act && b.dataset.tip) tip(b.dataset.tip, 3000);
});
// 页面按钮用 click，避免切页时同一次按下误点到新按钮
document.addEventListener('click', e => {
  if (screen === 'day' && e.target.closest('#ov')) return act('work');
  if (e.target === $('bag-pop')) { $('bag-pop').classList.remove('on'); if (lesson && S.stage === 1 && tutStep === 3) tutStep = 4; return guide() }
  const b = e.target.closest('[data-act]');
  if (b && b.dataset.act !== 'bagBg') act(b.dataset.act, b);
});
$('spot').addEventListener('click', e => {
  if (e.target.closest('#spot-skip')) return;
  if (!$('spot').classList.contains('tap')) return;
  snd.tick(.5);
  if (screen === 'play') { tutStep++; guide() }
  else if (screen === 'shop') {
    shopStep++;
    if (!shopTutStep()) { endLesson(); track('lesson_done', { shop_step: shopStep }) }
    guide();
  }
});
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(), sp = k === ' ' || k === 'enter';
  if (sp) e.preventDefault(); if (e.repeat) return; snd.init();
  if (canSkip && skipFn && sp) return skipFn();
  const click = a => { const el = $('ov').querySelector(a); if (el) act(el.dataset.act, el) };
  if (screen === 'play') { if (k === ' ') doDraw(); else if (k === 'enter' || k === 'c') doCash(); else if (k === 'm') doDraw(true) }
  else if (sp) { if (screen === 'day') act('work'); else click('.go') }
  else if (screen === 'shop') { if ('123'.includes(k)) click(`[data-act=ball][data-i="${k - 1}"]`); else if (k === '4') click('[data-act=mod]'); else if (k === '5') click('[data-act=burn]'); else if (k === 'r') click('[data-act=roll]') }
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    track('page_leave', { stay_sec: Math.max(1, Math.round((Date.now() - openAt) / 1000)), screen, day: S?.stage ?? 0 });
  } else openAt = Date.now();
});
const _m0 = getMeta(); track('app_open', { is_new_user: _m0.runs === 0, best_day: _m0.bestDay, wins: _m0.wins });
start(false, !store.get('taught9', false), true); requestAnimationFrame(frame); document.fonts?.load('20px HY', '炉').then(() => { if (lastSpot) spotShow(...lastSpot) }).catch(() => {});
