# Sổ App của Tony

Blog nhật ký về những app nhỏ, chạy miễn phí trên GitHub Pages, có trang quản trị và trang viết bằng giọng nói.

| Địa chỉ | Dùng để |
|---|---|
| `/` | Trang chủ: bài mới nhất, mục lục app, các bài gần đây |
| `/nhat-ky/` | Tất cả bài viết, theo năm |
| `/ung-dung/` | Tất cả app |
| `/ve-tony/` | Trang giới thiệu |
| `/admin/` | **Trang quản trị**: viết bài, sửa app, đổi tên blog, màu, câu nói… |
| `/admin/voice/` | **Viết bằng giọng nói**: nói tiếng Việt, chữ tự hiện ra, bấm Đăng bài |

## Đưa blog lên mạng (làm một lần)

1. **Tài khoản GitHub.** Tên tài khoản sẽ nằm trong địa chỉ blog (`ten-tai-khoan.github.io`), nên đặt tên không lộ tên thật, ví dụ `tonyapps`.
   Vào *Settings → Emails*, bật **Keep my email addresses private** để email thật không hiện trong lịch sử sửa bài.
2. **Tạo repo** tên `so-app` (hoặc tên tuỳ thích), chọn **Public**. Đưa toàn bộ thư mục này lên repo.
3. **Bật GitHub Pages:** repo → *Settings → Pages* → *Source: Deploy from a branch* → nhánh `main`, thư mục `/ (root)` → *Save*.
   Khoảng 1–2 phút sau blog có ở `https://ten-tai-khoan.github.io/so-app/`.
4. **Sửa một dòng** trong `admin/config.yml`: đổi `repo: TEN-TAI-KHOAN/TEN-REPO` thành `repo: ten-tai-khoan/so-app`.
5. **Tạo token để đăng nhập trang quản trị:** GitHub → ảnh đại diện → *Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token*.
   - *Repository access:* Only select repositories → chọn repo blog.
   - *Permissions → Repository permissions → Contents:* **Read and write**.
   - Hạn dùng: tối đa 1 năm, hết hạn thì tạo cái mới.
   Copy token (bắt đầu bằng `github_pat_`), cất ở chỗ an toàn, không gửi cho ai.

## Viết bài hằng ngày

- **Gõ chữ:** vào `/admin/` → *Sign In Using Access Token* → dán token. Chọn *Nhật ký → New* để viết. Bấm *Save* là bài lên blog sau 1–2 phút.
- **Bằng giọng nói:** vào `/admin/voice/` bằng **Chrome** (điện thoại Android hoặc máy tính).
  - Lần đầu, mở mục *Kết nối với GitHub*, dán token, bấm *Lưu kết nối*. Nếu đã đăng nhập `/admin/` trên cùng máy thì trang tự dùng lại.
  - Bấm nút mic và nói. Nói “dấu phẩy”, “dấu chấm”, “chấm hỏi”, “xuống dòng” để thêm dấu câu.
  - Bấm *Sửa dấu câu, viết hoa* để làm gọn, sửa tay chỗ sai, rồi *Đăng bài*. Muốn đọc lại trước thì tick *Lưu dạng nháp*.
  - Trên điện thoại: mở trang trong Chrome → menu ⋮ → *Thêm vào màn hình chính* để có nút như một app.
  - iPhone/Safari không ổn định với nhận giọng nói: bấm vào ô Nội dung rồi dùng nút micro trên bàn phím.
- **Sửa app, tên blog, màu, câu nói, trang Về Tony:** trong `/admin/`, mục *Ứng dụng* và *Cài đặt blog*.

## Lưu ý

- Repo Public nghĩa là ai cũng đọc được các file, **kể cả bài nháp**. Đừng để điều riêng tư trong bản nháp.
- Ảnh tải lên nằm trong `assets/uploads/`.
- Khi mua tên miền: repo → *Settings → Pages → Custom domain*, rồi trỏ DNS theo hướng dẫn của GitHub.
