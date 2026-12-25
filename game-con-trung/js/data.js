/* ============================================================
   NỘI DUNG GAME: Tony sửa file này là đủ, không cần đụng file khác.

   Thêm một con côn trùng = thêm một dòng vào BUGS:
     id     tên mã, không dấu, không trùng
     name   tên hiện trong game
     tier   1..6 (bậc mở dần theo lượt, xem CONFIG.tierTurns)
     atk/hp công / máu gốc
     art    hình vẽ (xem js/art.js), hoặc img:'img/ten-file.png' để dùng ảnh riêng (quay mặt sang PHẢI)
     skill  kỹ năng:
       when  LÚC NÀO   buy | sell | levelUp | startTurn | endTurn            (trong cửa hàng, giữ vĩnh viễn)
                       startBattle | beforeAttack | hurt | knockOut | faint
                       | friendFaint | friendSummon                          (trong trận, hết trận là mất)
                       (faint, hurt, friendFaint, friendSummon chỉ xảy ra trong trận)
       do    LÀM GÌ    buff (cộng atk/hp) | damage (gây dmg) | summon (gọi token) | gold (cho vàng) | perk (tặng trang bị)
       to    LÊN AI    self | ahead | behind | randomFriend | allFriends | subject (con vừa gây ra sự kiện)
                       | frontEnemy | lastEnemy | randomEnemy | allEnemies | strongEnemy | weakEnemy
       n     số mục tiêu (hoặc số con gọi ra), mặc định 1
       limit số lần tối đa mỗi trận (bỏ trống = không giới hạn)
       text  mô tả; {atk} {hp} {dmg} {gold} {n} {limit} tự thay bằng số
     Mọi con số viết một giá trị (3) hoặc theo cấp [cấp 1, cấp 2, cấp 3].
   ============================================================ */
globalThis.CONFIG = {
  title: 'Đại Chiến Bụi Cỏ',
  gold: 10, bugCost: 3, rerollCost: 1,
  lives: 5, winsToWin: 10,
  teamSize: 5, maxStat: 50,
  levelXp: [0, 2, 5],               // số lần gộp để lên cấp 1, 2, 3
  tierTurns: [1, 3, 5, 7, 9, 11],   // lượt mở bậc 1..6
  bugSlots: [[1, 3], [5, 4], [9, 5]],  // [từ lượt, số ô côn trùng]
  foodSlots: [[1, 1], [3, 2]],
  rotate: false,                    // true = đánh xong con đầu hàng lùi về cuối hàng (đánh xoay vòng)
  difficulty: { de: { name: 'Dễ', skill: .2 }, vua: { name: 'Vừa', skill: .6 }, kho: { name: 'Khó', skill: 1 } },
};

