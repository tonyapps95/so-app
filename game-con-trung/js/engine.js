/* Luật chơi. Không dính tới giao diện, chạy được trong Node để kiểm thử. */
{
const C = CONFIG;
const DEF = {};
for (const d of [...BUGS, ...TOKENS]) DEF[d.id] = d;
const FOOD = Object.fromEntries(FOODS.map(f => [f.id, f]));

// Ngẫu nhiên có hạt giống: s.seed nằm trong trạng thái nên lưu/tải được
function rnd(s) {
  s.seed = (s.seed + 0x6D2B79F5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];
function sample(s, a, n) {
  a = [...a]; const out = [];
  while (a.length && out.length < n) out.push(a.splice(Math.floor(rnd(s) * a.length), 1)[0]);
  return out;
}
const at = (v, lvl) => Array.isArray(v) ? v[lvl - 1] : (v ?? 0);
const cap = v => Math.min(C.maxStat, v);
const levelOf = xp => xp >= C.levelXp[2] ? 3 : xp >= C.levelXp[1] ? 2 : 1;
const byTurn = (table, turn) => table.filter(([t]) => turn >= t).at(-1)[1];
const tierAt = turn => C.tierTurns.filter(t => turn >= t).length;

function skillText(id, lvl = 1) {
  const s = DEF[id].skill;
  return s ? s.text.replace(/\{(\w+)\}/g, (_, k) => k === 'n' ? at(s.n ?? 1, lvl) : at(s[k], lvl)) : 'Không có kỹ năng.';
}

/* Chọn mục tiêu. arr: đội mình (0 = đầu hàng), foes: đội địch */
function targets(rng, arr, foes, unit, s, subject) {
  const ok = u => u && u.hp > 0;
  const i = arr.indexOf(unit), pos = i < 0 ? (unit.lastIdx ?? 0) : i;
  const ahead = arr.slice(0, pos).filter(ok).reverse();
  const behind = arr.slice(i < 0 ? pos : pos + 1).filter(ok);
  const E = foes.filter(ok), n = at(s.n ?? 1, unit.lvl);
  switch (s.to) {
    case 'self': return ok(unit) ? [unit] : [];
    case 'ahead': return ahead.slice(0, n);
    case 'behind': return behind.slice(0, n);
    case 'allFriends': return [...ahead, ...behind];
    case 'randomFriend': return sample(rng, [...ahead, ...behind], n);
    case 'subject': return ok(subject) ? [subject] : [];
    case 'frontEnemy': return E.slice(0, 1);
    case 'lastEnemy': return E.slice(-1);
    case 'randomEnemy': return sample(rng, E, n);
    case 'allEnemies': return E;
    case 'strongEnemy': return [...E].sort((a, b) => b.hp - a.hp).slice(0, n);
    case 'weakEnemy': return [...E].sort((a, b) => a.hp - b.hp).slice(0, n);
  }
  throw new Error('Mục tiêu lạ: ' + s.to);
}

/* ---------------- Trận đấu ----------------
   Trả về { winner: 0 | 1 | -1 (hoà), log, start }. log là danh sách sự kiện để giao diện diễn lại. */
function battle(teamA, teamB, seed) {
  const rng = { seed }, log = [];
  let uid = 0;
  const wrap = (u, side) => ({ uid: ++uid, side, id: u.id, atk: u.atk, hp: u.hp, lvl: u.lvl, perk: u.perk || null, used: 0 });
  const sides = [teamA, teamB].map((t, s) => t.filter(Boolean).map(u => wrap(u, s)));
  const start = sides.map(t => t.map(u => ({ ...u })));
  const queue = [];
  const alive = u => u.hp > 0;

  const emit = (when, unit, subject) => { if (DEF[unit.id].skill?.when === when) queue.push({ unit, subject }); };
  function hurt(target, n, from, how) {
    if (target.perk === 'vo') n = Math.max(1, n - 2);
    target.hp -= n;
    log.push({ t: 'dmg', uid: target.uid, n, hp: target.hp, from: from.uid, how });
    if (alive(target)) emit('hurt', target, from);
  }
  function summon(side, idx, spec) {
    const team = sides[side];
    if (team.filter(alive).length >= C.teamSize) return;
    const u = wrap(spec, side);
    team.splice(idx, 0, u);
    log.push({ t: 'summon', idx: team.filter(alive).indexOf(u), unit: { ...u } });
    for (const f of team) if (f !== u && alive(f)) emit('friendSummon', f, u);
  }
  function run({ unit, subject }) {
    const s = DEF[unit.id].skill;
    if (s.when !== 'faint' && !alive(unit)) return;
    if (s.limit && unit.used >= s.limit) return;
    const L = unit.lvl, mine = sides[unit.side];
    if (s.do === 'summon') {
      if (mine.filter(alive).length >= C.teamSize) return;
      unit.used++;
      log.push({ t: 'skill', uid: unit.uid });
      const here = mine.indexOf(unit), idx = here < 0 ? unit.lastIdx : here;
      for (let k = 0; k < at(s.n ?? 1, L); k++) summon(unit.side, idx, { id: s.token, atk: at(s.atk, L), hp: at(s.hp, L), lvl: 1 });
      return;
    }
    const T = targets(rng, mine, sides[1 - unit.side], unit, s, subject);
    if (!T.length || s.do === 'gold') return;
    unit.used++;
    log.push({ t: 'skill', uid: unit.uid });
    for (const t of T) {
      if (s.do === 'damage') hurt(t, at(s.dmg, L), unit, 'skill');
      if (s.do === 'buff') {
        t.atk = cap(t.atk + at(s.atk, L)); t.hp = cap(t.hp + at(s.hp, L));
        log.push({ t: 'buff', uid: t.uid, da: at(s.atk, L), dh: at(s.hp, L), atk: t.atk, hp: t.hp, from: unit.uid });
      }
      if (s.do === 'perk') { t.perk = s.perk; log.push({ t: 'perk', uid: t.uid, perk: s.perk }); }
    }
  }
  // Xử lý hết kỹ năng đang chờ, rồi dọn từng con gục, lặp tới khi yên
  function settle() {
    for (;;) {
      if (queue.length) { run(queue.shift()); continue; }
      const dead = [...sides[0], ...sides[1]].find(u => !alive(u));
      if (!dead) return;
      const team = sides[dead.side];
      dead.lastIdx = team.indexOf(dead);
      team.splice(dead.lastIdx, 1);
      log.push({ t: 'faint', uid: dead.uid });
      emit('faint', dead);
      if (dead.perk === 'ken') summon(dead.side, dead.lastIdx, { id: 'nhong', atk: 1, hp: 1, lvl: 1 });
      for (const f of team) if (alive(f)) emit('friendFaint', f, dead);
    }
  }
  // Con nhiều công ra tay trước, bằng nhau thì bốc thăm
  function emitAll(when, units) {
    units.map(u => [u, rnd(rng)]).sort((a, b) => b[0].atk - a[0].atk || a[1] - b[1]).forEach(([u]) => emit(when, u));
  }

  emitAll('startBattle', [...sides[0], ...sides[1]]);
  settle();
  for (let round = 0; round < 150 && sides[0].length && sides[1].length; round++) {
    let [a, b] = [sides[0][0], sides[1][0]];
    emitAll('beforeAttack', [a, b]);
    settle();
    if (!sides[0].length || !sides[1].length) break;
    [a, b] = [sides[0][0], sides[1][0]];
    log.push({ t: 'clash', a: a.uid, b: b.uid });
    const da = a.atk + (a.perk === 'noc' ? 3 : 0), db = b.atk + (b.perk === 'noc' ? 3 : 0);
    hurt(b, da, a, 'hit'); hurt(a, db, b, 'hit');
    if (alive(a) && !alive(b)) emit('knockOut', a, b);
    if (alive(b) && !alive(a)) emit('knockOut', b, a);
    settle();
    if (C.rotate) for (const [team, u] of [[sides[0], a], [sides[1], b]])
      if (alive(u) && team[0] === u && team.length > 1) { team.push(team.shift()); log.push({ t: 'rotate', uid: u.uid }); }
  }
  const [x, y] = sides.map(t => t.length);
  return { winner: x && !y ? 0 : y && !x ? 1 : -1, log, start };
}

/* ---------------- Cửa hàng ---------------- */
function newRun(seed, difficulty = 'vua') {
  const r = { v: 1, seed: seed | 0, uid: 0, difficulty, turn: 0, wins: 0, lives: C.lives, gold: 0, team: Array(C.teamSize).fill(null), shop: { bugs: [], foods: [] }, over: null };
  nextTurn(r);
  return r;
}
const mk = (r, id) => ({ uid: ++r.uid, id, atk: DEF[id].atk, hp: DEF[id].hp, lvl: 1, xp: 0, perk: null });

function rollShop(r) {
  const tier = tierAt(r.turn);
  const fill = (old, n, make) => {
    const keep = old.filter(x => x.frozen);
    while (keep.length < n) keep.push(make());
    return keep;
  };
  const pool = BUGS.filter(b => b.tier <= tier), foods = FOODS.filter(f => f.tier <= tier);
  r.shop.bugs = fill(r.shop.bugs, byTurn(C.bugSlots, r.turn), () => ({ ...mk(r, pick(r, pool).id), frozen: false }));
  r.shop.foods = fill(r.shop.foods, byTurn(C.foodSlots, r.turn), () => ({ uid: ++r.uid, id: pick(r, foods).id, frozen: false }));
}
function shopSkill(r, unit, when) {
  const s = DEF[unit.id].skill;
  if (!s || s.when !== when) return;
  if (s.do === 'gold') { r.gold += at(s.gold, unit.lvl); return; }
  const arr = r.team.filter(Boolean);
  if (s.do !== 'buff' && s.do !== 'perk') return;
  for (const t of targets(r, arr, [], unit, s)) {
    if (s.do === 'buff') buff(t, at(s.atk, unit.lvl), at(s.hp, unit.lvl)); else t.perk = s.perk;
  }
}
const buff = (u, a, h) => { u.atk = cap(u.atk + a); u.hp = cap(u.hp + h); };
function nextTurn(r) {
  r.turn++; r.gold = C.gold;
  rollShop(r);
  for (const u of r.team.filter(Boolean)) shopSkill(r, u, 'startTurn');
}
function addXp(r, u, n) {
  const old = u.lvl;
  u.xp = Math.min(C.levelXp[2], u.xp + n); u.lvl = levelOf(u.xp);
  if (u.lvl > old) {
    shopSkill(r, u, 'levelUp');
    // Thưởng lên cấp: một con bậc cao hơn vào cửa hàng
    const t = Math.min(6, tierAt(r.turn) + 1), pool = BUGS.filter(b => b.tier === t);
    if (pool.length) r.shop.bugs.push({ ...mk(r, pick(r, pool).id), frozen: false, bonus: true });
  }
}
const canMerge = (a, b) => !!a && !!b && a !== b && a.id === b.id && a.lvl < 3 && b.lvl < 3;
function mergeInto(r, a, b) { // b nhập vào a
  a.atk = cap(Math.max(a.atk, b.atk) + 1); a.hp = cap(Math.max(a.hp, b.hp) + 1);
  a.perk ||= b.perk;
  addXp(r, a, b.xp + 1);
}
// Đẩy các con sang ô trống gần nhất để lấy chỗ
function makeRoom(r, slot) {
  if (!r.team[slot]) return true;
  let e = -1;
  r.team.forEach((u, i) => { if (!u && (e < 0 || Math.abs(i - slot) < Math.abs(e - slot))) e = i; });
  if (e < 0) return false;
  r.team.splice(e, 1); r.team.splice(slot, 0, null);
  return true;
}
/* Các hành động trả về true nếu làm được, hoặc chuỗi lý do nếu không */
function buyBug(r, i, slot) {
  const b = r.shop.bugs[i], cur = r.team[slot];
  if (!b) return 'Ô này trống.';
  if (r.gold < C.bugCost) return 'Không đủ vàng.';
  const merge = canMerge(cur, b);
  if (!merge && !makeRoom(r, slot)) return 'Đội đã đủ chỗ. Bán bớt hoặc gộp con giống nhau.';
  r.gold -= C.bugCost; r.shop.bugs.splice(i, 1);
  const { frozen, bonus, ...u } = b;
  if (merge) mergeInto(r, cur, u); else r.team[slot] = u;
  shopSkill(r, merge ? cur : u, 'buy');
  return true;
}
function buyFood(r, i, slot) {
  const it = r.shop.foods[i]; if (!it) return 'Ô này trống.';
  const f = FOOD[it.id], u = r.team[slot], all = r.team.filter(Boolean);
  if (r.gold < f.cost) return 'Không đủ vàng.';
  if (!all.length) return 'Đội chưa có con nào để ăn.';
  if (f.to === 'one' && !u) return 'Chọn một con trong đội để cho ăn.';
  if (f.do === 'xp' && u.lvl >= 3) return 'Con này đã tối đa cấp.';
  r.gold -= f.cost; r.shop.foods.splice(i, 1);
  for (const t of f.to === 'one' ? [u] : sample(r, all, f.n)) {
    if (f.do === 'buff') buff(t, f.atk, f.hp);
    if (f.do === 'perk') t.perk = f.perk;
    if (f.do === 'xp') { buff(t, 1, 1); addXp(r, t, 1); }
  }
  return true;
}
function move(r, from, to) {
  const a = r.team[from], b = r.team[to];
  if (!a || from === to) return 'Không có gì để chuyển.';
  if (canMerge(b, a)) { r.team[from] = null; mergeInto(r, b, a); } else { r.team[to] = a; r.team[from] = b; }
  return true;
}
function sell(r, slot) {
  const u = r.team[slot]; if (!u) return 'Ô này trống.';
  u.lastIdx = r.team.slice(0, slot).filter(Boolean).length;
  r.team[slot] = null; r.gold += u.lvl;
  shopSkill(r, u, 'sell');
  return true;
}
function reroll(r) {
  if (r.gold < C.rerollCost) return 'Không đủ vàng.';
  r.gold -= C.rerollCost; rollShop(r); return true;
}
function freeze(r, kind, i) { const x = r.shop[kind][i]; if (!x) return 'Ô này trống.'; x.frozen = !x.frozen; return true; }

/* ---------------- Đối thủ máy: tự đi chợ theo đúng luật của người chơi ---------------- */
function botShop(r, skill) {
  const worth = u => u.atk + u.hp + DEF[u.id].tier * 1.5 + u.xp * 2;
  for (let guard = 0; guard < 40; guard++) {
    if (rnd(r) > .72 + .28 * skill) { r.gold -= C.rerollCost; if (r.gold <= 0) break; continue; } // máy yếu phí vàng
    if (r.gold >= C.bugCost) {
      let done = false;
      for (let i = 0; i < r.shop.bugs.length && !done; i++) {
        const slot = r.team.findIndex(u => canMerge(u, r.shop.bugs[i]));
        if (slot >= 0) done = buyBug(r, i, slot) === true;
      }
      if (done) continue;
      const best = r.shop.bugs.map((b, i) => [worth(b), i]).sort((a, b) => b[0] - a[0])[0];
      const empty = r.team.indexOf(null);
      if (best && empty >= 0) { buyBug(r, best[1], empty); continue; }
      if (best) {
        const low = r.team.map((u, i) => [worth(u), i]).sort((a, b) => a[0] - b[0])[0];
        if (best[0] > low[0] + 2) { sell(r, low[1]); buyBug(r, best[1], low[1]); continue; }
      }
      const f = r.shop.foods.findIndex(x => FOOD[x.id].cost <= r.gold);
      if (f >= 0 && rnd(r) < .4 + .4 * skill) {
        const need = r.team.map((u, i) => [u && !(FOOD[r.shop.foods[f].id].do === 'perk' && u.perk) ? worth(u) : -1, i]).sort((a, b) => b[0] - a[0])[0];
        if (buyFood(r, f, need[1]) === true) continue;
      }
    }
    if (reroll(r) !== true) break;
  }
  // Trâu đứng trước, kỹ năng hỗ trợ và bắn xa đứng sau
  const back = u => ['startBattle', 'endTurn', 'friendFaint', 'friendSummon'].includes(DEF[u.id].skill?.when) ? 100 : 0;
  const t = r.team.filter(Boolean).sort((a, b) => back(a) - worth(a) - back(b) + worth(b));
  r.team = Array.from({ length: C.teamSize }, (_, i) => t[i] || null);
}
function endShop(r) { for (const u of r.team.filter(Boolean)) shopSkill(r, u, 'endTurn'); }
function makeBot(turn, seed, skill) {
  const b = newRun(seed);
  for (;;) { botShop(b, skill); endShop(b); if (b.turn >= turn) return b.team; nextTurn(b); }
}

/* Kết thúc lượt: đánh, tính kết quả, sang lượt mới. Trả về dữ liệu để diễn trận */
function fight(r) {
  endShop(r);
  const foe = makeBot(r.turn, Math.floor(rnd(r) * 2 ** 31), C.difficulty[r.difficulty].skill);
  const res = battle(r.team, foe, Math.floor(rnd(r) * 2 ** 31));
  res.rival = pick(r, RIVALS); res.turn = r.turn;
  if (res.winner === 0) r.wins++; else if (res.winner === 1) r.lives--;
  if (r.wins >= C.winsToWin) r.over = 'win'; else if (r.lives <= 0) r.over = 'lose'; else nextTurn(r);
  return res;
}

globalThis.Game = { DEF, FOOD, battle, newRun, buyBug, buyFood, move, sell, reroll, freeze, fight, canMerge, skillText, tierAt, botShop, makeBot, nextTurn, endShop };
}
