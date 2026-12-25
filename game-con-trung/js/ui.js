/* Giao diện: vẽ màn hình, kéo thả, diễn lại trận đấu. Luật chơi nằm trong engine.js */
{
const $ = s => document.querySelector(s);
const stage = $('#stage'), modal = $('#modal'), C = CONFIG, D = Game.DEF;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let run = null, sel = null, hover = null, screen = 'title', scale = 1, before = {}, drag = null, playing = null;

/* ---------- lưu ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('bui-co-' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('bui-co-' + k, JSON.stringify(v)); } catch { /* không lưu được thì vẫn chơi */ } },
};
let opt = { sound: true, speed: 1, diff: 'vua', ...store.get('opt', {}) };
if (!C.difficulty[opt.diff]) opt.diff = Object.keys(C.difficulty)[0];
const saveOpt = () => store.set('opt', opt);
function loadRun() {
  const r = store.get('run', null);
  // Bỏ bản lưu cũ nếu nó nhắc tới con đã bị xoá khỏi data.js
  const ok = r && r.v === 1 && !r.over && C.difficulty[r.difficulty] && r.team.length === C.teamSize
    && [...r.team, ...r.shop.bugs].every(u => !u || D[u.id]) && r.shop.foods.every(f => Game.FOOD[f.id]);
  return ok ? r : null;
}

/* ---------- âm thanh ---------- */
let ac;
function beep(notes, type = 'triangle', vol = .12) {
  if (!opt.sound) return;
  try {
    ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume().catch(() => {});
    notes.forEach(([f, at, len, f2]) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
      o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
    });
  } catch { /* máy không có loa */ }
}
const sfx = {
  buy: () => beep([[520, 0, .1], [780, .07, .12]]), sell: () => beep([[700, 0, .08], [950, .06, .15]], 'square', .05),
  merge: () => beep([[523, 0, .12], [659, .08, .12], [784, .16, .12], [1046, .24, .25]]), tick: () => beep([[420, 0, .06]]),
  no: () => beep([[170, 0, .16, 110]], 'square', .06), hit: () => beep([[210, 0, .13, 60]], 'sawtooth', .13),
  skill: () => beep([[600, 0, .14, 1100]], 'sine', .1), out: () => beep([[420, 0, .28, 90]], 'triangle', .1),
  win: () => beep([[523, 0, .15], [659, .13, .15], [784, .26, .15], [1046, .39, .4]]), lose: () => beep([[392, 0, .22], [330, .2, .22], [262, .4, .45]]),
};

/* ---------- mảnh giao diện ---------- */
const ic = d => `<svg viewBox="0 0 32 32" aria-hidden="true"><g stroke="#33202e" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${d}</g></svg>`;
const ICON = {
  gold: ic('<circle cx="16" cy="16" r="12.5" fill="#ffc02e"/><path d="M16 9 l6 3.500 v7 l-6 3.500 l-6 -3.500 v-7 z" fill="#ffe28a"/>'),
  life: ic('<path d="M16 28 Q2 17 4 10 Q8 2 16 9 Q24 2 28 10 Q30 17 16 28 Z" fill="#e5383b"/>'),
  win: ic('<path d="M9 5 h14 v7 q0 8 -7 8 q-7 0 -7 -8 z" fill="#ffc02e"/><path d="M9 7 H4 q0 8 6 8 M23 7 h5 q0 8 -6 8 M16 20 v4 M10 27 h12 v-3 h-12 z" fill="none"/>'),
  turn: ic('<circle cx="16" cy="16" r="7" fill="#ffc02e"/><path d="M16 2 v4 M16 26 v4 M2 16 h4 M26 16 h4 M6 6 l3 3 M23 23 l3 3 M26 6 l-3 3 M9 23 l-3 3" fill="none"/>'),
};
const PAD = '<svg viewBox="0 0 160 80" aria-hidden="true"><path d="M6 44 Q30 12 86 14 Q140 16 156 40 Q132 70 78 70 Q26 70 6 44 Z" fill="#8fd14f" stroke="#33202e" stroke-width="4" stroke-linejoin="round"/><path d="M10 45 Q80 34 150 41 M56 40 L40 24 M92 38 L82 20 M60 41 L52 62 M100 39 L98 63" fill="none" stroke="#5c9c33" stroke-width="3" stroke-linecap="round"/></svg>';
function levelTag(u) {
  if (u.lvl >= 3) return '<span class="lv">Cấp 3</span>';
  const [lo, hi] = [C.levelXp[u.lvl - 1], C.levelXp[u.lvl]];
  return `<span class="lv">Cấp ${u.lvl}${u.xp === undefined ? '' : Array.from({ length: hi - lo }, (_, i) => `<i class="${i < u.xp - lo ? 'on' : ''}"></i>`).join('')}</span>`;
}
const unitHTML = (u, o = {}) => `<div class="unit ${o.cls || ''}" ${o.attr || ''}>${Art.bug(u.id)}${o.noLevel ? '' : levelTag(u)}${u.perk ? Art.perk(u.perk) : ''}<span class="stat atk" title="Công">${u.atk}</span><span class="stat hp" title="Máu">${Math.max(0, u.hp)}</span></div>`;