globalThis.BUGS = [
  // ---- Bậc 1
  { id: 'kien', name: 'Kiến Thợ', tier: 1, atk: 2, hp: 2, art: { kind: 'ant', c: '#c8553d' },
    skill: { when: 'buy', do: 'buff', to: 'randomFriend', atk: [1, 2, 3], hp: [1, 2, 3], text: 'Khi mua: 1 đồng đội ngẫu nhiên +{atk} công, +{hp} máu.' } },
  { id: 'muoi', name: 'Muỗi', tier: 1, atk: 3, hp: 1, art: { kind: 'fly', c: '#8a7ca8', nose: 1, thin: 1 },
    skill: { when: 'knockOut', do: 'buff', to: 'self', atk: [1, 2, 3], hp: [2, 4, 6], text: 'Hạ gục địch: hút máu, +{atk} công, +{hp} máu.' } },
  { id: 'saurom', name: 'Sâu Róm', tier: 1, atk: 1, hp: 4, art: { kind: 'worm', c: '#f2a93b', hair: 1 },
    skill: { when: 'hurt', do: 'damage', to: 'frontEnemy', dmg: [1, 2, 3], text: 'Bị thương: lông ngứa gây {dmg} sát thương cho địch đầu hàng.' } },
  { id: 'rep', name: 'Rệp Vừng', tier: 1, atk: 2, hp: 2, art: { kind: 'aphid', c: '#9ccb4a' },
    skill: { when: 'sell', do: 'gold', to: 'self', gold: [1, 2, 3], text: 'Khi bán: để lại mật ngọt, thêm {gold} vàng.' } },
  { id: 'borua', name: 'Bọ Rùa', tier: 1, atk: 1, hp: 3, art: { kind: 'beetle', c: '#e0403a', spots: 1 },
    skill: { when: 'faint', do: 'buff', to: 'behind', atk: [1, 2, 3], hp: [2, 4, 6], text: 'Khi gục: bạn ngay phía sau +{atk} công, +{hp} máu.' } },
  // ---- Bậc 2
  { id: 'domdom', name: 'Đom Đóm', tier: 2, atk: 2, hp: 3, art: { kind: 'beetle', c: '#5b4a6e', glow: 1 },
    skill: { when: 'startBattle', do: 'buff', to: 'ahead', n: 2, atk: [1, 2, 3], hp: [1, 2, 3], text: 'Đầu trận: soi đường, {n} bạn phía trước +{atk} công, +{hp} máu.' } },
  { id: 'moi', name: 'Mối', tier: 2, atk: 2, hp: 2, art: { kind: 'ant', c: '#e9c98f', jaw: 1 },
    skill: { when: 'faint', do: 'summon', to: 'self', token: 'moicon', n: 2, atk: [1, 2, 3], hp: [1, 2, 3], text: 'Khi gục: gọi {n} Mối Con {atk}/{hp}.' } },
  { id: 'chauchau', name: 'Châu Chấu', tier: 2, atk: 3, hp: 2, art: { kind: 'hopper', c: '#8fbf3f' },
    skill: { when: 'startBattle', do: 'damage', to: 'lastEnemy', dmg: [2, 4, 6], text: 'Đầu trận: nhảy qua đầu, đá địch cuối hàng {dmg} sát thương.' } },
  { id: 'demen', name: 'Dế Mèn', tier: 2, atk: 3, hp: 3, art: { kind: 'hopper', c: '#8a5a3c' },
    skill: { when: 'levelUp', do: 'buff', to: 'allFriends', atk: [1, 1, 2], hp: [1, 2, 3], text: 'Khi lên cấp: gáy vang, cả đội +{atk} công, +{hp} máu.' } },
  // ---- Bậc 3
  { id: 'ongmat', name: 'Ong Mật', tier: 3, atk: 2, hp: 3, art: { kind: 'fly', c: '#ffc02e', stripes: 1 },
    skill: { when: 'endTurn', do: 'buff', to: 'ahead', atk: [1, 2, 3], hp: [1, 2, 3], text: 'Cuối lượt: bạn ngay phía trước +{atk} công, +{hp} máu.' } },
  { id: 'bongua', name: 'Bọ Ngựa', tier: 3, atk: 5, hp: 3, art: { kind: 'mantis', c: '#7cc05a' },
    skill: { when: 'knockOut', do: 'damage', to: 'frontEnemy', dmg: [3, 6, 9], text: 'Hạ gục địch: chém luôn con kế tiếp {dmg} sát thương.' } },
  { id: 'boxit', name: 'Bọ Xít', tier: 3, atk: 2, hp: 5, art: { kind: 'beetle', c: '#6f8f3a', shield: 1 },
    skill: { when: 'faint', do: 'damage', to: 'allEnemies', dmg: [2, 4, 6], text: 'Khi gục: xả mùi, mọi địch chịu {dmg} sát thương.' } },
  { id: 'vesau', name: 'Ve Sầu', tier: 3, atk: 2, hp: 4, art: { kind: 'fly', c: '#5f9a8b', wide: 1 },
    skill: { when: 'startBattle', do: 'buff', to: 'allFriends', atk: [1, 2, 3], hp: 0, text: 'Đầu trận: kêu inh ỏi, cả đội +{atk} công.' } },
  // ---- Bậc 4
  { id: 'buom', name: 'Bướm', tier: 4, atk: 3, hp: 4, art: { kind: 'butterfly', c: '#ff7f50', c2: '#ffd25e' },
    skill: { when: 'endTurn', do: 'buff', to: 'randomFriend', n: 2, atk: [1, 2, 3], hp: [1, 2, 3], text: 'Cuối lượt: {n} bạn ngẫu nhiên +{atk} công, +{hp} máu.' } },
  { id: 'bapcay', name: 'Ong Bắp Cày', tier: 4, atk: 5, hp: 4, art: { kind: 'fly', c: '#f08a24', stripes: 1, sting: 1, angry: 1 },
    skill: { when: 'startBattle', do: 'damage', to: 'strongEnemy', dmg: [5, 10, 15], text: 'Đầu trận: chích địch nhiều máu nhất {dmg} sát thương.' } },
  { id: 'bohung', name: 'Bọ Hung', tier: 4, atk: 3, hp: 7, art: { kind: 'beetle', c: '#46587a', ball: 1 },
    skill: { when: 'hurt', do: 'buff', to: 'self', atk: [2, 4, 6], hp: 0, text: 'Bị thương: nổi quạu, +{atk} công.' } },
  { id: 'gian', name: 'Gián', tier: 4, atk: 4, hp: 4, art: { kind: 'beetle', c: '#9b5528', flat: 1 },
    skill: { when: 'faint', do: 'summon', to: 'self', token: 'giankhongdau', n: 1, atk: [4, 8, 12], hp: [3, 6, 9], text: 'Khi gục: sống tiếp dưới dạng Gián Lì {atk}/{hp}.' } },
  // ---- Bậc 5
  { id: 'chuonchuon', name: 'Chuồn Chuồn', tier: 5, atk: 6, hp: 4, art: { kind: 'dragonfly', c: '#2f9fc4' },
    skill: { when: 'startBattle', do: 'damage', to: 'randomEnemy', n: 2, dmg: [5, 10, 15], text: 'Đầu trận: bổ nhào vào {n} địch ngẫu nhiên, mỗi con {dmg} sát thương.' } },
  { id: 'ngai', name: 'Ngài Đêm', tier: 5, atk: 4, hp: 7, art: { kind: 'butterfly', c: '#8d7bb5', c2: '#e6d9ff' },
    skill: { when: 'friendFaint', do: 'buff', to: 'self', atk: [2, 4, 6], hp: [2, 4, 6], text: 'Khi đồng đội gục: +{atk} công, +{hp} máu.' } },
  { id: 'bosung', name: 'Bọ Sừng Hươu', tier: 5, atk: 7, hp: 6, art: { kind: 'beetle', c: '#7a3b32', stag: 1 },
    skill: { when: 'beforeAttack', do: 'buff', to: 'self', atk: [2, 4, 6], hp: [1, 2, 3], text: 'Trước khi đánh: siết sừng, +{atk} công, +{hp} máu.' } },
  { id: 'botho', name: 'Kiến Bảo Mẫu', tier: 5, atk: 4, hp: 6, art: { kind: 'ant', c: '#d9739a', bow: 1 },
    skill: { when: 'friendSummon', do: 'buff', to: 'subject', atk: [3, 6, 9], hp: [2, 4, 6], text: 'Khi có đồng đội được gọi ra: con đó +{atk} công, +{hp} máu.' } },
  // ---- Bậc 6
  { id: 'kienchua', name: 'Kiến Chúa', tier: 6, atk: 6, hp: 9, art: { kind: 'ant', c: '#8c2f39', crown: 1 },
    skill: { when: 'friendFaint', do: 'summon', to: 'self', token: 'kienlinh', n: 1, limit: 3, atk: [4, 8, 12], hp: [4, 8, 12], text: 'Khi đồng đội gục: gọi Kiến Lính {atk}/{hp} (tối đa {limit} lần mỗi trận).' } },
  { id: 'ongchua', name: 'Ong Chúa', tier: 6, atk: 6, hp: 8, art: { kind: 'fly', c: '#ffb01f', stripes: 1, crown: 1 },
    skill: { when: 'startBattle', do: 'buff', to: 'allFriends', atk: [3, 6, 9], hp: [3, 6, 9], text: 'Đầu trận: ra lệnh, cả đội +{atk} công, +{hp} máu.' } },
  { id: 'hercules', name: 'Bọ Hung Hercules', tier: 6, atk: 9, hp: 9, art: { kind: 'beetle', c: '#c59b2d', horn: 1 },
    skill: { when: 'startTurn', do: 'buff', to: 'self', atk: [2, 4, 6], hp: [2, 4, 6], text: 'Đầu lượt: tập tạ, +{atk} công, +{hp} máu.' } },
  { id: 'hoalan', name: 'Bọ Ngựa Hoa Lan', tier: 6, atk: 10, hp: 6, art: { kind: 'mantis', c: '#f49ac1' },
    skill: { when: 'beforeAttack', do: 'damage', to: 'weakEnemy', dmg: [6, 12, 18], text: 'Trước khi đánh: chém lén địch yếu máu nhất {dmg} sát thương.' } },
];

