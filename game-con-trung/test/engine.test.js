const test = require('node:test'), assert = require('node:assert');
require('../js/data.js'); require('../js/engine.js');
const G = globalThis.Game;
const u = (id, atk, hp, o = {}) => ({ id, atk, hp, lvl: 1, xp: 0, ...o });
const PLAIN = 'rep'; // kỹ năng chỉ chạy khi bán, nên trong trận coi như không có
const fresh = () => { const r = G.newRun(1); r.gold = 99; return r; };
const stock = (r, ...ids) => { r.shop.bugs = ids.map((id, i) => ({ ...u(id, 2, 2), uid: 900 + i })); };

test('dữ liệu hợp lệ', () => {
  const when = 'buy sell levelUp startTurn endTurn startBattle beforeAttack hurt knockOut faint friendFaint friendSummon'.split(' ');
  const act = 'buff damage summon gold perk'.split(' ');
  const to = 'self ahead behind randomFriend allFriends subject frontEnemy lastEnemy randomEnemy allEnemies strongEnemy weakEnemy'.split(' ');
  assert.equal(new Set([...BUGS, ...TOKENS].map(b => b.id)).size, BUGS.length + TOKENS.length);
  for (const b of BUGS) {
    if (!b.skill) continue;
    assert.ok(when.includes(b.skill.when), b.id); assert.ok(act.includes(b.skill.do), b.id); assert.ok(to.includes(b.skill.to), b.id);
    if (b.skill.token) assert.ok(G.DEF[b.skill.token], b.id);
    for (const l of [1, 2, 3]) assert.doesNotMatch(G.skillText(b.id, l), /undefined|NaN|\{/);
  }
  for (const f of FOODS) if (f.perk) assert.ok(PERKS[f.perk]);
});
test('thắng, thua, hoà', () => {
  assert.equal(G.battle([u(PLAIN, 5, 5)], [u(PLAIN, 1, 1)], 1).winner, 0);
  assert.equal(G.battle([u(PLAIN, 1, 1)], [u(PLAIN, 5, 5)], 1).winner, 1);
  assert.equal(G.battle([u(PLAIN, 3, 3)], [u(PLAIN, 3, 3)], 1).winner, -1);
});
test('Bọ Ngựa hạ gục thì chém con kế tiếp', () => {
  const { log } = G.battle([u('bongua', 5, 9)], [u(PLAIN, 1, 2), u(PLAIN, 1, 9)], 1);
  const hit = log.find(e => e.t === 'dmg' && e.how === 'skill');
  assert.equal(hit.uid, 3); assert.equal(hit.n, 3);
});
test('Mối gục gọi 2 con, đội không quá 5', () => {
  assert.equal(G.battle([u('moi', 1, 1)], [u(PLAIN, 9, 30)], 1).log.filter(e => e.t === 'summon').length, 2);
  const full = [u('moi', 1, 1), ...Array(4).fill(0).map(() => u(PLAIN, 1, 1))];
  assert.equal(G.battle(full, [u(PLAIN, 9, 50)], 1).log.filter(e => e.t === 'summon').length, 1);
});
test('Kiến Chúa chỉ gọi tối đa 3 lần', () => {
  const { log } = G.battle([u(PLAIN, 1, 1), u(PLAIN, 1, 1), u('kienchua', 1, 1)], [u(PLAIN, 50, 50), u(PLAIN, 50, 50)], 1);
  assert.equal(log.filter(e => e.t === 'summon').length, 3);
});
test('trang bị: vỏ giảm 2, nọc thêm 3, kén hồi sinh', () => {
  const d = (a, b) => G.battle([a], [b], 1).log.find(e => e.t === 'dmg' && e.uid === 2).n;
  assert.equal(d(u(PLAIN, 5, 5), u(PLAIN, 1, 20, { perk: 'vo' })), 3);
  assert.equal(d(u(PLAIN, 5, 5, { perk: 'noc' }), u(PLAIN, 1, 20)), 8);
  assert.ok(G.battle([u(PLAIN, 1, 1, { perk: 'ken' })], [u(PLAIN, 5, 5)], 1).log.some(e => e.t === 'summon' && e.unit.id === 'nhong'));
});
test('gộp: +1/+1, 3 con lên cấp 2, 6 con lên cấp 3', () => {
  const r = fresh();
  stock(r, PLAIN); G.buyBug(r, 0, 0);
  for (let i = 1; i <= 5; i++) { stock(r, PLAIN); assert.equal(G.buyBug(r, 0, 0), true); assert.equal(r.team[0].lvl, i >= 5 ? 3 : i >= 2 ? 2 : 1); }
  assert.deepEqual([r.team[0].atk, r.team[0].hp], [7, 7]);
  assert.ok(r.shop.bugs.some(b => b.bonus), 'có quà lên cấp');
  stock(r, PLAIN); assert.equal(G.buyBug(r, 0, 0), true);
  assert.equal(r.team.filter(Boolean).length, 2, 'cấp 3 không gộp nữa');
});
test('kéo hai con giống nhau trong đội thì gộp, khác nhau thì đổi chỗ', () => {
  const r = fresh();
  r.team = [u(PLAIN, 2, 5), u(PLAIN, 4, 2), u('muoi', 3, 1), null, null];
  G.move(r, 0, 1); assert.deepEqual([r.team[0], r.team[1].atk, r.team[1].hp], [null, 5, 6]);
  G.move(r, 2, 1); assert.equal(r.team[1].id, 'muoi'); assert.equal(r.team[2].id, PLAIN);
});
test('mua, bán, đóng băng, hết vàng, đội đầy', () => {
  const r = G.newRun(5); stock(r, PLAIN, 'muoi', 'muoi');
  G.buyBug(r, 0, 2); assert.equal(r.gold, 7);
  G.sell(r, 2); assert.equal(r.gold, 9); // 1 + 1 của Rệp Vừng
  G.freeze(r, 'bugs', 0); const keep = r.shop.bugs[0].uid;
  G.reroll(r); assert.equal(r.shop.bugs[0].uid, keep); assert.equal(r.gold, 8);
  r.gold = 2; assert.equal(typeof G.buyBug(r, 0, 0), 'string');
  r.gold = 9; r.team = Array(5).fill(0).map(() => u('gian', 1, 1)); stock(r, 'muoi');
  assert.equal(typeof G.buyBug(r, 0, 0), 'string'); assert.equal(r.gold, 9);
});
test('đánh xoay vòng: con sống sót lùi về cuối', () => {
  CONFIG.rotate = true;
  try { assert.ok(G.battle([u(PLAIN, 1, 9), u(PLAIN, 1, 9)], [u(PLAIN, 1, 9)], 1).log.some(e => e.t === 'rotate')); }
  finally { CONFIG.rotate = false; }
});
test('chơi trọn 300 ván: luôn kết thúc, chỉ số hợp lệ, lưu được bằng JSON', () => {
  for (let s = 0; s < 300; s++) {
    let r = G.newRun(s * 7919), n = 0;
    while (!r.over) {
      G.botShop(r, 1); r = JSON.parse(JSON.stringify(r));
      assert.ok(r.gold >= 0);
      G.fight(r); assert.ok(++n < 150);
      for (const x of r.team) if (x) assert.ok(x.atk > 0 && x.hp > 0 && x.atk <= 50 && x.hp <= 50);
    }
  }
});