/* ---------- trang đầu ---------- */
function showTitle() {
  screen = 'title'; stopBattle();
  const saved = loadRun();
  const cast = [['hercules', 520, 236, 250], ['bongua', 300, 280, 200], ['borua', 800, 318, 170], ['kienchua', 128, 338, 160], ['ongmat', 980, 226, 160], ['buom', 170, 190, 130], ['saurom', 1040, 372, 130]];
  stage.innerHTML = `<div class="title"><h1>${C.title}</h1><p class="tag">Gom côn trùng, gộp cho mạnh, thả cho đánh.</p>
    <div class="cast">${cast.map(([id, x, y, w]) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${w}px">${Art.bug(id).replace('class="bug"', `class="bug" style="width:${w}px;height:${w}px;${x > 640 ? 'transform:scaleX(-1)' : ''}"`)}</div>`).join('')}</div>
    <div class="menu">${saved ? `<button class="go" id="resume">Chơi tiếp lượt ${saved.turn}</button>` : ''}
    <div>${Object.entries(C.difficulty).map(([k, d]) => `<button class="${k === opt.diff ? 'gold' : ''}" data-diff="${k}">Ván mới: ${d.name}</button>`).join('')}<button id="book">Sổ tay</button></div></div></div>`;
  if (saved) $('#resume').onclick = () => { run = saved; showShop(); };
  $('#book').onclick = showBook;
  stage.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => {
    const go = () => { opt.diff = b.dataset.diff; saveOpt(); run = Game.newRun(Math.floor(Math.random() * 2 ** 31), opt.diff); store.set('run', run); showShop(); };
    if (saved) ask('Bỏ ván đang chơi?', `Ván ở lượt ${saved.turn} sẽ mất.`, 'Bỏ, chơi ván mới', go); else go();
  });
}

/* ---------- cửa hàng ---------- */
const topBar = (r = run) => `<div class="top">
  <div class="chip" id="gold" title="Vàng">${ICON.gold}${r.gold}</div><div class="chip" title="Mạng">${ICON.life}${r.lives}</div>
  <div class="chip" title="Số trận thắng">${ICON.win}${r.wins}<small>/ ${C.winsToWin}</small></div><div class="chip" title="Lượt">${ICON.turn}<small>Lượt</small>${r.turn}</div>
  <span class="sp"></span><button id="book">Sổ tay</button><button id="snd">${opt.sound ? 'Tắt tiếng' : 'Bật tiếng'}</button><button id="home">Trang đầu</button></div>`;
function bindTop() {
  $('#book').onclick = showBook; $('#home').onclick = showTitle;
  $('#snd').onclick = e => { opt.sound = !opt.sound; saveOpt(); e.target.textContent = opt.sound ? 'Tắt tiếng' : 'Bật tiếng'; };
}
function showShop() { screen = 'shop'; stopBattle(); sel = hover = null; before = {}; render(); }

const same = (a, b) => a && b && a.kind === b.kind && a.i === b.i;
const item = s => !s ? null : s.kind === 'team' ? run.team[s.i] : run.shop[s.kind][s.i];
function slotClass(s, i) { // ô này có nhận được món đang chọn không
  const it = item(s), u = run.team[i];
  if (!it) return '';
  if (s.kind === 'foods') return u ? 'can' : '';
  if (s.kind === 'team' && s.i === i) return 'sel';
  if (Game.canMerge(u, it)) return 'merge';
  return !u || (s.kind === 'bugs' && run.team.includes(null)) ? 'can' : '';
}
function render() {
  const s = sel, now = {};
  const cell = (u, attr) => {
    const key = [u.atk, u.hp, u.lvl, u.perk].join(), pop = before[u.uid] && before[u.uid] !== key; now[u.uid] = key;
    return unitHTML(u, { cls: pop ? 'pop' : '', attr });
  };
  const nextTier = C.tierTurns.find(t => t > run.turn);
  stage.innerHTML = topBar() + `
    <div class="rowtip"><span>Cuối hàng</span><span>Đầu hàng, đánh trước</span></div>
    <div class="team">${run.team.map((u, i) => `<div class="slot ${slotClass(s, i)}" data-kind="team" data-i="${i}">${PAD}${u ? cell(u, '') : ''}</div>`).join('')}</div>
    <div class="shop"><div class="stands">
      ${run.shop.bugs.map((u, i) => `<div class="stand ${same(s, { kind: 'bugs', i }) ? 'sel' : ''} ${u.frozen ? 'frozen' : ''}" data-kind="bugs" data-i="${i}">${unitHTML(u, { noLevel: true })}${u.bonus ? '<span class="star">Quà</span>' : ''}<span class="price">${ICON.gold}${C.bugCost}</span></div>`).join('')}
      <span class="gap"></span>
      ${run.shop.foods.map((f, i) => `<div class="stand food ${same(s, { kind: 'foods', i }) ? 'sel' : ''} ${f.frozen ? 'frozen' : ''}" data-kind="foods" data-i="${i}"><div class="unit">${Art.food(f.id)}</div><span class="price">${ICON.gold}${Game.FOOD[f.id].cost}</span></div>`).join('')}
    </div></div>
    <div class="info" id="info"></div>
    <div class="side"><button class="gold" id="roll" ${run.gold < C.rerollCost ? 'disabled' : ''}>Đổi hàng (${C.rerollCost} vàng)</button>
      <button class="go" id="fight">Ra trận!<small>${nextTier ? `Lượt ${nextTier} mở côn trùng bậc ${Game.tierAt(nextTier)}` : 'Đã mở hết các bậc'}</small></button></div>`;
  before = now;
  bindTop(); info();
  $('#roll').onclick = () => act(Game.reroll(run), sfx.tick);
  $('#fight').onclick = tryFight;
}
function info() {
  const s = hover && item(hover) ? hover : sel, u = item(s), el = $('#info');
  if (!el) return;
  if (!u) {
    el.innerHTML = `<h2>Cách chơi</h2><p>Kéo côn trùng từ kệ gỗ lên lá để mua. Kéo đồ ăn vào một con để cho ăn.</p><p>Gộp hai con giống nhau: +1 công, +1 máu. Đủ ${C.levelXp[1] + 1} con lên cấp 2, ${C.levelXp[2] + 1} con lên cấp 3.</p><p class="next">Thắng ${C.winsToWin} trận là vô địch. Hết mạng là thua.</p>`;
    return;
  }
  const active = same(s, sel);
  const acts = !active ? '<p class="next acts">Bấm để chọn, hoặc kéo thả.</p>'
    : s.kind === 'team' ? `<div class="acts"><button class="gold" id="sell">Bán, thêm ${u.lvl} vàng</button></div>`
    : `<div class="acts"><button id="frz">${u.frozen ? 'Bỏ giữ hàng' : 'Giữ lại lượt sau'}</button></div>`;
  if (s.kind === 'foods') {
    const f = Game.FOOD[u.id];
    el.innerHTML = `<h2>${f.name}</h2><span class="sub">Đồ ăn bậc ${f.tier}, giá ${f.cost} vàng</span><p>${f.text}</p>${acts}`;
  } else {
    el.innerHTML = `<h2>${D[u.id].name}</h2><span class="sub">Bậc ${D[u.id].tier}, cấp ${u.lvl}, ${u.atk} công, ${u.hp} máu</span><p>${Game.skillText(u.id, u.lvl)}</p>
      ${u.perk ? `<p class="next">${PERKS[u.perk].name}: ${PERKS[u.perk].text}</p>` : u.lvl < 3 ? `<p class="next">Cấp ${u.lvl + 1}: ${Game.skillText(u.id, u.lvl + 1)}</p>` : ''}${acts}`;
  }
  if ($('#sell')) $('#sell').onclick = () => doSell(sel.i);
  if ($('#frz')) $('#frz').onclick = () => { Game.freeze(run, sel.kind, sel.i); store.set('run', run); sfx.tick(); render(); };
}
function act(res, sound = sfx.buy) {
  if (res === true) { sound(); sel = hover = null; store.set('run', run); render(); return; }
  sfx.no(); toast(res);
  if (/vàng/.test(res)) { const g = $('#gold'); g.classList.remove('no'); void g.offsetWidth; g.classList.add('no'); }
}
const doSell = i => act(Game.sell(run, i), sfx.sell);
function drop(s, slot) { // thả món s vào ô slot
  const merge = s.kind !== 'foods' && Game.canMerge(run.team[slot], item(s));
  const res = s.kind === 'bugs' ? Game.buyBug(run, s.i, slot) : s.kind === 'foods' ? Game.buyFood(run, s.i, slot) : Game.move(run, s.i, slot);
  act(res, merge ? sfx.merge : s.kind === 'team' ? sfx.tick : sfx.buy);
}
function click(s) {
  if (sel && same(sel, s)) sel = null;
  else if (sel && s.kind === 'team' && (sel.kind !== 'team' || item(sel))) return drop(sel, s.i);
  else if (item(s)) sel = s;
  else sel = null;
  sfx.tick(); render();
}

/* kéo thả: di chuột quá 6px là kéo, không thì là bấm */
const spot = e => { const el = e.target.closest?.('[data-kind]'); return el ? { kind: el.dataset.kind, i: +el.dataset.i } : null; };
stage.addEventListener('pointerdown', e => {
  if (screen !== 'shop' || e.button || drag) return;
  const s = spot(e); if (!s) return;
  drag = { s, x: e.clientX, y: e.clientY, id: e.pointerId, ghost: null };
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6 || !item(drag.s)) return;
    sel = drag.s; hover = null; render();
    const src = stage.querySelector(`[data-kind=${drag.s.kind}][data-i="${drag.s.i}"] .unit`);
    drag.ghost = src.cloneNode(true); drag.ghost.id = 'ghost'; document.body.append(drag.ghost);
    if (drag.s.kind === 'foods') { const b = drag.ghost.querySelector('.bug'); b.style.cssText = 'left:19px;top:22px;width:80px;height:80px'; }
    src.classList.add('dragging');
  }
  drag.ghost.style.transform = `translate(${e.clientX - 59 * scale}px,${e.clientY - 70 * scale}px) scale(${scale})`;
});
function endDrag(e, cancel) {
  if (!drag || e.pointerId !== drag.id) return;
  const { s, ghost } = drag; drag = null;
  if (!ghost) { if (!cancel) click(s); return; }
  ghost.remove();
  const el = cancel ? null : document.elementFromPoint(e.clientX, e.clientY), to = el?.closest('[data-kind=team]');
  if (to && !(s.kind === 'team' && +to.dataset.i === s.i)) return drop(s, +to.dataset.i);
  if (s.kind === 'team' && el?.closest('.shop')) return doSell(s.i); // kéo xuống kệ để bán
  sel = null; render();
}
addEventListener('pointerup', e => endDrag(e, false));
addEventListener('pointercancel', e => endDrag(e, true));
stage.addEventListener('pointerover', e => {
  if (drag || e.pointerType === 'touch') return;
  if (screen === 'shop') { const s = spot(e); if (!same(s, hover)) { if (!s && !hover) return; if (!s && e.target.closest('#info')) return; hover = s; info(); } }
  if (screen === 'battle') { const u = e.target.closest('.unit'); if (u && playing) describe(+u.dataset.uid); }
});
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !modal.hidden && modal.dataset.esc) return closeModal();
  if (!modal.hidden || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (screen === 'shop') {
    if (k === 'r') act(Game.reroll(run), sfx.tick);
    else if (k === 'f' && sel && sel.kind !== 'team') $('#frz')?.click();
    else if (k === 's' && sel?.kind === 'team') doSell(sel.i);
    else if (k === 'enter' && document.activeElement.tagName !== 'BUTTON') tryFight();
  } else if (screen === 'battle' && k === ' ' && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); $('#pause')?.click(); }
});

/* ---------- trận đấu ---------- */
function tryFight() {
  if (!run.team.some(Boolean)) { sfx.no(); return toast('Đội chưa có con nào.'); }
  if (run.gold >= C.bugCost && run.team.includes(null) && run.shop.bugs.length) return ask(`Còn ${run.gold} vàng`, 'Vàng thừa sẽ mất khi sang lượt mới.', 'Vẫn ra trận', startBattle);
  startBattle();
}
function startBattle() {
  const head = { gold: run.gold, lives: run.lives, wins: run.wins, turn: run.turn };
  const res = Game.fight(run);
  store.set('run', run); // lưu kết quả ngay, tắt game giữa trận cũng không đánh lại được
  play(res, head);
}
const STEP = { skill: 420, clash: 330, dmg: 230, buff: 200, faint: 330, summon: 300, perk: 250, rotate: 260 };
function stopBattle() { if (playing) { playing.dead = true; clearTimeout(playing.timer); playing = null; } }
function play(res, head) {
  stopBattle(); screen = 'battle'; sel = hover = null;
  const p = playing = { res, i: 0, paused: false, units: new Map(), rows: [[], []] };
  stage.innerHTML = `<div class="field"></div>${topBar(head)}<div class="names"><span>Đội của bạn</span><span>${res.rival}</span></div>
    <div class="say" id="say" aria-live="off">Hai đội vào vị trí...</div>
    <div class="top" style="top:auto;bottom:60px;pointer-events:none"><button id="pause" style="pointer-events:auto">Dừng</button><button id="speed" style="pointer-events:auto">Tốc độ x${opt.speed}</button><span class="sp"></span><button id="skip" style="pointer-events:auto">Bỏ qua</button></div>`;
  bindTop();
  const field = $('.field');
  const add = (u, idx) => {
    field.insertAdjacentHTML('beforeend', unitHTML(u, { cls: u.side ? 'foe' : '', attr: `data-uid="${u.uid}"`, noLevel: !!D[u.id].token }));
    p.units.set(u.uid, { ...u, el: field.lastElementChild }); p.rows[u.side].splice(idx, 0, u.uid);
  };
  const X = (side, k) => side ? 664 + k * 122 : 498 - k * 122, Y = 318;
  const place = () => p.rows.forEach((row, side) => row.forEach((id, k) => { p.units.get(id).el.style.transform = `translate(${X(side, k)}px,${Y}px)`; }));
  res.start.forEach(t => t.forEach((u, k) => add(u, k))); place();
  const cls = (u, c) => { u.el.classList.remove(c); void u.el.offsetWidth; u.el.classList.add(c); };
  const posOf = u => { const k = p.rows[u.side].indexOf(u.uid); return [X(u.side, k < 0 ? u.k ?? 0 : k), Y]; };
  const num = (u, text, good) => {
    const [x, y] = posOf(u), n = document.createElement('div');
    n.className = 'num' + (good ? ' good' : ''); n.textContent = text; n.style.cssText = `left:${x + 24}px;top:${y - 26}px`;
    field.append(n); setTimeout(() => n.remove(), 850);
  };
  const shot = (a, b, good) => {
    if (calm || !a || a === b) return;
    const [x, y] = posOf(a), [x2, y2] = posOf(b), n = document.createElement('div');
    n.className = 'shot' + (good ? ' good' : ''); field.append(n);
    const at = (x, y) => `translate(${x + 47}px,${y + 40}px)`;
    n.animate([{ transform: at(x, y) }, { transform: at((x + x2) / 2, Math.min(y, y2) - 110) }, { transform: at(x2, y2) }], { duration: 260 / opt.speed }).onfinish = () => n.remove();
  };
  const stat = u => { u.el.querySelector('.atk').textContent = u.atk; u.el.querySelector('.hp').textContent = Math.max(0, u.hp); };
  const say = t => { $('#say').textContent = t; };

  function show(e) {
    const u = p.units.get(e.uid), from = p.units.get(e.from);
    switch (e.t) {
      case 'skill': cls(u, 'cast'); sfx.skill(); say(`${D[u.id].name}: ${Game.skillText(u.id, u.lvl)}`); break;
      case 'clash': for (const id of [e.a, e.b]) cls(p.units.get(id), 'lunge'); say(`${D[p.units.get(e.a).id].name} đấu với ${D[p.units.get(e.b).id].name}`); break;
      case 'dmg': u.hp = e.hp; stat(u); cls(u, 'hit'); num(u, '-' + e.n); if (e.how === 'skill') shot(from, u); sfx.hit(); break;
      case 'buff': u.atk = e.atk; u.hp = e.hp; stat(u); cls(u, 'pop'); num(u, [e.da && `+${e.da} công`, e.dh && `+${e.dh} máu`].filter(Boolean).join(' '), true); shot(from, u, true); break;
      case 'perk': u.perk = e.perk; u.el.querySelector('.perk')?.remove(); u.el.insertAdjacentHTML('beforeend', Art.perk(e.perk)); break;
      case 'faint': {
        const row = p.rows[u.side]; u.k = row.indexOf(u.uid); row.splice(u.k, 1);
        u.el.classList.add('out'); u.el.style.transform = `translate(${X(u.side, u.k) + (u.side ? 90 : -90)}px,${Y - 190}px) rotate(${u.side ? 200 : -200}deg)`;
        setTimeout(() => u.el.remove(), 420); sfx.out(); setTimeout(() => { if (!p.dead) place(); }, 160 / opt.speed); break;
      }
      case 'summon': add(e.unit, e.idx); place(); cls(p.units.get(e.unit.uid), 'pop'); break;
      case 'rotate': { const row = p.rows[u.side]; row.push(row.splice(row.indexOf(u.uid), 1)[0]); place(); break; }
    }
  }
  function step() {
    if (p.dead || p.paused) return;
    const e = res.log[p.i++];
    if (!e) { p.timer = setTimeout(() => finish(res), 500 / opt.speed); return; }
    show(e);
    // Hai đòn của một lần đụng độ diễn cùng lúc
    const n = res.log[p.i], together = e.t === 'dmg' && n?.t === 'dmg' && n.how === e.how && n.uid !== e.uid;
    const wait = together ? 0 : (STEP[e.t] + (n?.t === 'clash' ? 260 : 0)) / opt.speed;
    p.timer = setTimeout(step, wait);
  }
  p.timer = setTimeout(step, 900 / opt.speed);
  $('#pause').onclick = e => { p.paused = !p.paused; e.target.textContent = p.paused ? 'Tiếp tục' : 'Dừng'; clearTimeout(p.timer); if (!p.paused) step(); };
  $('#speed').onclick = e => { opt.speed = opt.speed >= 4 ? 1 : opt.speed * 2; saveOpt(); e.target.textContent = 'Tốc độ x' + opt.speed; };
  $('#skip').onclick = () => { p.dead = true; clearTimeout(p.timer); finish(res); };
}
function describe(uid) {
  const u = playing.units.get(uid);
  if (u) $('#say').textContent = `${D[u.id].name}, ${u.atk} công, ${Math.max(0, u.hp)} máu${u.perk ? ', ' + PERKS[u.perk].name : ''}. ${Game.skillText(u.id, u.lvl)}`;
}
function finish(res) {
  stopBattle();
  const w = res.winner, team = ids => `<div class="row">${ids.map(u => Art.bug(u.id)).join('')}</div>`;
  if (run.over) {
    const win = run.over === 'win'; win ? sfx.win() : sfx.lose();
    store.set('run', null);
    openModal(`<h2>${win ? 'Vô địch bụi cỏ!' : 'Hết mạng rồi'}</h2><p>${run.wins} trận thắng sau ${run.turn} lượt, độ khó ${C.difficulty[run.difficulty].name}.</p>${team(run.team.filter(Boolean))}
      <div class="row"><button class="go" id="ok">Về trang đầu</button></div>`);
    $('#ok').onclick = () => { closeModal(); showTitle(); };
  } else {
    w === 0 ? sfx.win() : w === 1 ? sfx.lose() : sfx.tick();
    openModal(`<h2>${w === 0 ? 'Thắng!' : w === 1 ? 'Thua trận này' : 'Hoà'}</h2><p>${w === 0 ? `Còn ${C.winsToWin - run.wins} trận nữa là vô địch.` : w === 1 ? `Còn ${run.lives} mạng.` : 'Không mất mạng, không thêm trận thắng.'}</p>
      ${team(res.start[w === 1 ? 1 : 0])}<div class="row"><button class="go" id="ok">Sang lượt ${run.turn}</button></div>`);
    $('#ok').onclick = () => { closeModal(); showShop(); };
  }
  $('#ok').focus();
}

/* ---------- hộp thoại ---------- */
function openModal(html, cls = '', esc = false) { modal.innerHTML = `<div class="box ${cls}" role="dialog" aria-modal="true">${html}</div>`; modal.dataset.esc = esc ? '1' : ''; modal.hidden = false; }
function closeModal() { modal.hidden = true; modal.innerHTML = ''; }
function ask(title, text, yes, fn) {
  openModal(`<h2>${title}</h2><p>${text}</p><div class="row"><button id="no">Quay lại</button><button class="go" id="yes">${yes}</button></div>`, '', true);
  $('#no').onclick = closeModal; $('#yes').onclick = () => { closeModal(); fn(); }; $('#yes').focus();
}
function showBook() {
  if (playing && !playing.paused) $('#pause').click();
  const li = (art, name, text) => `<li>${art}<span><b>${name}</b>${text}</span></li>`;
  openModal(`<div class="head"><h2>Sổ tay côn trùng</h2><button id="no">Đóng</button></div>` + [1, 2, 3, 4, 5, 6].map(t => `<h3>Bậc ${t}, mở từ lượt ${C.tierTurns[t - 1]}</h3><ul>${BUGS.filter(b => b.tier === t).map(b => li(Art.bug(b.id), `${b.name} ${b.atk}/${b.hp}`, Game.skillText(b.id, 1))).join('')}${FOODS.filter(f => f.tier === t).map(f => li(Art.food(f.id), f.name, f.text)).join('')}</ul>`).join(''), 'book', true);
  $('#no').onclick = closeModal; $('#no').focus();
}
modal.addEventListener('click', e => { if (e.target === modal && modal.dataset.esc) closeModal(); });
let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 1800); }

/* ---------- co giãn theo cửa sổ ---------- */
function fit() {
  scale = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `translate(${(innerWidth - 1280 * scale) / 2}px,${(innerHeight - 720 * scale) / 2}px) scale(${scale})`;
}
addEventListener('resize', fit); fit();
document.title = C.title;
$('#scene').innerHTML = Art.scene();
showTitle();
}