// Con chỉ xuất hiện khi được gọi ra trong trận
globalThis.TOKENS = [
  { id: 'moicon', name: 'Mối Con', art: { kind: 'worm', c: '#f3dcae' } },
  { id: 'giankhongdau', name: 'Gián Lì', art: { kind: 'beetle', c: '#6d4a35', flat: 1, angry: 1 } },
  { id: 'kienlinh', name: 'Kiến Lính', art: { kind: 'ant', c: '#a83a3a', jaw: 1 } },
  { id: 'nhong', name: 'Nhộng', art: { kind: 'aphid', c: '#f0e3c8' } },
];

// Trang bị: mỗi con chỉ mang một cái. Hiệu ứng nằm trong js/engine.js
globalThis.PERKS = {
  vo: { name: 'Vỏ Cứng', c: '#7a8b99', text: 'Giảm 2 sát thương mỗi lần bị đánh.' },
  noc: { name: 'Nọc Độc', c: '#8e44ad', text: 'Gây thêm 3 sát thương khi đánh.' },
  ken: { name: 'Kén Tơ', c: '#e8d9b5', text: 'Khi gục, nở lại thành Nhộng 1/1.' },
};

// do: buff | perk | xp.   to: one (chọn 1 con) hoặc random (tự chọn n con)
globalThis.FOODS = [
  { id: 'suong', name: 'Giọt Sương', tier: 1, cost: 3, art: 'drop', do: 'buff', to: 'one', atk: 1, hp: 1, text: '1 con +1 công, +1 máu.' },
  { id: 'hat', name: 'Hạt Cỏ', tier: 1, cost: 2, art: 'seed', do: 'buff', to: 'one', atk: 0, hp: 1, text: '1 con +1 máu.' },
  { id: 'vosen', name: 'Vỏ Ốc', tier: 2, cost: 3, art: 'shell', do: 'perk', to: 'one', perk: 'vo', text: 'Trang bị Vỏ Cứng: giảm 2 sát thương mỗi lần bị đánh.' },
  { id: 'phan', name: 'Phấn Hoa', tier: 3, cost: 3, art: 'flower', do: 'buff', to: 'random', n: 2, atk: 1, hp: 1, text: '2 con ngẫu nhiên +1 công, +1 máu.' },
  { id: 'dau', name: 'Quả Mọng', tier: 3, cost: 3, art: 'berry', do: 'buff', to: 'one', atk: 2, hp: 2, text: '1 con +2 công, +2 máu.' },
  { id: 'nam', name: 'Nấm Độc', tier: 4, cost: 3, art: 'mushroom', do: 'perk', to: 'one', perk: 'noc', text: 'Trang bị Nọc Độc: gây thêm 3 sát thương khi đánh.' },
  { id: 'to', name: 'Kén Tơ', tier: 5, cost: 3, art: 'cocoon', do: 'perk', to: 'one', perk: 'ken', text: 'Trang bị Kén Tơ: khi gục, nở lại thành Nhộng 1/1.' },
  { id: 'suaong', name: 'Sữa Ong Chúa', tier: 5, cost: 5, art: 'jar', do: 'xp', to: 'one', text: '1 con +1 kinh nghiệm, như được gộp thêm một lần.' },
  { id: 'mat', name: 'Tảng Mật', tier: 6, cost: 4, art: 'comb', do: 'buff', to: 'random', n: 3, atk: 2, hp: 2, text: '3 con ngẫu nhiên +2 công, +2 máu.' },
];

globalThis.RIVALS = ['Hội Ong Vỡ Tổ', 'Băng Gốc Mít', 'Đội Lá Khô', 'Phường Vườn Chuối', 'Nhóm Bụi Tre', 'Hội Đèn Đường', 'Xóm Chum Nước', 'Đội Góc Bếp', 'Băng Vỏ Cam', 'Hội Trưa Hè'];
