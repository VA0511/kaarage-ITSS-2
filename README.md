# Kotoba IT — MVP Phase 2

Tra cứu thuật ngữ IT tiếng Nhật, ôn tập từ đã lưu, dùng mẫu câu giao tiếp và gợi ý cách diễn đạt đơn giản cho sinh viên.
HTML, CSS, JavaScript thuần (ES modules), chưa có backend.

## Lấy code

```bash
# Lần đầu
git clone https://github.com/VA0511/kaarage-ITSS-2.git
cd kaarage-ITSS-2

# Đã clone rồi, cập nhật code mới
git checkout main
git pull origin main
```

Không cần cài thư viện hay build.

## Chạy thử

ES modules không chạy khi mở trực tiếp `index.html` bằng `file://`, cần một web server tĩnh.
Chạy một trong các lệnh sau ở thư mục gốc của repo:

```bash
# Cách 1: Node (lần đầu npx sẽ tải gói serve; --yes để khỏi hỏi)
npx --yes serve frontend -l 3000

# Cách 2: Python (trên Windows có thể dùng `py` thay cho `python`)
python -m http.server 3000 --directory frontend

# Cách 3: Docker
docker build -t karaage . && docker run -p 3000:80 karaage
```

Mở http://localhost:3000 (dừng server bằng `Ctrl + C`).

## Sơ đồ chuyển màn hình

Thanh điều hướng trên đầu trang mở được S01, S02, S03, S04 và S06 từ mọi màn hình.
Ngoài ra:

| Từ | Thao tác | Đến |
|---|---|---|
| S01 Trang chủ | Thêm từ cá nhân | S07 Thêm từ |
| S01 Trang chủ | Bấm vào từ lưu gần đây | S08 Chi tiết |
| S02 Tra cứu | Bấm vào thuật ngữ | S08 Chi tiết |
| S02 Tra cứu | Thêm từ cá nhân | S07 |
| S03 Ôn tập | Bấm vào thuật ngữ / Xem chi tiết | S08 |
| S08 Chi tiết | Quay lại | S01, S02 hoặc S03 (nơi đã mở) |
| S04 Diễn đạt | Nhấn Xem gợi ý | S05 Gợi ý |
| S05 Gợi ý | Nhấn Thử lại | S04 |

Bảng này được khai báo duy nhất ở `frontend/js/core/routes.js`; router từ chối mọi chuyển màn hình khác.

## Chưa hoàn thiện ở Phase 2

- S07 mới có giao diện form, chưa lưu / sửa / xoá; chưa có tải tài liệu.
- Tìm theo mô tả tiếng Việt là bản đầu tiên (khớp từ, chưa có từ đồng nghĩa).
- Hình minh hoạ mới có cho 3 thuật ngữ. Chưa có bài tập ôn luyện.

## Cấu trúc

```
frontend/
├── index.html              # Khung trang: header + điều hướng, #app, toast
├── images/                 # Hình minh hoạ thuật ngữ (SVG)
├── css/
│   ├── base.css            # Biến màu/font, reset, layout
│   ├── components.css      # Nút, input, chip, card, toast…
│   └── screens.css         # Bố cục riêng của từng màn hình
└── js/
    ├── main.js             # Gắn các màn hình và khởi động router
    ├── core/
    │   ├── routes.js       # Sơ đồ chuyển màn hình S01–S08
    │   ├── router.js       # Điều hướng theo data-nav, chặn cạnh không hợp lệ
    │   └── state.js        # Trạng thái UI dùng chung giữa các màn hình
    ├── data/               # Dữ liệu tĩnh (thay bằng API khi có backend)
    │   ├── terms.js
    │   ├── lessons.js
    │   ├── concepts.js
    │   ├── situations.js
    │   ├── phrases.js            # Mẫu câu giao tiếp
    │   └── personalFields.js     # Trường nhập cho từ cá nhân
    ├── services/           # Logic xử lý, không đụng tới DOM
    │   ├── termService.js        # Lưu từ, ghi nhanh
    │   ├── searchService.js      # Tìm theo từ khoá và theo mô tả
    │   ├── phraseService.js      # Mẫu câu và bản chỉnh sửa
    │   ├── suggestionService.js  # Tạo gợi ý diễn đạt
    │   └── storage.js            # localStorage
    ├── screens/            # Giao diện + sự kiện của từng màn hình
    │   ├── s01-home.js
    │   ├── s02-lookup.js
    │   ├── s03-review.js
    │   ├── s04-express.js
    │   ├── s05-suggest.js
    │   ├── s06-phrases.js
    │   ├── s07-add.js
    │   └── s08-detail.js
    ├── ui/                 # Icon, toast, clipboard, markup dùng chung
    └── utils/              # Hàm tiện ích (escape HTML, chuẩn hoá chuỗi)
```

Mỗi màn hình export `{ id, mount(root), onEnter() }`: `mount` dựng giao diện một lần,
`onEnter` vẽ lại dữ liệu mỗi khi vào màn hình.

## Thêm backend sau này

Tạo thư mục `backend/` cạnh `frontend/`. Phía frontend, thay đổi chủ yếu nằm ở lớp `services/`
(ví dụ `termService.searchTerms` gọi `fetch('/api/terms')` thay vì đọc `data/`);
các màn hình chỉ cần `await` kết quả trả về.
