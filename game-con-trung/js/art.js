/* Hình vẽ SVG. Mỗi con quay mặt sang phải, khung 120x120, chân chạm y = 108. */
{
const INK = '#33202e';
// Trộn màu hex với đen (k < 0) hoặc trắng (k > 0)
function mix(c, k) {
  const n = parseInt(c.slice(1), 16), t = k < 0 ? 0 : 255; k = Math.abs(k);
  return '#' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) * (1 - k) + t * k).toString(16).padStart(2, '0')).join('');
}
const P = (d, fill = 'none', w = 3.5, stroke = INK) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const E = (x, y, rx, ry, fill, w = 3.5, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
const shine = (x, y, rx, ry, rot = -25) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".4" transform="rotate(${rot} ${x} ${y})"/>`;

function face(x, y, r, a = {}) { // hai mắt to và miệng
  const eye = (ex, er) => E(ex, y, er, er * 1.12, '#fff', 2.5) + E(ex + er * .28, y + er * .1, er * .55, er * .62, INK, 0) + E(ex + er * .5, y - er * .25, er * .2, er * .2, '#fff', 0);
  return `<g class="eyes">${eye(x - r * .55, r * .82)}${eye(x + r * .95, r * .72)}</g>`
    + (a.angry ? P(`M${x - r * 1.5} ${y - r * 1.5} L${x + r * .2} ${y - r * .7} M${x + r * 1.7} ${y - r * 1.4} L${x + r * .6} ${y - r * .7}`, 'none', 3.5) : '')
    + P(a.angry ? `M${x - r * .3} ${y + r * 1.9} q${r * .6} ${-r * .6} ${r * 1.2} 0` : `M${x - r * .4} ${y + r * 1.5} q${r * .65} ${r * .8} ${r * 1.3} 0`, 'none', 2.8)
    + `<ellipse cx="${x - r * 1.25}" cy="${y + r * 1.45}" rx="${r * .42}" ry="${r * .28}" fill="#ff6f7d" opacity=".55"/>`;
}
const antennae = (x, y, s = 1) => P(`M${x} ${y} q${-2 * s} ${-16 * s} ${8 * s} ${-20 * s} M${x + 9 * s} ${y + 1} q${2 * s} ${-14 * s} ${13 * s} ${-15 * s}`, 'none', 3) + E(x + 8 * s, y - 20 * s, 3, 3, INK, 0) + E(x + 22 * s, y - 14 * s, 3, 3, INK, 0);
const legs = (xs, y) => xs.map((x, i) => P(`M${x} ${y} q${i % 2 ? 7 : -7} 6 ${i % 2 ? 3 : -3} ${106 - y}`, 'none', 4.5)).join('');
const crown = (x, y) => P(`M${x} ${y} l-3 -16 l9 7 l7 -12 l6 12 l10 -6 l-4 16 z`, '#ffd23f', 3) + E(x + 13, y - 5, 2.5, 2.5, '#e5383b', 0);

const KIND = {
  beetle(a) {
    const c = a.c, d = mix(c, -.28), top = a.flat ? 58 : 38, head = mix(c, -.45);
    let s = legs([32, 50, 68, 82], 88);
    if (a.ball) s = E(24, 84, 21, 21, '#8b5e3c') + P('M12 78 q10 -6 20 2 M14 92 q12 4 20 -4', 'none', 2.5, '#6b4429') + s;
    const x0 = a.ball ? 34 : 14;
    if (a.glow) s = `<ellipse cx="10" cy="78" rx="32" ry="28" fill="#f4ff8a" opacity=".6"/>` + E(12, 80, 18, 14, '#f0ff5c') + s;
    s += antennae(90, 60, a.flat ? 1.35 : .9);
    if (a.horn) s += P('M92 60 q6 -40 26 -44 q-8 18 -8 40 z', '#4a3428') + P('M104 74 q12 -2 15 -14 q3 18 -10 24 z', '#4a3428');
    if (a.stag) s += P('M88 66 Q84 34 104 18 Q100 32 106 38 Q112 30 120 30 Q110 44 112 50 Q110 62 100 70 Z', '#a8503f') ;
    s += E(90, 78, 18, 18, head);
    s += P(`M${x0} 92 Q${x0 - 4} ${top} 52 ${top} Q90 ${top} 88 92 Q52 100 ${x0} 92 Z`, c);
    s += P(`M${x0 + 2} 90 Q52 99 86 90 Q84 82 82 78 Q56 90 ${x0 + 1} 78 Z`, d, 0, 'none');
    s += P(`M56 ${top + 1} Q48 70 52 96`, 'none', 3);
    if (a.spots) s += [[34, 60, 7], [70, 58, 7], [32, 82, 5.5], [66, 80, 7]].map(([x, y, r]) => E(x, y, r, r, INK, 0)).join('');
    if (a.shield) s += P(`M34 ${top + 6} L74 ${top + 6} L54 74 Z`, mix(c, .35), 3);
    s += shine(36, top + 14, 11, 5);
    return s + face(92, 75, 8, a);
  },
  ant(a) {
    const c = a.c, d = mix(c, -.22);
    let s = legs([42, 54, 64, 74], 84) + E(28, 74, 23, 19, c, 3.5, -12) + P('M20 57 Q14 74 22 92 M34 56 Q30 74 38 91', 'none', 2.5, d);
    s += E(58, 78, 13, 11, d) + shine(22, 64, 9, 4);
    if (!a.crown) s += antennae(82, 48);
    if (a.jaw) s += P('M104 76 q16 -2 12 14 q-8 -8 -16 -4 z', '#6b2b1f', 3) + P('M96 80 q8 14 18 12 q-6 -10 -8 -16 z', '#6b2b1f', 3);
    s += E(88, 64, 22, 20, c) + shine(80, 50, 8, 4);
    if (a.crown) s += crown(76, 48);
    if (a.bow) s += P('M72 48 l-14 -10 l2 18 z M72 48 l13 -11 l0 17 z', '#fff0f5', 3) + E(72, 48, 4, 4, '#ffb3cc', 2.5);
    return s + face(90, 63, 8.5, a);
  },
  fly(a) {
    const c = a.c, ry = a.thin ? 13 : 20, id = 'c' + c.slice(1) + ry;
    let s = legs(a.thin ? [38, 52, 66, 78] : [48, 60, 72], a.thin ? 76 : 86);
    const W = a.wide ? '#d9f2e6' : '#e4f5ff';
    s += `<g class="wing" opacity=".88">${E(a.wide ? 34 : 38, a.wide ? 48 : 38, a.wide ? 34 : 14, a.wide ? 14 : 27, W, 3, a.wide ? 18 : -28)}${E(a.wide ? 40 : 60, a.wide ? 38 : 34, a.wide ? 30 : 13, a.wide ? 12 : 25, W, 3, a.wide ? 28 : 8)}</g>`;
    if (a.stripes) s += P('M16 78 l-14 4 l14 5 z', INK, 3);
    if (a.sting) s += P('M16 76 l-15 6 l15 8 z', '#fff', 3);
    s += `<clipPath id="${id}"><ellipse cx="48" cy="74" rx="35" ry="${ry}"/></clipPath>` + E(48, 74, 35, ry, c);
    if (a.stripes) s += `<g clip-path="url(#${id})">${[24, 42, 60].map(x => `<path d="M${x} 48 q-6 26 0 52" stroke="${INK}" stroke-width="8" fill="none"/>`).join('')}</g>` + E(48, 74, 35, ry, 'none');
    if (a.thin) s += P('M26 64 q-3 10 0 20 M40 61 q-3 13 0 26', 'none', 2.5, mix(c, -.35));
    s += shine(44, 74 - ry * .6, 13, 3.5, -5);
    if (a.nose) s += P('M104 76 L119 96', 'none', 3.5);
    if (!a.crown) s += antennae(80, 50, .9);
    s += E(88, 66, 20, 19, a.stripes ? mix(c, .25) : mix(c, -.12));
    if (a.crown) s += crown(75, 50);
    return s + face(90, 65, 8.5, a);
  },
  worm(a) {
    const c = a.c, X = [18, 36, 54, 72], Y = [90, 80, 78, 86];
    let s = '';
    X.forEach((x, i) => {
      if (a.hair) s += P([-22, 0, 22].map(k => `M${x + k * .4} ${Y[i] - 12} l${k * .45} -17`).join(' '), 'none', 3);
      s += P(`M${x - 4} ${Y[i] + 10} L${x - 4} 107 M${x + 5} ${Y[i] + 10} L${x + 5} 107`, 'none', 4.5) + E(x, Y[i], 16, 16, i % 2 ? c : mix(c, -.18)) + shine(x - 4, Y[i] - 8, 5, 3);
    });
    return s + antennae(86, 56, .8) + E(92, 74, 20, 20, mix(c, .12)) + face(93, 73, 8.5, a);
  },
  aphid(a) {
    const c = a.c;
    return legs([36, 50, 66, 78], 90) + P('M26 60 l-10 -14 M36 52 l-6 -16', 'none', 5) + P('M14 80 Q14 46 54 44 Q104 40 104 74 Q104 98 60 98 Q16 98 14 80 Z', c)
      + P('M16 84 Q50 98 100 84 Q94 97 60 97 Q20 97 16 84 Z', mix(c, -.2), 0, 'none') + P('M36 52 q-6 20 2 42 M54 46 q-6 24 2 50', 'none', 2.5, mix(c, -.3)) + shine(46, 54, 12, 4, -10) + antennae(82, 46, .8) + face(84, 68, 9, a);
  },
  hopper(a) {
    const c = a.c, d = mix(c, -.25);
    return legs([62, 76], 84) + P('M10 86 Q8 62 50 58 Q86 54 90 78 Q70 96 10 86 Z', c) + P('M8 80 Q30 56 74 62 Q50 82 8 80 Z', mix(c, .3), 3)
      + P('M50 84 Q30 60 22 36 Q36 34 60 78 Z', d) + P('M24 38 Q16 72 8 104 L20 106', 'none', 5) + P('M28 46 l8 -3 M34 57 l8 -3 M41 68 l7 -4', 'none', 2.5)
      + P('M86 48 q-20 -30 -46 -30 M94 48 q-6 -26 -22 -38', 'none', 3) + E(90, 66, 20, 20, c) + shine(82, 53, 7, 4) + face(92, 65, 8.5, a);
  },
  mantis(a) {
    const c = a.c, d = mix(c, -.22);
    return legs([26, 40, 54], 86) + P('M4 92 Q20 62 58 74 Q62 88 46 92 Q24 98 4 92 Z', mix(c, .28)) + P('M8 91 Q30 76 56 80', 'none', 2.5, d)
      + P('M46 88 Q58 74 64 48 L80 50 Q78 82 60 92 Z', c) + P('M68 66 L92 84 L88 94 L62 74 Z', d) + P('M88 94 Q108 82 112 50 Q92 60 84 86 Z', mix(c, .15)) + P('M94 80 l-5 -4 M100 71 l-5 -4 M105 62 l-5 -3', 'none', 2.5)
      + antennae(74, 24, .85) + P('M52 26 Q74 14 100 26 Q96 46 78 56 Q58 46 52 26 Z', c) + shine(68, 26, 8, 3, -8) + face(78, 34, 8.5, a);
  },
  butterfly(a) {
    const c = a.c, c2 = a.c2;
    return `<g class="wing">${P('M58 70 Q60 14 100 8 Q112 30 66 74 Z', mix(c, -.2))}${P('M56 72 Q30 4 6 18 Q-4 50 52 78 Z', c)}${P('M54 78 Q14 68 12 92 Q22 114 58 88 Z', mix(c, -.1))}${E(24, 36, 10, 9, c2, 2.5, 30)}${E(28, 90, 7, 6, c2, 2.5)}${E(88, 28, 6, 8, c2, 2.5, 35)}</g>`
      + legs([58, 70], 90) + E(62, 82, 28, 11, mix(c, -.5), 3.5, -12) + antennae(84, 50) + E(90, 68, 18, 18, mix(c, .3)) + face(92, 67, 8, a);
  },
  dragonfly(a) {
    const c = a.c;
    return `<g class="wing" opacity=".9">${E(38, 40, 13, 36, '#dff6ff', 3, -48)}${E(62, 30, 12, 32, '#dff6ff', 3, -8)}</g>` + legs([62, 72], 84)
      + P('M4 90 Q2 80 12 80 L62 66 L66 82 L12 92 Z', c) + P('M20 78 l3 12 M34 75 l3 12 M48 71 l3 13', 'none', 3) + E(68, 74, 17, 15, mix(c, -.2)) + E(92, 66, 20, 19, mix(c, .2)) + shine(84, 53, 7, 4) + face(93, 64, 10, a);
  },
};

const FOODART = {
  drop: () => P('M60 14 Q96 62 96 78 A36 34 0 0 1 24 78 Q24 62 60 14 Z', '#6cc9f0') + P('M34 82 A27 26 0 0 0 62 102', 'none', 5, '#fff'),
  seed: () => [[42, 70, -25], [76, 74, 20], [60, 42, 0]].map(([x, y, r]) => E(x, y, 14, 24, '#e2b75c', 3.5, r) + shine(x - 4, y - 8, 3, 8, r)).join(''),
  shell: () => P('M18 92 Q8 34 62 28 Q110 30 104 80 Q100 98 80 98 L22 98 Z', '#d9a27e') + P('M88 90 A28 28 0 1 1 84 50 A18 18 0 1 1 58 76 A9 9 0 1 1 72 70', 'none', 4),
  flower: () => [0, 72, 144, 216, 288].map(r => E(60, 32, 17, 23, '#ff9ec4', 3.5) .replace('/>', ` transform="rotate(${r} 60 62)"/>`)).join('') + E(60, 62, 16, 16, '#ffd23f'),
  berry: () => P('M60 34 Q58 16 74 10', 'none', 5) + P('M60 32 Q82 10 98 26 Q84 42 60 32 Z', '#7cc05a') + E(60, 70, 36, 34, '#d7263d') + shine(44, 56, 9, 6),
  mushroom: () => P('M46 64 Q50 90 40 104 L80 104 Q70 90 74 64 Z', '#f7ead2') + P('M12 68 Q14 20 60 18 Q106 20 108 68 Q60 82 12 68 Z', '#8e44ad') + E(40, 46, 9, 8, '#f5d9ff', 0) + E(74, 38, 7, 6, '#f5d9ff', 0) + E(84, 60, 6, 5, '#f5d9ff', 0),
  cocoon: () => P('M60 6 L60 22', 'none', 4) + E(60, 64, 27, 42, '#f1e6c9') + P('M36 46 Q60 60 84 42 M34 64 Q60 80 87 60 M38 84 Q60 96 82 80', 'none', 3, '#b9a77c'),
  jar: () => P('M28 38 L92 38 Q102 60 94 98 Q60 108 26 98 Q18 60 28 38 Z', '#fff6dc') + P('M25 62 Q60 72 96 60 Q100 80 93 97 Q60 106 27 97 Q20 80 25 62 Z', '#ffe08a', 0, 'none') + P('M24 22 L96 22 L96 38 L24 38 Z', '#c8553d') + crown(47, 88),
  comb: () => [[42, 40], [78, 40], [24, 70], [60, 70], [96, 70], [42, 100], [78, 100]].map(([x, y], i) => P(`M${x} ${y - 19} l16 9 l0 18 l-16 9 l-16 -9 l0 -18 z`, i % 3 ? '#ffb01f' : '#ffd66b')).join(''),
};
const PERKART = { vo: FOODART.shell, noc: FOODART.mushroom, ken: FOODART.cocoon };

const svg = (inner, cls) => `<svg class="${cls}" viewBox="0 0 120 120" aria-hidden="true">${inner}</svg>`;

const blade = (x, h, w, lean, c) => `<path d="M${x} 720 Q${x + lean * .2} ${720 - h * .6} ${x + lean} ${720 - h} Q${x + w + lean * .4} ${720 - h * .5} ${x + w} 720 Z" fill="${c}"/>`;
const shroom = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 0 Q-8 -40 -14 -70 L14 -70 Q10 -40 18 0 Z" fill="#fff1d6"/><path d="M4 0 Q2 -40 6 -70 L14 -70 Q10 -40 18 0 Z" fill="#e8cfa6"/><path d="M-62 -62 Q-56 -124 0 -126 Q58 -124 64 -62 Q0 -48 -62 -62 Z" fill="${c}"/><path d="M20 -122 Q58 -112 64 -62 Q46 -58 30 -57 Q44 -92 20 -122 Z" fill="${mix(c, -.2)}"/><ellipse cx="-26" cy="-92" rx="12" ry="9" fill="#fff" opacity=".85"/><ellipse cx="8" cy="-104" rx="8" ry="6" fill="#fff" opacity=".85"/><ellipse cx="-2" cy="-74" rx="7" ry="5" fill="#fff" opacity=".85"/></g>`;

const Art = {
  bug(id, cls = 'bug') {
    const d = Game.DEF[id];
    if (d.img) return `<img class="${cls}" src="${d.img}" alt="" draggable="false">`;
    return svg(KIND[d.art.kind](d.art), cls);
  },
  food: id => svg(FOODART[Game.FOOD[id].art](), 'bug'),
  perk: id => svg(PERKART[id](), 'perk'),
  // Cảnh nền: bụi cỏ nhìn từ tầm mắt côn trùng
  scene: () => `<svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#7fd6e8"/><stop offset="1" stop-color="#fdf0b3"/></linearGradient>
    <linearGradient id="gr" x2="0" y2="1"><stop stop-color="#a5d14e"/><stop offset="1" stop-color="#5c9c33"/></linearGradient></defs>
    <rect width="1280" height="720" fill="url(#sky)"/>
    <circle cx="1040" cy="150" r="70" fill="#fff6c9"/><circle cx="1040" cy="150" r="110" fill="#fff6c9" opacity=".35"/>
    ${[[10, 520, 60, 70], [90, 600, 70, -60], [210, 480, 60, 50], [330, 560, 66, 90], [470, 470, 54, -50], [600, 540, 60, 40], [730, 480, 60, -70], [850, 590, 70, 60], [980, 500, 60, -40], [1090, 610, 76, 60], [1200, 540, 70, -80]].map(b => blade(...b, '#b9dc83')).join('')}
    ${[[-30, 640, 90, 90], [150, 520, 80, -70], [400, 440, 70, 60], [660, 430, 70, -40], [900, 480, 80, 70], [1150, 660, 100, -90], [1240, 560, 80, -50]].map(b => blade(...b, '#8cc653')).join('')}
    ${shroom(118, 400, 1.35, '#e4572e')}${shroom(212, 408, .7, '#f2a33a')}${shroom(1190, 404, 1.1, '#e4572e')}
    <path d="M0 385 Q300 345 640 372 T1280 360 L1280 720 L0 720 Z" fill="url(#gr)"/>
    <path d="M0 440 Q340 405 700 432 T1280 420 L1280 720 L0 720 Z" fill="#7fb93f" opacity=".6"/>
    ${[[60, 415], [420, 392], [560, 402], [860, 388], [1080, 398]].map(([x, y]) => `<path d="M${x} ${y} q-4 -20 -14 -28 q14 4 18 20 q2 -20 14 -30 q-4 18 -8 38 z" fill="#5c9c33"/>`).join('')}
  </svg>`,
};
globalThis.Art = Art;
}
