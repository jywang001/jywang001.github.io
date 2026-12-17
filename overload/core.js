/* 炉心临界 规则核心：纯函数，无 DOM。所有随机由 (seed, 关卡, 尝试次数) 决定，可复现 */
const Core = (() => {
  // h 温度变化, y 基础分, p 价格
  const BALLS = {
    s1: { n: '稳定球', h: 1, y: 10, g: '+1', c: '#3f9dff', d: '升 1 度，踩点用' },
    s2: { n: '蓄能球', h: 2, y: 20, g: '+2', c: '#1fd1b2', d: '升 2 度' },
    s3: { n: '高能球', h: 3, y: 35, g: '+3', c: '#ffc933', d: '升 3 度' },
    s4: { n: '过热球', h: 4, y: 55, g: '+4', c: '#ff4d4d', d: '升 4 度，小心' },
    ice: { n: '液氮球', h: -2, y: 30, g: '-2', c: '#b9ecff', p: 45, d: '降 2 度，再冲一次' },
    zero: { n: '零度球', h: 0, y: 25, g: '0', c: '#dfe7ee', p: 40, d: '不升温，白拿分' },
    temper: { n: '回火球', h: -1, y: 20, g: '-1', c: '#ff9a5c', p: 55, d: '红区投入额外 +60' },
    heavy: { n: '重水球', h: 5, y: 110, g: '+5', c: '#b03bff', p: 50, d: '升 5 度，+110 分' },
    core: { n: '过载晶核', h: 2, y: 20, g: '晶', c: '#ff3fa4', p: 65, d: '升 2 度，红区倍率 +0.5' },
    twin: { n: '双生球', h: 0, y: 0, g: '双', c: '#8f8bff', p: 70, d: '复制上一颗的效果' },
    cata: { n: '催化球', h: 1, y: 10, g: '催', c: '#9be22d', p: 55, d: '升 1 度，下颗收益 ×2' },
    reso: { n: '共鸣球', h: 0, y: 10, g: '鸣', c: '#38e0ff', p: 60, d: '已投 4 颗后 +80 分' },
    quantum: { n: '量子球', h: 1, y: 15, g: '±1', c: '#f5f0ff', p: 45, d: '凑满临界再 +100' },
    insure: { n: '保险球', h: 1, y: 10, g: '盾', c: '#ffe9a8', p: 75, d: '碎掉自己，挡一次爆炉' },
  };
  const MODS = {
    valve: { n: '扩压阀', g: '压', p: 70, d: '爆炉红线 +1' },
    salvage: { n: '余温回收', g: '收', p: 60, d: '爆炉时 30% 收益变资金' },
    cold: { n: '冷启动', g: '冷', p: 65, d: '前 2 颗升温少 1 度' },
    perfect: { n: '完美主义', g: '完', p: 80, d: '完美过关回 1 根保险丝' },
    magnet: { n: '磁性筛网', g: '磁', p: 75, d: '留出最冷的球，随时可投' },
    chain: { n: '连锁反应', g: '链', p: 85, d: '双生催化回火 倍率 +0.2' },
  };
  const SHOP_BALLS = Object.keys(BALLS).filter(k => BALLS[k].p);
  const TARGETS = [60, 120, 200, 300, 430, 620, 880]; // PRD 原值 60,140,280,520,950,1650,2800 模拟通关率约 1%，已调缓
  const START = ['s1', 's1', 's1', 's2', 's2', 's2', 's3', 's3', 's4', 's4'];
  const setTargets = a => a.forEach((x, i) => TARGETS[i] = x); // 调数值用
  const clone = o => JSON.parse(JSON.stringify(o));

  function rng(a) { // mulberry32
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function hash(...xs) { let h = 2166136261; for (const x of xs) for (const ch of String(x) + '|') { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  const targetOf = st => st <= 7 ? TARGETS[st - 1] : Math.round(TARGETS[6] * Math.pow(1.85, st - 7) / 10) * 10;
  const zone = (heat, max) => heat > max ? 0 : heat === max ? 5 : heat === max - 1 ? 3 : heat === max - 2 ? 2 : 1;
  const scoreOf = s => Math.floor(s.base * zone(s.heat, s.maxHeat) * s.gm + 1e-6);

  // 过关资金：分数每翻一倍多拿一份，前期暴击不会一次买空商店，后期底薪更高
  const PAY = { base: 25, per: 22, stage: 40 };
  const gainOf = (score, target, stage) => Math.floor(PAY.base + PAY.stage * (stage - 1) + PAY.per * (1 + 0.4 * (stage - 1)) * Math.log2(Math.max(1, score / target)));
  const LESSON = ['s3', 's2', 's2', 's1', 's2', 's4', 's1', 's3', 's1', 's4']; // 教学局第一手固定顺序：一路抽到 10 度

  function newGame(seed, daily, lesson) {
    let uid = 0;
    const s = { seed, daily: !!daily, lesson: !!lesson, endless: false, stage: 1, attempt: 0, fuses: 3, credits: 0, uid: 0, master: START.map(id => ({ u: ++uid, id })), mods: [], purges: 0, rerolls: 0, best: 0, bestMult: 0, topHeat: 0, perfects: 0 };
    s.uid = uid;
    return startRound(s);
  }
  function startRound(s0) {
    const s = clone(s0);
    s.phase = 'PLAYING'; s.attempt++;
    s.target = targetOf(s.stage);
    s.maxHeat = 10 + (s.mods.includes('valve') ? 1 : 0);
    s.heat = 0; s.base = 0; s.gm = 1; s.nextMult = 1; s.lastEff = null; s.drawn = []; s.shields = []; s.slot = null;
    s.pile = shuffle(s.master, rng(hash(s.seed, s.stage, s.attempt)));
    if (s.lesson && s.stage === 1 && s.attempt === 1) { const m = s.master.slice(); s.pile = LESSON.map(id => m.splice(m.findIndex(b => b.id === id), 1)[0]); }
    if (s.mods.includes('magnet')) {
      let bi = 0; s.pile.forEach((b, i) => { if (coldness(b.id) < coldness(s.pile[bi].id)) bi = i; });
      s.slot = s.pile.splice(bi, 1)[0];
    }
    return s;
  }
  const coldness = id => id === 'twin' ? 1 : BALLS[id].h;

  // 投入一颗球会发生什么（不改状态）；coin 只对量子球有意义
  function resolve(s, id, coin) {
    const twin = id === 'twin', eff = twin ? (s.lastEff || 's1') : id, b = BALLS[eff], red = s.maxHeat - 2;
    let dh = eff === 'quantum' ? coin : b.h;
    if (s.mods.includes('cold') && s.drawn.length < 2 && dh > 0) dh--;
    const heat = Math.max(0, s.heat + dh);
    let y = b.y, g = 0;
    if (eff === 'temper' && s.heat >= red) y += 60;
    if (eff === 'reso' && s.drawn.length >= 4) y += 80;
    if (eff === 'quantum' && heat === s.maxHeat) y += 100;
    if (eff === 'core' && heat >= red) g += 0.5;
    if (s.mods.includes('chain') && (twin || eff === 'cata' || eff === 'temper')) g += 0.2;
    return { eff, twin, dh, heat, y: y * s.nextMult, g, next: eff === 'cata' ? 2 : 1, bust: heat > s.maxHeat, perfect: heat === s.maxHeat };
  }
  const branches = (s, id) => (id === 'quantum' || (id === 'twin' && s.lastEff === 'quantum')) ? [resolve(s, id, 1), resolve(s, id, -1)] : [resolve(s, id, 1)];

  function odds(s) {
    const o = { bust: 0, perfect: 0, red: 0, ev: 0, n: s.pile.length };
    if (!o.n) return o;
    const shield = s.shields.length > 0;
    for (const b of s.pile) {
      const br = branches(s, b.id), w = 1 / br.length / o.n;
      for (const r of br) {
        if (r.bust) { if (shield) o.ev += w * scoreOf(s); else o.bust += w; continue; }
        if (r.perfect) o.perfect += w; else if (r.heat >= s.maxHeat - 2) o.red += w;
        o.ev += w * Math.floor((s.base + r.y) * zone(r.heat, s.maxHeat) * (s.gm + r.g));
      }
    }
    o.bust *= 100; o.perfect *= 100; o.red *= 100;
    return o;
  }
  const coinFor = s => rng(hash(s.seed, s.stage, s.attempt, 'q', s.drawn.length))() < 0.5 ? 1 : -1;

  function draw(s0, fromSlot) {
    const s = clone(s0), ball = fromSlot ? s.slot : s.pile.shift();
    if (fromSlot) s.slot = null;
    const r = resolve(s, ball.id, coinFor(s)), ev = { ball, ...r, before: scoreOf(s) };
    s.drawn.push(ball);
    if (r.bust && s.shields.length) {
      const u = s.shields.pop();
      if (u) s.master = s.master.filter(b => b.u !== u);
      ev.saved = true; ev.bust = false;
      return { s, ev };
    }
    s.heat = r.heat; s.topHeat = Math.max(s.topHeat, r.heat);
    if (r.bust) {
      s.phase = 'MELTDOWN'; s.fuses--; ev.over = r.heat - s.maxHeat;
      ev.salvage = s.mods.includes('salvage') ? Math.floor(ev.before * 0.3) : 0;
      s.credits += ev.salvage;
      return { s, ev };
    }
    s.base += r.y; s.gm = Math.round((s.gm + r.g) * 10) / 10; s.nextMult = r.next; s.lastEff = r.eff;
    if (r.eff === 'insure') s.shields.push(r.twin ? null : ball.u);
    if (r.perfect) { s.phase = 'PERFECT'; s.perfects++; }
    return { s, ev };
  }

  // 落袋结算。完美临界但分数不够：每关第一次不烧保险丝
  function settle(s0) {
    const s = clone(s0), perfect = s.phase === 'PERFECT', score = scoreOf(s), z = zone(s.heat, s.maxHeat);
    const ev = { score, base: s.base, zone: z, gm: s.gm, target: s.target, perfect, pass: score >= s.target, gain: 0 };
    s.best = Math.max(s.best, score); s.bestMult = Math.max(s.bestMult, Math.round(z * s.gm * 10) / 10);
    if (perfect && ev.pass && s.mods.includes('perfect') && s.fuses < 3) { s.fuses++; ev.fuse = true; }
    if (ev.pass) {
      ev.gain = gainOf(score, s.target, s.stage); s.credits += ev.gain; s.rerolls = 0; s.phase = 'SHOP';
      s.offers = rollOffers(s);
      if (s.stage === 7 && !s.endless) ev.victory = true;
    } else { if (perfect && !s.mercy) { s.mercy = true; ev.mercy = true; } else s.fuses--; s.phase = 'RETRY'; }
    return { s, ev };
  }
  function rollOffers(s) {
    const r = rng(hash(s.seed, 'shop', s.stage, s.rerolls));
    return { balls: shuffle(SHOP_BALLS, r).slice(0, 3), mod: shuffle(Object.keys(MODS), r).find(m => !s.mods.includes(m)) || null };
  }
  const purgeCost = s => 35 + 15 * s.purges, rerollCost = s => 20 + 10 * s.rerolls, MIN_BAG = 5;

  function buyBall(s0, i) { const id = s0.offers.balls[i]; if (!id || s0.credits < BALLS[id].p) return null; const s = clone(s0); s.credits -= BALLS[id].p; s.master.push({ u: ++s.uid, id }); s.offers.balls[i] = null; return s; }
  function buyMod(s0, replace) { const m = s0.offers.mod; if (!m || s0.credits < MODS[m].p) return null; if (s0.mods.length >= 3 && replace == null) return null; const s = clone(s0); s.credits -= MODS[m].p; if (s.mods.length >= 3) s.mods[replace] = m; else s.mods.push(m); s.offers.mod = null; return s; }
  function purge(s0, id) { if (s0.credits < purgeCost(s0) || s0.master.length <= MIN_BAG) return null; const i = s0.master.findIndex(b => b.id === id); if (i < 0) return null; const s = clone(s0); s.credits -= purgeCost(s); s.purges++; s.master.splice(i, 1); return s; }
  function reroll(s0) { if (s0.credits < rerollCost(s0)) return null; const s = clone(s0); s.credits -= rerollCost(s); s.rerolls++; s.offers = rollOffers(s); return s; }
  function nextStage(s0) { const s = clone(s0); s.stage++; s.attempt = 0; s.mercy = false; if (s.stage > 7) s.endless = true; return startRound(s); }

  return { PAY, gainOf, setTargets, BALLS, MODS, MIN_BAG, hash, zone, scoreOf, targetOf, newGame, startRound, branches, odds, draw, settle, purgeCost, rerollCost, buyBall, buyMod, purge, reroll, nextStage };
})();
if (typeof module !== 'undefined') module.exports = Core;
