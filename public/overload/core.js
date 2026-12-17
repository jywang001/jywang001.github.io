/* 炉心临界 规则：纯函数，无 DOM。所有随机由 (seed, 关卡, 尝试次数) 决定，可复现 */
const Core = (() => {
  // h 温度变化, y 基础分, p 价格
  const BALLS = {
    s1: { n: '小煤球', h: 1, y: 10, c: '#8fb7d9', d: '' },
    s2: { n: '中煤球', h: 2, y: 20, c: '#86bd8c', d: '' },
    s3: { n: '大煤球', h: 3, y: 35, c: '#f0b429', d: '' },
    s4: { n: '旺煤球', h: 4, y: 55, c: '#e2553f', d: '' },
    ice: { n: '冰块', h: -2, y: 30, c: '#cfeaf2', p: 45, d: '降温，还能接着丢' },
    zero: { n: '慢煤球', h: 0, y: 25, c: '#cbbf9f', p: 40, d: '不升温，白得分' },
    temper: { n: '湿毛巾', h: -1, y: 20, c: '#f3c9b5', p: 55, d: '分数已经 ×2 以上时丢，多给 60 分' },
    heavy: { n: '汽油桶', h: 5, y: 110, c: '#d8392b', p: 50, d: '分很多，也很烫' },
    core: { n: '鼓风机', h: 2, y: 20, c: '#b7c4c9', p: 65, d: '丢完分数 ×2 以上，倍数再加 0.5' },
    twin: { n: '镜子', h: 0, y: 0, c: '#c9b6dd', p: 70, d: '上一个升几度得几分，它也一样' },
    cata: { n: '火柴', h: 1, y: 10, c: '#f6d77a', p: 55, d: '下一个东西得分翻倍' },
    reso: { n: '后劲煤', h: 0, y: 10, c: '#a9a08f', p: 60, d: '第 5 个以后再丢，给 90 分' },
    quantum: { n: '骰子', h: 1, y: 15, c: '#fbf7ea', p: 45, d: '一半升温一半降温，正好到顶多给 100 分' },
    insure: { n: '灭火器', h: 1, y: 10, c: '#e2553f', p: 75, d: '丢进去以后，帮你挡一次炸炉，用完就没' },
  };
  const MODS = {
    valve: { n: '加厚炉壁', p: 70, d: '能多扛 1 度才炸' },
    salvage: { n: '废铁回收', p: 60, d: '炸炉时，丢掉的分有三成变成钱' },
    cold: { n: '小风门', p: 65, d: '每天头 2 个东西，各少升 1 度' },
    perfect: { n: '急救包', p: 80, d: '正好烧到顶过关，补 1 条命' },
    magnet: { n: '火钳', p: 75, d: '开工先夹出最凉的一个，你想丢再丢' },
    chain: { n: '连环扣', p: 85, d: '丢镜子、火柴、湿毛巾时，倍数加 0.2' },
  };
  // 每天的情况：start 开局温度，cap 炸炉线变化，add 只有今天混进袋子的东西
  const DAYS = [
    { n: '头一天', d: '没什么特别的，先练练手。' },
    { n: '平常日子', d: '跟昨天一样，就是要的分多了。' },
    { n: '炉子没凉透', d: '一开工就有 2 度。', start: 2 },
    { n: '平常日子', d: '今天没有意外，好好攒钱。' },
    { n: '来了批旺煤', d: '袋子里多混进 2 个旺煤球，只有今天有。', add: ['s4', 's4'] },
    { n: '炉壁裂了条缝', d: '今天少扛 1 度，更容易炸。', cap: -1 },
    { n: '炉子没凉透', d: '一开工就有 3 度。', start: 3 },
    { n: '有人放错了东西', d: '袋子里多了 2 个汽油桶，只有今天有。', add: ['heavy', 'heavy'] },
    { n: '炉壁又裂了', d: '今天少扛 1 度，更容易炸。', cap: -1 },
    { n: '最冷的一天', d: '全镇都等着你这炉火，要的分最多。' },
  ];
  const SHOP_BALLS = Object.keys(BALLS).filter(k => BALLS[k].p);
  const TARGETS = [60, 120, 220, 350, 480, 640, 900, 1300, 1900, 3000], LAST = TARGETS.length;
  const START = ['s1', 's1', 's1', 's2', 's2', 's2', 's3', 's3', 's4', 's4'];
  const setTargets = a => a.forEach((x, i) => TARGETS[i] = x); // 调数值用
  const clone = o => JSON.parse(JSON.stringify(o));

  function rng(a) { // mulberry32
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function hash(...xs) { let h = 2166136261; for (const x of xs) for (const ch of String(x) + '|') { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  const targetOf = st => st <= LAST ? TARGETS[st - 1] : Math.round(TARGETS[LAST - 1] * Math.pow(1.6, st - LAST) / 10) * 10;
  const dayOf = st => st <= LAST ? DAYS[st - 1] : DAYS[1 + (st - 2) % (LAST - 1)];
  const zone = (heat, max) => heat > max ? 0 : heat === max ? 5 : heat === max - 1 ? 3 : heat === max - 2 ? 2 : 1;
  const scoreOf = s => Math.floor(s.base * zone(s.heat, s.maxHeat) * s.gm + 1e-6);

  // 过关资金：分数每翻一倍多拿一份，前期暴击不会一次买空商店，后期底薪更高
  const PAY = { base: 25, per: 22, stage: 30 };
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
    const day = dayOf(s.stage);
    s.maxHeat = 10 + (s.mods.includes('valve') ? 1 : 0) + (day.cap || 0);
    s.heat = day.start || 0; s.base = 0; s.gm = 1; s.nextMult = 1; s.lastEff = null; s.drawn = []; s.shields = []; s.slot = null;
    s.pile = shuffle(s.master.concat((day.add || []).map((id, i) => ({ u: -1 - i, id, temp: true }))), rng(hash(s.seed, s.stage, s.attempt)));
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

  // 落袋结算：够目标就过关，不够丢 1 条命
  function settle(s0) {
    const s = clone(s0), perfect = s.phase === 'PERFECT', score = scoreOf(s), z = zone(s.heat, s.maxHeat);
    const ev = { score, base: s.base, zone: z, gm: s.gm, target: s.target, perfect, pass: score >= s.target, gain: 0 };
    s.best = Math.max(s.best, score); s.bestMult = Math.max(s.bestMult, Math.round(z * s.gm * 10) / 10);
    if (perfect && ev.pass && s.mods.includes('perfect') && s.fuses < 3) { s.fuses++; ev.fuse = true; }
    if (ev.pass) {
      ev.gain = gainOf(score, s.target, s.stage); s.credits += ev.gain; s.rerolls = 0; s.phase = 'SHOP';
      s.offers = rollOffers(s);
      if (s.stage === LAST && !s.endless) ev.victory = true;
    } else { s.fuses--; s.phase = 'RETRY'; }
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
  function nextStage(s0) { const s = clone(s0); s.stage++; s.attempt = 0; if (s.stage > LAST) s.endless = true; return startRound(s); }

  return { DAYS, LAST, TARGETS, dayOf, PAY, gainOf, setTargets, BALLS, MODS, MIN_BAG, hash, zone, scoreOf, targetOf, newGame, startRound, branches, odds, draw, settle, purgeCost, rerollCost, buyBall, buyMod, purge, reroll, nextStage };
})();
if (typeof module !== 'undefined') module.exports = Core;
