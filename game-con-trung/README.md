# Đại Chiến Bụi Cỏ (tên tạm)

Game auto battler côn trùng: mua, gộp, xếp đội hình, rồi hai đội tự đánh. Thắng 10 trận là vô địch, hết 5 mạng là thua.

## Chơi
- **Nhanh nhất:** mở `index.html` bằng trình duyệt trên máy tính.
- **Bản desktop:** cài [Node.js](https://nodejs.org), mở terminal trong thư mục này, chạy `npm install` rồi `npm start`.
- **Đóng gói file .exe:** `npm run build:win`, file nằm trong `dist/`. Bản Mac: `npm run build:mac` (phải chạy trên máy Mac).

Phím tắt: `R` đổi hàng, `F` giữ món đang chọn, `S` bán con đang chọn, `Enter` ra trận, `Space` dừng trận, `F11` toàn màn hình (bản desktop).

## Sửa nội dung
Tất cả nằm trong **`js/data.js`**, đầu file có hướng dẫn từng ô:

| Muốn sửa | Tìm |
|---|---|
| Tên game, vàng, mạng, số trận cần thắng, độ khó | `CONFIG` |
| Côn trùng, chỉ số, kỹ năng | `BUGS` |
| Con được gọi ra trong trận | `TOKENS` |
| Đồ ăn | `FOODS` |
| Trang bị (tên, mô tả) | `PERKS` |
| Tên đội đối thủ | `RIVALS` |

**Đánh xoay vòng:** đặt `rotate: true` trong `CONFIG` thì con đầu hàng đánh xong lùi về cuối hàng. Mặc định tắt: con đầu hàng đánh tới khi gục.

**Dùng hình riêng:** bỏ ảnh PNG nền trong suốt, mặt quay sang phải vào thư mục `img/`, rồi thêm `img: 'img/ten.png'` vào con đó.

Sửa xong chạy `npm test` để bắt lỗi gõ nhầm.

## Các file
- `js/data.js` nội dung
- `js/engine.js` luật chơi, trận đấu, đối thủ máy
- `js/art.js` hình vẽ
- `js/ui.js`, `css/style.css` giao diện
- `desktop/main.js` cửa sổ desktop (Electron)

Font Baloo 2 dùng giấy phép OFL (`fonts/OFL.txt`).
