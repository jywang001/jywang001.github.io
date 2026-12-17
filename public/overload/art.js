/* 全部图标：手写 SVG，页面和画布共用 */
const Art = (() => {
  const K = '#1d1a16', st = `stroke="${K}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
  const num = (t, f = K, s = 17, y = 30) => `<text x="24" y="${y}" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="${s}" fill="${f}" text-anchor="middle">${t}</text>`;
  const lump = (c, k) => `<g transform="translate(24 24) scale(${k}) translate(-24 -24)"><path d="M14 7 31 4 43 15 45 31 34 43 17 45 5 34 4 18Z" fill="${c}" ${st}/><path d="M14 7 20 15 31 4M20 15 8 20" fill="none" stroke="${K}" stroke-opacity=".35" stroke-width="2"/></g>`;
  const A = {
    s1: lump('#8fb7d9', .72) + num('1'), s2: lump('#86bd8c', .83) + num('2', K, 19, 31), s3: lump('#f0b429', .93) + num('3', K, 21, 32), s4: lump('#e2553f', 1.02) + num('4', '#fff', 23, 33),
    ice: `<path d="M8 15 25 6 41 14 40 34 24 43 8 34Z" fill="#cfeaf2" ${st}/><path d="M8 15 24 23 41 14M24 23V43" fill="none" ${st}/><path d="M13 23v8M30 27l6-3" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    zero: lump('#cbbf9f', .92) + `<path d="M15 30q4-5 9 0t9 0" fill="none" ${st}/><path d="M18 21h3M27 21h3" ${st}/>`,
    temper: `<path d="M9 9H35V36H9Z" fill="#f3c9b5" ${st}/><path d="M35 9q7 2 5 10V40H15q-6 0-6-4" fill="#e7a98d" ${st}/><path d="M9 15H35M9 20H35" stroke="#d8392b" stroke-width="3"/><path d="M20 27q-4 5 0 6 4-1 0-6Z" fill="#5b9fd0" ${st} stroke-width="1.6"/>`,
    heavy: `<path d="M10 9V39Q24 46 38 39V9" fill="#d8392b" ${st}/><ellipse cx="24" cy="9" rx="14" ry="4.5" fill="#ee7a67" ${st}/><path d="M10 19q14 6 28 0M10 31q14 6 28 0" fill="none" ${st}/><path d="M24 20q6 6 0 10-7-3 0-10Z" fill="#f7c948" ${st} stroke-width="1.8"/>`,
    core: `<circle cx="23" cy="24" r="18" fill="#b7c4c9" ${st}/><path d="M23 24Q18 10 27 10 30 17 23 24 37 19 37 28 30 31 23 24 28 38 19 38 16 31 23 24 9 29 9 20 16 17 23 24Z" fill="#fbf7ea" ${st} stroke-width="2"/><circle cx="23" cy="24" r="3" fill="${K}"/><path d="M41 13h5v8h-5" fill="#b7c4c9" ${st}/>`,
    twin: `<path d="M21 30h6v15h-6Z" fill="#8a5a2b" ${st}/><ellipse cx="24" cy="18" rx="15" ry="15" fill="#c9b6dd" ${st}/><ellipse cx="24" cy="18" rx="10" ry="10" fill="#e9f3f5" ${st} stroke-width="1.8"/><path d="M19 20l6-7M23 22l5-6" stroke="#9fb8c0" stroke-width="2.4" stroke-linecap="round"/>`,
    cata: `<path d="M10 43 28 20" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M10 43 28 20" stroke="#e6c48a" stroke-width="3.4" stroke-linecap="round"/><path d="M30 3q12 9 7 18-7 7-13 0-3-8 4-10 0-4 2-8Z" fill="#f0812b" ${st}/><path d="M31 13q4 4 1 8-5 1-4-3 1-3 3-5Z" fill="#f7e08a"/>`,
    reso: lump('#8d8375', .98) + `<path d="M24 12q10 9 5 19-6 5-11-1-2-6 3-9 1-4 3-9Z" fill="#f0812b" ${st} stroke-width="2"/><path d="M24 23q4 4 1 8-5 0-3-5Z" fill="#f7e08a"/>`,
    quantum: `<rect x="8" y="8" width="32" height="32" rx="7" fill="#fbf7ea" ${st}/><g fill="${K}"><circle cx="16" cy="16" r="3"/><circle cx="32" cy="16" r="3"/><circle cx="16" cy="32" r="3"/><circle cx="32" cy="32" r="3"/></g><circle cx="24" cy="24" r="4" fill="#d8392b"/>`,
    insure: `<path d="M15 17q9-6 18 0V42H15Z" fill="#d8392b" ${st}/><path d="M20 14V8h8v6" fill="#b7c4c9" ${st}/><path d="M28 9q12-2 12 9v5" fill="none" ${st}/><path d="M15 25H33V33H15Z" fill="#fbf7ea" ${st} stroke-width="1.8"/>`,
    valve: `<path d="M5 9H43V39H5Z" fill="#c8674a" ${st}/><path d="M5 19H43M5 29H43M18 9V19M31 9V19M12 19V29M25 19V29M37 19V29M18 29V39M31 29V39" ${st} stroke-width="2"/>`,
    salvage: `<path d="M14 17q-12 25 10 26 22-1 10-26Z" fill="#c9a36a" ${st}/><path d="M13 17 17 6q7 5 14 0l4 11Z" fill="#b48a50" ${st}/>` + num('¥', K, 18, 38),
    cold: `<rect x="7" y="7" width="34" height="34" rx="4" fill="#b7c4c9" ${st}/><path d="M13 16H35M13 24H35M13 32H35" ${st} stroke-width="4"/>`,
    perfect: `<rect x="5" y="14" width="38" height="27" rx="4" fill="#fbf7ea" ${st}/><path d="M17 14V8H31v6" fill="none" ${st}/><path d="M21 19h6v5h5v6h-5v5h-6v-5h-5v-6h5Z" fill="#d8392b"/>`,
    magnet: `<path d="M12 5 27 30M36 5 21 30" ${st} stroke-width="5"/><path d="M27 30q7 5 0 13M21 30q-7 5 0 13" fill="none" ${st} stroke-width="5"/><circle cx="24" cy="25" r="3" fill="#f0b429" ${st} stroke-width="2"/>`,
    chain: `<rect x="4" y="15" width="24" height="17" rx="8.5" fill="none" ${st} stroke-width="7"/><rect x="4" y="15" width="24" height="17" rx="8.5" fill="none" stroke="#b7c4c9" stroke-width="2.6"/><rect x="20" y="15" width="24" height="17" rx="8.5" fill="none" ${st} stroke-width="7"/><rect x="20" y="15" width="24" height="17" rx="8.5" fill="none" stroke="#f0b429" stroke-width="2.6"/>`,
  };
  // 同一标签里写了两次 stroke-width 时留后一个（SVG 图片不允许重复属性）
  const fix = s => s.replace(/<[^>]+>/g, m => { const w = m.match(/ stroke-width="[^"]+"/g); if (!w || w.length < 2) return m; let i = 0; return m.replace(/ stroke-width="[^"]+"/g, x => ++i === w.length ? x : '') });
  for (const k in A) A[k] = fix(A[k]);
  const svg = (id, s = 32) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 48 48" aria-hidden="true">${A[id]}</svg>`;
  const img = {}; for (const id in A) { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 48 48">${A[id]}</svg>`); img[id] = i }
  const heart = on => `<svg class="ic ht ${on ? '' : 'off'}" width="22" height="20" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20 3 11Q0 5 5 2.500 9 1 12 6 15 1 19 2.500 24 5 21 11Z" fill="${on ? '#d8392b' : 'none'}" stroke="${K}" stroke-width="2.200" stroke-linejoin="round"/></svg>`;
  // 开场三格
  const man = (x, y, arm) => `<g transform="translate(${x} ${y})" ${st}><path d="M-11 46V20Q0 12 11 20V46Z" fill="#2f5f8f"/><circle cx="0" cy="6" r="10" fill="#f0c9a0"/><path d="M-12 2Q0-14 12 2Z" fill="#f0b429"/><path d="M-15 2H15" /><path d="${arm}" fill="none" stroke-width="5"/><path d="M-4 7h0M4 7h0" stroke-width="3.400"/></g>`;
  const boiler = (x, y, f) => `<g transform="translate(${x} ${y})" ${st}><path d="M44-34V4H58V-34Z" fill="#4a443d"/><rect width="72" height="72" rx="9" fill="#4a443d"/><rect x="12" y="16" width="40" height="44" rx="5" fill="#2a1512"/>${f}<path d="M60 18V58" stroke="#fbf7ea" stroke-width="4"/></g>`;
  const fire = h => `<path d="M14 58V${58 - h}q5-10 9 0 5-13 10 0 5-9 8-1 5-8 9 1V58Z" fill="#f0812b" stroke="none"/><path d="M20 58V${62 - h * .6}q6-8 12 0 5-7 12 0V58Z" fill="#f7c948" stroke="none"/>`;
  const snow = '<g fill="#fff"><circle cx="18" cy="20" r="3"/><circle cx="52" cy="34" r="2.500"/><circle cx="90" cy="14" r="3"/><circle cx="128" cy="30" r="2.500"/><circle cx="30" cy="58" r="2.500"/><circle cx="150" cy="12" r="3"/><circle cx="74" cy="52" r="2"/><circle cx="160" cy="54" r="2.500"/></g>';
  const pan = (bg, s) => `<svg viewBox="0 0 180 112" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="180" height="112" fill="${bg}"/>${s}</svg>`;
  const story = [
    pan('#5d86a8', snow + `<path d="M0 92Q50 78 100 90T180 86V112H0Z" fill="#fff"/><g ${st}><path d="M22 92V66L42 50 62 66V92Z" fill="#c8674a"/><path d="M34 92V76H48V92" fill="#f7c948"/><path d="M68 92V72L84 58 100 72V92Z" fill="#e9dcb8"/><path d="M78 76H90V86H78Z" fill="#f7c948"/><path d="M122 92V60H166V92Z" fill="#8d8375"/><path d="M146 60V24H158V60" fill="#4a443d"/><path d="M130 70H144V82H130Z" fill="#f0812b"/></g><g fill="#e8e4da" stroke="${K}" stroke-width="2"><circle cx="156" cy="16" r="7"/><circle cx="166" cy="8" r="6"/></g>`),
    pan('#efe6cf', `<rect y="76" width="180" height="36" fill="#2f6b55"/>` + boiler(98, 32, fire(20)) + man(42, 46, 'M8 26 28 12') + `<g transform="translate(70 34) scale(.5)">${A.s3}</g><path d="M92 32q8-6 14-2" fill="none" ${st} stroke-dasharray="3 5"/>`),
    pan('#f0b429', `<path d="M112 4 122 30 148 12 142 40 176 42 150 60 174 84 140 80 136 108 114 88 92 110 90 80 56 84 78 60 52 38 86 40 82 12 104 30Z" fill="#d8392b" ${st}/><path d="M113 28 120 46 136 40 130 56 146 66 126 70 122 88 110 74 94 84 96 66 80 56 98 52 96 36 108 46Z" fill="#f7e08a" ${st}/>` + man(26, 56, 'M9 22 18 0M-9 22-18 2')),
  ];
  return { svg, img, heart, story: story.map(fix) };
})();
