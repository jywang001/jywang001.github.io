/* 炉心临界 规则：纯函数，无 DOM。所有随机由 (seed, 关卡, 尝试次数) 决定，可复现 */
const Core = (() => {
  // h 温度变化, y 基础分, p 商店价格(¥), tag 简短标签, d 人话说明
  const BALLS = {
    s1: { n: '小煤球', h: 1, y: 10, c: '#8fb7d9', tag: '基础', d: '升温最少，用来精准控温' },
    s2: { n: '中煤球', h: 2, y: 20, c: '#86bd8c', tag: '基础', d: '不温不火，稳稳攒分' },
    s3: { n: '大煤球', h: 3, y: 35, c: '#f0b429', tag: '基础', d: '加分多，但一下升 3 度' },
    s4: { n: '旺煤球', h: 4, y: 55, c: '#e2553f', tag: '高危', d: '极易炸炉！建议去商店花钱删掉' },
    ice: { n: '冰块', h: -2, y: 30, c: '#cfeaf2', p: 55, tag: '降温', d: '直接降 2 度！快炸炉时救命用' },
    zero: { n: '慢煤球', h: 0, y: 25, c: '#cbbf9f', p: 50, tag: '白给', d: '不升温、不会炸，白送 25 分' },
    temper: { n: '湿毛巾', h: -1, y: 20, c: '#f3c9b5', p: 65, tag: '降温', d: '降 1 度；若在 8 度以上丢，额外 +60 分' },
    heavy: { n: '汽油桶', h: 5, y: 110, c: '#d8392b', p: 60, tag: '高危', d: '狂加 110 分，但猛升 5 度极易炸' },
    core: { n: '鼓风机', h: 2, y: 20, c: '#b7c4c9', p: 75, tag: '增伤', d: '丢完在高温区(≥8度)，本关总分 +50%' },
    twin: { n: '镜子', h: 0, y: 0, c: '#c9b6dd', p: 80, tag: '复制', d: '复制刚丢进炉的上一个球（含效果）' },
    cata: { n: '火柴', h: 1, y: 10, c: '#f6d77a', p: 65, tag: '翻倍', d: '下一颗抽到的球，给的分数翻倍(×2)' },
    reso: { n: '后劲煤', h: 0, y: 10, c: '#a9a08f', p: 70, tag: '后期', d: '不升温；本关第 5 抽起抽到给 90 分' },
    quantum: { n: '骰子', h: 1, y: 15, c: '#fbf7ea', p: 55, tag: '赌运', d: '随机 +1 或 −1 度；正好满红线 +100 分' },
    insure: { n: '灭火器', h: 1, y: 10, c: '#e2553f', p: 85, tag: '保命', d: '丢进炉套盾，挡 1 次炸炉(挡完消失)' },
    steam: { n: '蒸汽阀', h: 0, y: 15, c: '#d9e6eb', p: 75, tag: '增伤', d: '不升温；在高温区(≥8度)丢，总分 +40%' },
    gold: { n: '金矿石', h: 1, y: 15, c: '#f7c948', p: 60, tag: '发钱', d: '抽到立刻 +¥20 进钱包，炸炉也不丢' },
    snow: { n: '雪球', h: -1, y: 15, c: '#e3f4fa', p: 55, tag: '降温', d: '降 1 度；袋里每有 1 个降温球多 +15 分' },
    nitro: { n: '助燃剂', h: 3, y: 40, c: '#f0812b', p: 70, tag: '暴击', d: '正好凑满红线(×5)时，本关总分再 +100%' },
  };
  const COOL_IDS = new Set(['ice', 'temper', 'snow']);
  const MODS = {
    valve: { n: '加厚炉壁', p: 85, d: '炸炉上限 +1 度（11 度才到顶，更难炸）' },
    salvage: { n: '废铁回收', p: 70, d: '万一炸炉，按炸前分数的 30% 折现发钱' },
    cold: { n: '小风门', p: 80, d: '每关前 2 次丢球各少升 1 度，更好控温' },
    perfect: { n: '急救包', p: 90, d: '正好烧满红线（×5）过关，恢复 1 点生命值' },
    magnet: { n: '火钳', p: 85, d: '开局夹出 1 个最凉的球放炉边，随时点它救急' },
    chain: { n: '连环扣', p: 95, d: '每丢镜子/火柴/湿毛巾，本关总分 +20%（可叠加）' },
    thermo: { n: '稳压表', p: 90, d: '每关 1 次救命：只超红线 1 度时不炸，直接算 ×5！' },
    piggy: { n: '存钱罐', p: 75, d: '过关吃利息：钱包每满 ¥100，额外白送 ¥20' },
    combo: { n: '余热炉', p: 80, d: '上一关满温（×5）过关，下关开局总分直接 +50%' },
    icebox: { n: '保温箱', p: 85, d: '每丢 1 个降温球（冰块/雪球/湿毛巾），总分 +25%' },
  };
  const STOVES = {
    iron: { n: '老式铁炉', d: '经典均衡：10 度到顶，3 点生命值。', unlock: '默认解锁', fuses: 3, cap: 0, startMods: [], startBalls: [], startCredits: 0 },
    copper: { n: '稳压铜炉', d: '开局自带「小风门」，每天前 2 抽少升 1 度。', unlock: '撑到第 5 天解锁', fuses: 3, cap: 0, startMods: ['cold'], startBalls: [], startCredits: 0 },
    steel: { n: '高压钢炉', d: '11 度才炸，送「骰子」和 ¥60，但只有 2 点生命值！', unlock: '累计 3 次到顶解锁', fuses: 2, cap: 1, startMods: [], startBalls: ['quantum'], startCredits: 60 },
    frost: { n: '冰霜冷炉', d: '自带「保温箱」+「冰块」，天生控温降温流！', unlock: '买过 3 种降温道具解锁', fuses: 3, cap: 0, startMods: ['icebox'], startBalls: ['ice'], startCredits: 0 },
    gold_stv: { n: '黄金金炉', d: '自带「存钱罐」+「金矿石」，天生滚钱经济流！', unlock: '单局钱包达 ¥250 解锁', fuses: 3, cap: 0, startMods: ['piggy'], startBalls: ['gold'], startCredits: 40 },
    slim: { n: '极简精炉', d: '开局直接删掉 2 个旺煤球 + 送「火柴」，暴击流！', unlock: '任意难度通关 1 次解锁', fuses: 3, cap: 0, startMods: [], startBalls: ['cata'], dropBalls: ['s4', 's4'], startCredits: 0 },
  };
  const STAKES = [
    { id: 0, n: '微雪', b: '⚪', d: '标准难度，10 天通关', targetMul: 1, cap: 0, fuses: 0 },
    { id: 1, n: '大雪', b: '🔵', d: '进阶：每关目标分 +15%', targetMul: 1.15, cap: 0, fuses: 0 },
    { id: 2, n: '暴雪', b: '🟣', d: '困难：目标 +20%，生命值 −1', targetMul: 1.2, cap: 0, fuses: -1 },
    { id: 3, n: '极寒', b: '🟡', d: '噩梦：目标 +25%，炸炉线 −1 度', targetMul: 1.25, cap: -1, fuses: 0 },
  ];
  // 每天的情况：start 开局温度，cap 炸炉线变化，add 只有今天混进袋子的东西
  const DAYS = [
    { n: '头一天', d: '风平浪静，先烧一炉试试手！' },
    { n: '平常日子', d: '规则不变，今天需要的分数更高了。' },
    { n: '炉子没凉透', d: '一开局炉温就有 2 度，留神别烧过头。', start: 2 },
    { n: '平常日子', d: '今天没意外，抓紧多赚工钱去杂货铺强化袋子。' },
    { n: '混进旺煤', d: '今天袋里临时多塞了 2 个旺煤球（+4度），打完就撤。', add: ['s4', 's4'] },
    { n: '炉壁裂缝', d: '今天炸炉线 −1 度！高倍区和红线整体下移 1 度。', cap: -1 },
    { n: '余温滚烫', d: '一开局就有 3 度！很容易翻倍，也更容易炸。', start: 3 },
    { n: '误装汽油', d: '今天袋里临时多了 2 个汽油桶（+5度），极其危险！', add: ['heavy', 'heavy'] },
    { n: '炉壁又裂了', d: '今天炸炉线 −1 度！每一步都得精打细算。', cap: -1 },
    { n: '极寒暴雪', d: '最后一关！攒够目标分数就赢了！' },
  ];
  const SHOP_BALLS = Object.keys(BALLS).filter(k => BALLS[k].p);
  const TARGETS = [60, 115, 200, 310, 450, 630, 880, 1250, 1800, 2650], LAST = TARGETS.length;
  const START = ['s1', 's1', 's1', 's2', 's2', 's2', 's3', 's3', 's4', 's4'];
  const setTargets = a => a.forEach((x, i) => TARGETS[i] = x); // 调数值用
  const clone = o => JSON.parse(JSON.stringify(o));

  function rng(a) { // mulberry32
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function hash(...xs) { let h = 2166136261; for (const x of xs) for (const ch of String(x) + '|') { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  const targetOf = st => st <= LAST ? TARGETS[st - 1] : Math.round(TARGETS[LAST - 1] * Math.pow(1.25, st - LAST) / 10) * 10;
  const dayOf = st => st <= LAST ? DAYS[st - 1] : DAYS[1 + (st - 2) % (LAST - 1)];
  const zone = (heat, max) => heat > max ? 0 : heat === max ? 5 : heat === max - 1 ? 3 : heat === max - 2 ? 2 : 1;
  const scoreOf = s => Math.floor(s.base * zone(s.heat, s.maxHeat) * s.gm + 1e-6);

  // 过关工钱明细（透明防通胀）：底薪(60+10*(天-1)) + 温度奖金(8度+20 / 9度+40 / 10度+80) + 超额奖(最多+60)
  const PAY = { base: 60, stage: 10, z2: 20, z3: 40, z5: 80 };
  const payDetail = (score, target, stage = 1, z = 1) => {
    const base = PAY.base + PAY.stage * Math.max(0, stage - 1);
    const zBonus = z >= 5 ? PAY.z5 : z >= 3 ? PAY.z3 : z >= 2 ? PAY.z2 : 0;
    const over = target > 0 ? Math.min(60, Math.floor(Math.max(0, score / target - 1)) * 20) : 0;
    return { base, zBonus, over, total: base + zBonus + over };
  };
  const gainOf = (score, target, stage = 1, z = 1) => payDetail(score, target, stage, z).total;
  const LESSON = ['s3', 's2', 's2', 's1', 's2', 's4', 's1', 's3', 's1', 's4']; // 教学局第一手固定顺序：一路抽到 10 度

  function newGame(seed, daily, lesson, stoveId = 'iron', stake = 0) {
    const stv = STOVES[stoveId] || STOVES.iron, stk = STAKES[stake] || STAKES[0];
    let uid = 0;
    const bagIds = START.slice();
    for (const drop of (stv.dropBalls || [])) { const ix = bagIds.indexOf(drop); if (ix >= 0) bagIds.splice(ix, 1); }
    for (const add of (stv.startBalls || [])) bagIds.push(add);
    const maxFuses = Math.max(1, stv.fuses + (stk.fuses || 0));
    const s = {
      seed, daily: !!daily, lesson: !!lesson, endless: false, stove: stoveId, stake: stk.id,
      stage: 1, attempt: 0, fuses: maxFuses, maxFuses, credits: stv.startCredits || 0, uid: 0,
      master: bagIds.map(id => ({ u: ++uid, id })), mods: (stv.startMods || []).slice(),
      purges: 0, rerolls: 0, best: 0, bestMult: 0, topHeat: 0, perfects: 0, perfectStreak: 0, prevPerfect: false, log: [],
    };
    s.uid = uid;
    return startRound(s);
  }
  function startRound(s0) {
    const s = clone(s0);
    s.phase = 'PLAYING'; s.attempt++;
    const stk = STAKES[s.stake || 0] || STAKES[0];
    s.target = s.stage === 0 ? 60 : Math.round(targetOf(s.stage) * (stk.targetMul || 1) / 5) * 5;
    const day = dayOf(s.stage), stv = STOVES[s.stove] || STOVES.iron;
    s.maxHeat = 10 + (stv.cap || 0) + (stk.cap || 0) + (s.mods.includes('valve') ? 1 : 0) + (day.cap || 0);
    s.heat = day.start || 0; s.base = 0;
    s.gm = (s.mods.includes('combo') && s.prevPerfect) ? 1.5 : 1;
    s.thermoUsed = false;
    s.peeks = 1; s.skips = 1; s.peeked = null;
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
    if (eff === 'gold') cash = 20;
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
    if (fromSlot) s.slot = null; else s.peeked = null;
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
      s.log = (s.log || []).concat({ d: s.stage, h: r.heat, max: s.maxHeat, sc: 0, tg: s.target, boom: true, over: ev.over });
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
      s.log = (s.log || []).concat({ d: s.stage, h: s.heat, max: s.maxHeat, sc: score, tg: s.target, perf: perfect, boom: false });
      ev.pay = payDetail(score, s.target, s.stage, z);
      ev.gain = ev.pay.total;
      if (perfect) {
        s.perfectStreak = (s.perfectStreak || 0) + 1;
        s.prevPerfect = true;
        if (s.perfectStreak >= 2) { ev.streakBonus = 50; ev.gain += ev.streakBonus; }
      } else {
        s.perfectStreak = 0;
        s.prevPerfect = false;
      }
      if (s.mods.includes('piggy')) {
        ev.interest = Math.min(80, Math.floor(s.credits / 100) * 20);
        ev.gain += ev.interest;
      }
      s.credits += ev.gain; s.rerolls = 0; s.phase = 'SHOP';
      s.offers = rollOffers(s);
      if (s.stage === LAST && !s.endless) ev.victory = true;
    } else { s.fuses--; s.phase = 'RETRY'; }
    return { s, ev };
  }
  function rollOffers(s) {
    if (s.lesson && s.stage === 1 && s.rerolls === 0) return { balls: ['ice', 'cata', 'gold'], mod: 'valve' };
    const r = rng(hash(s.seed, 'shop', s.stage, s.rerolls));
    return { balls: shuffle(SHOP_BALLS, r).slice(0, 3), mod: shuffle(Object.keys(MODS), r).find(m => !s.mods.includes(m)) || null };
  }
  const purgeCost = s => 40 + 15 * s.purges, rerollCost = s => 25 + 10 * s.rerolls, MIN_BAG = 5;

  function buyBall(s0, i) { const id = s0.offers.balls[i]; if (!id || s0.credits < BALLS[id].p) return null; const s = clone(s0); s.credits -= BALLS[id].p; s.master.push({ u: ++s.uid, id }); s.offers.balls[i] = null; return s; }
  function buyMod(s0, replace) { const m = s0.offers.mod; if (!m || s0.credits < MODS[m].p) return null; if (s0.mods.length >= 3 && replace == null) return null; const s = clone(s0); s.credits -= MODS[m].p; if (s.mods.length >= 3) s.mods[replace] = m; else s.mods.push(m); s.offers.mod = null; return s; }
  function purge(s0, id) { if (s0.credits < purgeCost(s0) || s0.master.length <= MIN_BAG) return null; const i = s0.master.findIndex(b => b.id === id); if (i < 0) return null; const s = clone(s0); s.credits -= purgeCost(s); s.purges++; s.master.splice(i, 1); return s; }
  function reroll(s0) { if (s0.credits < rerollCost(s0)) return null; const s = clone(s0); s.credits -= rerollCost(s); s.rerolls++; s.offers = rollOffers(s); return s; }
  function peek(s0) { if (s0.peeks <= 0 || !s0.pile.length || s0.peeked) return null; const s = clone(s0); s.peeks--; s.peeked = s.pile[0].id; return s; }
  function skip(s0) { if (s0.skips <= 0 || !s0.pile.length) return null; const s = clone(s0); s.skips--; const dropped = s.pile.shift(); s.peeked = null; return { s, dropped }; }
  function nextStage(s0) { const s = clone(s0); s.stage++; s.attempt = 0; if (s.stage > LAST) s.endless = true; return startRound(s); }

  return { DAYS, LAST, TARGETS, STOVES, STAKES, dayOf, PAY, payDetail, gainOf, setTargets, BALLS, MODS, MIN_BAG, hash, zone, scoreOf, targetOf, newGame, startRound, branches, odds, draw, peek, skip, settle, purgeCost, rerollCost, buyBall, buyMod, purge, reroll, nextStage };
})();
if (typeof module !== 'undefined') module.exports = Core;
