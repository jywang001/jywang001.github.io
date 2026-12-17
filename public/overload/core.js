/* 炉心临界 规则：纯函数，无 DOM。所有随机由 (seed, 关卡, 尝试次数) 决定，可复现 */
const Core = (() => {
  // h 温度变化, y 基础分, p 价格, tag 简短标签, d 人话说明
  const BALLS = {
    s1: { n: '小煤球', h: 1, y: 10, c: '#8fb7d9', tag: '基础', d: '升温少，适合精准卡温度' },
    s2: { n: '中煤球', h: 2, y: 20, c: '#86bd8c', tag: '基础', d: '中规中矩，稳步升温' },
    s3: { n: '大煤球', h: 3, y: 35, c: '#f0b429', tag: '基础', d: '升温快，分也高' },
    s4: { n: '旺煤球', h: 4, y: 55, c: '#e2553f', tag: '高危', d: '一下升 4 度，高温时极易炸炉' },
    ice: { n: '冰块', h: -2, y: 30, c: '#cfeaf2', p: 45, tag: '降温', d: '炉温 −2 度！救命降温，腾出空间继续抽' },
    zero: { n: '慢煤球', h: 0, y: 25, c: '#cbbf9f', p: 40, tag: '稳分', d: '完全不升温，白赚 25 基础分' },
    temper: { n: '湿毛巾', h: -1, y: 20, c: '#f3c9b5', p: 55, tag: '降温·高分', d: '降 1 度；若当前已在「高热区(×2起)」，额外 +60 分' },
    heavy: { n: '汽油桶', h: 5, y: 110, c: '#d8392b', p: 50, tag: '高分·高危', d: '基础分超高，但狂升 5 度，一不小心就炸' },
    core: { n: '鼓风机', h: 2, y: 20, c: '#b7c4c9', p: 65, tag: '叠倍率', d: '丢完后处于「高热区(×2起)」，本局额外倍率 +0.5' },
    twin: { n: '镜子', h: 0, y: 0, c: '#c9b6dd', p: 70, tag: '复制', d: '照抄上一个丢进炉的东西（温度、分数、特效全抄；首抽变小煤球）' },
    cata: { n: '火柴', h: 1, y: 10, c: '#f6d77a', p: 55, tag: '翻倍', d: '让下一个抽到的东西，基础分直接翻倍' },
    reso: { n: '后劲煤', h: 0, y: 10, c: '#a9a08f', p: 60, tag: '后期', d: '不升温；本局第 5 次及以后抽到，直接给 90 分' },
    quantum: { n: '骰子', h: 1, y: 15, c: '#fbf7ea', p: 45, tag: '赌运', d: '一半概率 +1 度，一半 −1 度；若正好凑到顶，额外 +100 分' },
    insure: { n: '灭火器', h: 1, y: 10, c: '#e2553f', p: 75, tag: '保命', d: '抽到丢进炉后激活：帮你挡掉一次炸炉（触发后永久销毁）' },
    steam: { n: '蒸汽阀', h: 0, y: 15, c: '#d9e6eb', p: 65, tag: '高热·倍率', d: '不升温；若当前已在「高热区(×2起)」，本局额外倍率 +0.4' },
    gold: { n: '金矿石', h: 1, y: 15, c: '#f7c948', p: 50, tag: '赚钱', d: '抽到立刻赚 15 块现金（就算炸炉，钱也归你）' },
    snow: { n: '雪球', h: -1, y: 15, c: '#e3f4fa', p: 45, tag: '降温·连击', d: '降 1 度；袋里每有 1 个降温道具，额外 +15 基础分' },
    nitro: { n: '助燃剂', h: 3, y: 40, c: '#f0812b', p: 60, tag: '暴击·倍率', d: '升温快分也高；若正好凑到顶(×5)，本局额外倍率 +1.0' },
  };
  const COOL_IDS = new Set(['ice', 'temper', 'snow']);
  const MODS = {
    valve: { n: '加厚炉壁', p: 70, d: '炸炉线 +1 度（平时 11 度才到顶，高热区跟着上移）' },
    salvage: { n: '废铁回收', p: 60, d: '万一炸炉，白丢的分里有 30% 会折现成钱' },
    cold: { n: '小风门', p: 65, d: '每天前 2 次抽到的升温煤球，各少升 1 度' },
    perfect: { n: '急救包', p: 80, d: '正好烧到顶过关时，恢复 1 条命（最多补满）' },
    magnet: { n: '火钳', p: 75, d: '每天开局先夹出最凉的 1 个放手边，想什么时候丢都行' },
    chain: { n: '连环扣', p: 85, d: '每次丢出镜子、火柴或湿毛巾，本局额外倍率 +0.2' },
    thermo: { n: '稳压表', p: 75, d: '每天限 1 次：只超红线 1 度时，强行压回正好到顶(×5)！' },
    piggy: { n: '存钱罐', p: 65, d: '每次过关进店，手里每剩 50 块多领 10 块利息（上限 40 块）' },
    combo: { n: '余热炉', p: 70, d: '昨天「正好烧到顶」过关时，今天开局额外倍率直接 +0.5' },
    icebox: { n: '保温箱', p: 75, d: '每次丢出降温道具（冰块/湿毛巾/雪球），本局额外倍率 +0.25' },
  };
  const STOVES = {
    iron: { n: '老式铁炉', d: '经典均衡：10 度到顶，3 条命。', unlock: '默认解锁', fuses: 3, cap: 0, startMods: [], startBalls: [], startCredits: 0 },
    copper: { n: '稳压铜炉', d: '开局自带「小风门」，每天前 2 抽少升 1 度。', unlock: '到达第 5 天解锁', fuses: 3, cap: 0, startMods: ['cold'], startBalls: [], startCredits: 0 },
    steel: { n: '高压钢炉', d: '11 度到顶，送「骰子」和 30 块，但只有 2 条命！', unlock: '累计 3 次到顶或通关解锁', fuses: 2, cap: 1, startMods: [], startBalls: ['quantum'], startCredits: 30 },
  };
  // 每天的情况：start 开局温度，cap 炸炉线变化，add 只有今天混进袋子的东西
  const DAYS = [
    { n: '头一天', d: '风平浪静，先烧一炉试试手！' },
    { n: '平常日子', d: '规则不变，今天要的热度更高。' },
    { n: '炉子没凉透', d: '一开局炉温就有 2 度，留神别烧过头。', start: 2 },
    { n: '平常日子', d: '今天没意外，抓紧攒钱去杂货铺强化袋子。' },
    { n: '混进旺煤', d: '今天袋里临时多塞了 2 个旺煤球（+4度），打完就撤。', add: ['s4', 's4'] },
    { n: '炉壁裂缝', d: '今天炸炉线 −1 度！高热区和红线整体下移 1 度。', cap: -1 },
    { n: '余温滚烫', d: '一开局就有 3 度！很容易进高热区，也更容易炸。', start: 3 },
    { n: '误装汽油', d: '今天袋里临时多了 2 个汽油桶（+5度），极其危险！', add: ['heavy', 'heavy'] },
    { n: '炉壁又裂了', d: '今天炸炉线 −1 度！每一步都得精打细算。', cap: -1 },
    { n: '极寒暴雪', d: '最后一天！全镇指望你这炉火，撑过去就赢了！' },
  ];
  const SHOP_BALLS = Object.keys(BALLS).filter(k => BALLS[k].p);
  const TARGETS = [60, 110, 190, 300, 430, 600, 840, 1180, 1680, 2500], LAST = TARGETS.length;
  const START = ['s1', 's1', 's1', 's2', 's2', 's2', 's3', 's3', 's4', 's4'];
  const setTargets = a => a.forEach((x, i) => TARGETS[i] = x); // 调数值用
  const clone = o => JSON.parse(JSON.stringify(o));

  function rng(a) { // mulberry32
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function hash(...xs) { let h = 2166136261; for (const x of xs) for (const ch of String(x) + '|') { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  const targetOf = st => st <= LAST ? TARGETS[st - 1] : Math.round(TARGETS[LAST - 1] * Math.pow(1.55, st - LAST) / 10) * 10;
  const dayOf = st => st <= LAST ? DAYS[st - 1] : DAYS[1 + (st - 2) % (LAST - 1)];
  const zone = (heat, max) => heat > max ? 0 : heat === max ? 5 : heat === max - 1 ? 3 : heat === max - 2 ? 2 : 1;
  const scoreOf = s => Math.floor(s.base * zone(s.heat, s.maxHeat) * s.gm + 1e-6);

  // 过关资金：分数每翻一倍多拿一份，前期暴击不会一次买空商店，后期底薪更高
  const PAY = { base: 30, per: 24, stage: 32 };
  const gainOf = (score, target, stage) => Math.floor(PAY.base + PAY.stage * (stage - 1) + PAY.per * (1 + 0.4 * (stage - 1)) * Math.log2(Math.max(1, score / target)));
  const LESSON = ['s3', 's2', 's2', 's1', 's2', 's4', 's1', 's3', 's1', 's4']; // 教学局第一手固定顺序：一路抽到 10 度

  function newGame(seed, daily, lesson, stoveId = 'iron') {
    const stv = STOVES[stoveId] || STOVES.iron;
    let uid = 0;
    const bagIds = START.concat(stv.startBalls || []);
    const s = {
      seed, daily: !!daily, lesson: !!lesson, endless: false, stove: stoveId,
      stage: 1, attempt: 0, fuses: stv.fuses, maxFuses: stv.fuses, credits: stv.startCredits || 0, uid: 0,
      master: bagIds.map(id => ({ u: ++uid, id })), mods: (stv.startMods || []).slice(),
      purges: 0, rerolls: 0, best: 0, bestMult: 0, topHeat: 0, perfects: 0, perfectStreak: 0, prevPerfect: false,
    };
    s.uid = uid;
    return startRound(s);
  }
  function startRound(s0) {
    const s = clone(s0);
    s.phase = 'PLAYING'; s.attempt++;
    s.target = targetOf(s.stage);
    const day = dayOf(s.stage), stv = STOVES[s.stove] || STOVES.iron;
    s.maxHeat = 10 + (stv.cap || 0) + (s.mods.includes('valve') ? 1 : 0) + (day.cap || 0);
    s.heat = day.start || 0; s.base = 0;
    s.gm = (s.mods.includes('combo') && s.prevPerfect) ? 1.5 : 1;
    s.thermoUsed = false;
    s.nextMult = 1; s.lastEff = null; s.drawn = []; s.shields = []; s.slot = null;
    s.pile = shuffle(s.master.concat((day.add || []).map((id, i) => ({ u: -1 - i, id, temp: true }))), rng(hash(s.seed, s.stage, s.attempt)));
    if (s.lesson && s.stage === 1 && s.attempt === 1) { const m = s.master.slice(); s.pile = LESSON.map(id => m.splice(m.findIndex(b => b.id === id), 1)[0]); }
    if (s.mods.includes('magnet')) {
      let bi = 0; s.pile.forEach((b, i) => { if (coldness(b.id) < coldness(s.pile[bi].id)) bi = i; });
      s.slot = s.pile.splice(bi, 1)[0];
    }
    return s;
  }
  const coldness = id => id === 'twin' ? 1 : BALLS[id].h;

  // 投入一颗球会发生什么（不改状态）；coin 只对骰子有意义
  function resolve(s, id, coin) {
    const twin = id === 'twin', eff = twin ? (s.lastEff || 's1') : id, b = BALLS[eff], red = s.maxHeat - 2;
    let dh = eff === 'quantum' ? coin : b.h;
    const mods = [];
    if (s.mods.includes('cold') && s.drawn.length < 2 && dh > 0) { dh--; mods.push('cold'); }
    let heat = Math.max(0, s.heat + dh), thermo = false;
    if (heat === s.maxHeat + 1 && s.mods.includes('thermo') && !s.thermoUsed) { heat = s.maxHeat; thermo = true; mods.push('thermo'); }
    let y = b.y, g = 0, cash = 0;
    if (eff === 'temper' && s.heat >= red) y += 60;
    if (eff === 'reso' && s.drawn.length >= 4) y += 80;
    if (eff === 'snow') {
      const coolCnt = (s.master || []).filter(x => COOL_IDS.has(x.id)).length;
      y += coolCnt * 15;
    }
    if (eff === 'quantum' && heat === s.maxHeat) y += 100;
    if (eff === 'core' && heat >= red) g += 0.5;
    if (eff === 'steam' && s.heat >= red) g += 0.4;
    if (eff === 'nitro' && heat === s.maxHeat) g += 1.0;
    if (eff === 'gold') cash = 15;
    if (s.mods.includes('chain') && (twin || eff === 'cata' || eff === 'temper')) { g += 0.2; mods.push('chain'); }
    if (s.mods.includes('icebox') && COOL_IDS.has(eff)) { g += 0.25; mods.push('icebox'); }
    return { eff, twin, dh, heat, y: y * s.nextMult, g: Math.round(g * 100) / 100, cash, thermo, mods, next: eff === 'cata' ? 2 : 1, bust: heat > s.maxHeat, perfect: heat === s.maxHeat };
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
    const bustCountBefore = s0.pile.filter(b => branches(s0, b.id).some(r => r.bust)).length;
    const r = resolve(s, ball.id, coinFor(s)), ev = { ball, ...r, before: scoreOf(s), onlyBust: !fromSlot && r.bust && bustCountBefore === 1 && s0.pile.length >= 3 };
    s.drawn.push(ball);
    if (r.cash) s.credits += r.cash;
    if (r.thermo) s.thermoUsed = true;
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
      if (ev.salvage) ev.mods.push('salvage');
      s.credits += ev.salvage;
      return { s, ev };
    }
    s.base += r.y; s.gm = Math.round((s.gm + r.g) * 100) / 100; s.nextMult = r.next; s.lastEff = r.eff;
    if (r.eff === 'insure') s.shields.push(r.twin ? null : ball.u);
    if (r.perfect) { s.phase = 'PERFECT'; s.perfects++; }
    return { s, ev };
  }

  // 落袋结算：够目标就过关，不够丢 1 条命
  function settle(s0) {
    const s = clone(s0), perfect = s.phase === 'PERFECT', score = scoreOf(s), z = zone(s.heat, s.maxHeat);
    const ev = { score, base: s.base, zone: z, gm: s.gm, target: s.target, perfect, pass: score >= s.target, gain: 0, interest: 0, streakBonus: 0 };
    s.best = Math.max(s.best, score); s.bestMult = Math.max(s.bestMult, Math.round(z * s.gm * 10) / 10);
    if (perfect && ev.pass && s.mods.includes('perfect') && s.fuses < (s.maxFuses || 3)) { s.fuses++; ev.fuse = true; }
    if (ev.pass) {
      ev.gain = gainOf(score, s.target, s.stage);
      if (perfect) {
        s.perfectStreak = (s.perfectStreak || 0) + 1;
        s.prevPerfect = true;
        if (s.perfectStreak >= 2) { ev.streakBonus = 25; ev.gain += ev.streakBonus; }
      } else {
        s.perfectStreak = 0;
        s.prevPerfect = false;
      }
      if (s.mods.includes('piggy')) {
        ev.interest = Math.min(40, Math.floor(s.credits / 50) * 10);
        ev.gain += ev.interest;
      }
      s.credits += ev.gain; s.rerolls = 0; s.phase = 'SHOP';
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

  return { DAYS, LAST, TARGETS, STOVES, dayOf, PAY, gainOf, setTargets, BALLS, MODS, MIN_BAG, hash, zone, scoreOf, targetOf, newGame, startRound, branches, odds, draw, settle, purgeCost, rerollCost, buyBall, buyMod, purge, reroll, nextStage };
})();
if (typeof module !== 'undefined') module.exports = Core;
