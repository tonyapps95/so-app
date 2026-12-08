# Sổ App của Tony

Blog dạng cuốn sổ nhật ký. Trang đầu, mục Ứng dụng và trang Về Tony công khai; **toàn bộ Nhật ký là riêng tư**, chỉ người Tony mời (bằng email) mới đọc được.

Chạy trên **Cloudflare Pages** (miễn phí), khoá nhật ký bằng **Cloudflare Access** (miễn phí tới 50 người), code nằm trong repo GitHub **Private**.

| Địa chỉ | Dùng để | Ai xem được |
|---|---|---|
| `/` | Trang đầu, những app trên bàn | Mọi người |
| `/ung-dung/` | Tất cả app | Mọi người |
| `/ve-tony/` | Giới thiệu | Mọi người |
| `/nhat-ky/` | Nhật ký, ảnh trong nhật ký, RSS | **Chỉ email được mời** |
| `/admin/` | Trang quản trị | Ai có token GitHub |
| `/admin/voice/` | Viết bằng giọng nói | Ai có token GitHub |

## Cài đặt (làm một lần, theo đúng thứ tự)

### Bước 1: Chuyển repo sang Private
1. Vào `github.com/tonyapps95/so-app` → **Settings** → kéo xuống **Danger Zone** → **Change visibility** → **Make private**.
2. GitHub Pages của repo sẽ tự tắt. Blog chuyển sang Cloudflare ở bước 2.

### Bước 2: Đưa blog lên Cloudflare Pages
1. Tạo tài khoản miễn phí ở `dash.cloudflare.com`.
2. **Workers & Pages** → **Create** → tab **Pages** → **Connect to Git** → cho Cloudflare truy cập GitHub, chọn repo `so-app`.
3. Đặt:
   - **Project name:** ví dụ `so-app-tony` (địa chỉ blog sẽ là `so-app-tony.pages.dev`)
   - **Production branch:** `main`
   - **Framework preset:** Jekyll
   - **Build command:** `bundle exec jekyll build`
   - **Build output directory:** `_site`
4. **Save and Deploy**. Vài phút sau blog chạy ở `https://so-app-tony.pages.dev`.

> Từ bước 2 đến hết bước 3, nhật ký đang mở. **Chưa viết gì riêng tư cho tới khi xong bước 3.**

### Bước 3: Khoá phần Nhật ký bằng email
1. Trong Cloudflare, mở **Zero Trust**. Lần đầu sẽ phải đặt tên nhóm (team name) và chọn gói **Free**. Cloudflare có thể đòi nhập thẻ dù gói 0 đồng.
2. **Access** → **Applications** → **Add an application** → **Self-hosted**.
3. Điền:
   - **Application name:** `Nhật ký Tony`
   - **Session duration:** ví dụ 1 tháng (đỡ phải đăng nhập lại hoài)
   - **Domain / hostname:** `so-app-tony.pages.dev`, **path:** `nhat-ky`
4. Thêm **Policy**: Action **Allow**, **Include → Emails** → nhập email của Tony trước, rồi email những người được đọc.
5. Đăng nhập bằng **One-time PIN** (mặc định): người đọc nhập email, nhận mã 6 số qua email.
6. Thử lại bằng cửa sổ ẩn danh: mở `/nhat-ky/` phải thấy trang Cloudflare hỏi email.

Muốn mời thêm hay bỏ ai: sửa danh sách email trong Policy ở bước 4.

### Bước 4: Token để viết bài
GitHub → ảnh đại diện → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**:
- **Repository access:** Only select repositories → `so-app`
- **Permissions → Contents:** Read and write
- Hạn dùng tối đa 1 năm. Token cũ (nếu đã tạo) vẫn dùng được.

## Viết bài hằng ngày
- **Gõ chữ:** `/admin/` → *Sign In Using Access Token* → dán token. Mục *Nhật ký → New*.
- **Bằng giọng nói:** `/admin/voice/` bằng Chrome.
  - Chưa biết nói gì thì xem câu hỏi gợi ý trên trang giấy, bấm *Câu khác* để đổi câu, *Trả lời câu này* để lấy câu đó làm tiêu đề.
  - Nói “dấu phẩy”, “dấu chấm”, “chấm hỏi”, “xuống dòng” để thêm dấu câu.
  - Dùng xong trên máy lạ: mở mảnh giấy *Kết nối với GitHub* → **Đăng xuất trên máy này**.
- **Bản nháp:** tick *Lưu dạng nháp*, hoặc tắt *Hiện trên blog* trong admin. Repo đã Private nên bản nháp không ai đọc được.
- **Ảnh trong nhật ký** được lưu ở `/nhat-ky/anh/` nên cũng bị khoá. Ảnh icon app ở `/assets/uploads/` thì công khai.

## Khi mua tên miền riêng
Cloudflare Pages → project → **Custom domains** → thêm tên miền. Sau đó vào Access, sửa application ở bước 3, thêm hostname mới với path `nhat-ky`.
