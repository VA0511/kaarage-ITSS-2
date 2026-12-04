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

## Giới hạn hiện tại

- S07 mới có giao diện form, chưa lưu / sửa / xoá; chưa có tải tài liệu.
- Tìm theo mô tả tiếng Việt dùng dữ liệu và bảng từ đồng nghĩa (`data/synonyms.js`); hỗ trợ không dấu và lỗi gõ đơn giản. Câu mô tả ngoài kho dữ liệu có thể không có kết quả; không gọi dịch vụ AI.
- Hình minh hoạ mới có cho 3 thuật ngữ.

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
    │   ├── synonyms.js           # Từ đồng nghĩa cho tìm theo mô tả
    │   └── personalFields.js     # Trường nhập cho từ cá nhân
    ├── services/           # Logic xử lý, không đụng tới DOM
    │   ├── termService.js        # Lưu từ, ghi nhanh
    │   ├── searchService.js      # Tìm theo từ khoá
    │   ├── descriptionSearch.js  # Tìm theo mô tả tiếng Việt
    │   ├── quizService.js        # Tạo bài tập từ các từ đã lưu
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

## Kiểm thử Task 1, 11, 13

Dùng Node.js 24, không cần cài thư viện:

```bash
node --test tests/phase2.test.mjs
node scripts/browser-phase2.mjs
```

Lệnh thứ hai tự mở server cục bộ và Chrome headless với hồ sơ tạm riêng, kiểm tra các luồng liên quan rồi đóng server/trình duyệt.
Mặc định dùng Chrome tại `C:/Program Files/Google/Chrome/Application/chrome.exe`.
Có thể đặt biến môi trường `CHROME_PATH` tới Chrome/Chromium trên máy khác.
Chrome cần quyền khởi chạy tiến trình con; trong môi trường sandbox có thể cần cho phép chạy lệnh này ngoài sandbox.

## Báo cáo hoàn thành ngày 05/12/2026

Tiếp tục phần code đang làm dở; giữ HTML/CSS/JavaScript thuần, cấu trúc màn hình/service và phong cách giao diện hiện tại.
Phạm vi kiểm tra là ba task dưới đây, không bao gồm kiểm thử tích hợp toàn bộ MVP của Task 8/16.
Các tỷ lệ ban đầu lấy từ báo cáo tiến độ được cung cấp, không phải số đo từ source code.

### Task 1 — IT用語データ・検索機能の改善

1. **Trước → sau:** 60% theo báo cáo → 100% trong phạm vi kho từ vựng MVP hiện tại.
2. **Hoàn thành:** Kho từ tăng từ 48 từ trong bản Git gốc lên 64 từ, phủ 6 môn học và toàn bộ 15 chủ đề đang khai báo. Cả 64 từ có kana, romaji, nghĩa Việt và phân loại hợp lệ. Tìm được bằng tiếng Nhật, kana, romaji, nghĩa Việt, tên phụ; hỗ trợ katakana/hiragana, chữ bán giác/toàn giác, khoảng trắng, dấu nối và các kiểu romaji phổ biến. Bộ lọc môn/chủ đề kết hợp với từ khóa; có thông báo và thao tác xóa bộ lọc khi không có kết quả.
3. **File tạo/chỉnh sửa:** `frontend/js/data/terms.js`, `frontend/js/utils/text.js`, `frontend/js/services/searchService.js`, `frontend/js/services/termService.js`, `frontend/js/screens/s02-lookup.js`. Kiểm thử dùng hai file chung bên dưới.
4. **Kiểm thử thực tế:** Đạt kiểm tra dữ liệu 64/64 từ, không trùng ID/tên, không thiếu phân loại; tìm lại từng từ bằng tên Nhật, kana, romaji, nghĩa Việt có/không dấu và tất cả aliases. Đạt các ca `ｶﾞﾒﾝｾﾝｲｽﾞ`, `シュキー`, `shu-kii`, `khoa chinh`; từ khóa rỗng/khoảng trắng trả toàn bộ kho; dấu câu/chuỗi không tồn tại trả rỗng. Bộ lọc môn và chủ đề được kiểm tra cả ở service và trên Chrome. P95 tìm theo từ khóa: **0,14 ms** trong 100 lượt chạy service với 64 từ.
5. **Lỗi phát sinh → nguyên nhân → xử lý:** `mạng` từng trả cả `mảng` do tự bỏ dấu khi lượt tìm giữ dấu không có kết quả. Đã giữ dấu được nhập rõ ràng và tìm cả mô tả ngắn, đồng thời giữ khả năng tìm không dấu. Alias cách đọc kiểm thử hồi quy bị thiếu `り`; đã sửa thành `りぐれっしょんてすと` và thêm romaji tương ứng.
6. **Vấn đề cũ:** Thiếu cách đọc/kết quả theo cách đọc chưa đầy đủ đã được xử lý trong kho 64 từ; toàn bộ cách đọc và tên phụ đều tìm lại được trong kiểm thử.
7. **Còn lại:** Không có yêu cầu còn mở trong phạm vi Task 1. Kho 64 từ là dữ liệu MVP, không đại diện cho toàn bộ thuật ngữ IT.
8. **Tiến độ cuối:** **100%**; các ca kiểm tra liên quan đều đạt.

### Task 11 — 単語保存・復習機能の改善

1. **Trước → sau:** 60% theo báo cáo → 100%.
2. **Hoàn thành:** Lưu/bỏ lưu và danh sách theo thứ tự lưu gần nhất; tìm trong từ đã lưu, lọc môn, ẩn/hiện nghĩa, hoàn tác bỏ lưu. Dữ liệu tồn tại sau tải lại trang và cập nhật giữa các tab. Flashcard có lật thẻ, đổi mặt Nhật/Việt, trước/tiếp, xáo trộn, khôi phục thứ tự và học lại. Bài tập gồm chọn nghĩa Việt, chọn thuật ngữ Nhật, chọn cách đọc và đọc giải thích Nhật, kèm chế độ trộn. Câu hỏi dựa trên từ đã lưu; đáp án nhiễu ưu tiên từ đã lưu rồi cùng môn trong kho. Có phản hồi đúng/sai, đáp án đúng, điểm tổng và làm lại câu sai. Yêu cầu tối thiểu 4 từ có nghĩa; ghi nhanh không được dùng làm câu hỏi. Có thông báo khi chưa lưu/thiếu từ hoặc không có từ phù hợp với dạng bài.
3. **File tạo/chỉnh sửa:** `frontend/js/services/quizService.js` (mới), `frontend/js/ui/quizView.js` (mới), `frontend/js/services/termService.js`, `frontend/js/screens/s03-review.js`, `frontend/js/screens/s01-home.js`, `frontend/js/core/state.js`, `frontend/js/core/router.js`, `frontend/js/main.js`, `frontend/css/base.css`, `frontend/css/screens.css`. Kiểm thử dùng hai file chung bên dưới.
4. **Kiểm thử thực tế:** Chrome xác nhận lưu → tải lại → xem danh sách → Flashcard → bỏ lưu → hoàn tác → bỏ lưu → tải lại. Đạt tìm/ẩn/hiện nghĩa, lật/đảo mặt, xáo trộn, nút đầu/cuối và học lại bộ thẻ. Cả 5 chế độ bài tập chạy trọn bài với một câu sai và ba câu đúng: điểm **3/4**; trả lời lần hai không thay đổi đáp án đã chốt; làm lại câu sai đạt **1/1**. Đạt trạng thái 0 từ, dưới 4 từ, toàn từ katakana không phù hợp bài cách đọc, cập nhật/xóa localStorage từ tab thứ hai. Kiểm thử logic tạo **100 bộ đề / 1.000 câu hỏi**, mỗi câu có 4 phương án khác nhau và đúng một đáp án.
5. **Lỗi phát sinh → nguyên nhân → xử lý:** Bản ghi ghi nhanh hỏng trong localStorage từng gây lỗi đọc thuộc tính `id`; đã lọc bản ghi không hợp lệ trước khi dùng. Xóa dữ liệu từ tab khác từng giữ bộ từ cũ do dùng trạng thái hiện tại làm fallback; đã đọc lại dữ liệu với cùng mặc định như tải lại trang và cập nhật màn hình đang mở.
6. **Vấn đề cũ:** Bài tập ôn luyện chưa hoàn thiện đã được bổ sung đủ bốn dạng, chấm điểm/phản hồi và các trạng thái thiếu dữ liệu; kiểm tra thành công trên trình duyệt.
7. **Còn lại:** Không có yêu cầu còn mở trong Task 11. Dữ liệu vẫn lưu cục bộ bằng localStorage như kiến trúc hiện tại; trình duyệt phải cho phép lưu trữ để dữ liệu tồn tại sau tải lại.
8. **Tiến độ cuối:** **100%**; các ca kiểm tra liên quan đều đạt.

### Task 13 — 簡単な日本語・ベトナム語説明検索の改善

1. **Trước → sau:** 40% theo báo cáo → 100% trong phạm vi tìm kiếm mô tả bằng dữ liệu cục bộ của MVP.
2. **Hoàn thành:** Cả 64 từ có giải thích Nhật đơn giản, ví dụ đời thường Nhật/Việt, mô tả Việt và từ khóa bổ trợ. Tìm theo mô tả dùng cụm đồng nghĩa, chuẩn hóa dấu, xử lý một ký tự gõ sai/thừa/thiếu/đảo chỗ và một số ký tự Telex còn sót. Xếp hạng theo độ bao phủ ý, độ hiếm từ, độ tin cậy trường dữ liệu, cụm đứng cạnh nhau và mô tả trùng khớp. Kết quả gần đúng có nhãn; không phù hợp thì hiển thị hướng dẫn thay mô tả. Áp dụng đồng thời bộ lọc môn/chủ đề.
3. **File tạo/chỉnh sửa:** `frontend/js/data/synonyms.js` (mới), `frontend/js/services/descriptionSearch.js` (mới), `frontend/js/data/terms.js`, `frontend/js/utils/text.js`, `frontend/js/services/termService.js`, `frontend/js/screens/s02-lookup.js`. Kiểm thử dùng hai file chung bên dưới.
4. **Kiểm thử thực tế:** **31 cách diễn đạt** đạt kết quả mong đợi ở vị trí đầu, gồm có dấu/không dấu/đồng nghĩa/lỗi gõ. Ví dụ `ham tu goi lai chihn no` → Đệ quy; `chia tai cho nhieu server` → Cân bằng tải; `chan hacker xam nhap` → Tường lửa; `mượn ổ cứng làm ram` → Bộ nhớ ảo. **192 ca** từ mô tả đầy đủ có dấu/không dấu và mô tả ngắn của 64 từ đều xếp đúng thuật ngữ lên đầu. Đạt từ khóa rỗng, toàn từ đệm, chuỗi vô nghĩa, mô tả ngoài IT và đầu vào quá dài. Chrome kiểm tra mở chi tiết có giải thích/ví dụ, kết hợp bộ lọc, tìm trên viewport mobile 390 × 844 không tràn ngang. P95 tìm mô tả ở service: **2,05 ms** / 100 lượt; trên Chrome, nhập mô tả + cập nhật DOM/bố cục: **7 ms**, tối đa **9 ms** / 40 lượt.
5. **Lỗi phát sinh → nguyên nhân → xử lý:** Một mô tả khóa công khai từng xếp Giải mã lên trước vì dùng chung các từ `khóa`, `mã hóa`; đã cộng độ ưu tiên khi cả mô tả khớp một trường dữ liệu chính. Cụm diễn đạt khôi phục dữ liệu đã mã hóa từng xếp Mã hóa lên trước; đã bổ sung cụm đồng nghĩa giải mã. Mô tả chặn hacker thiếu trong dữ liệu Tường lửa; đã bổ sung từ khóa tương ứng.
6. **Vấn đề cũ:** Nhiều cách diễn đạt Việt và từ đồng nghĩa trước đây không được xử lý đầy đủ đã được bổ sung và kiểm tra bằng các ca nêu trên; cả có dấu, không dấu và lỗi gõ đơn giản hoạt động.
7. **Còn lại:** Không có yêu cầu còn mở trong phạm vi Task 13. Tìm kiếm dựa trên dữ liệu và luật; mô tả không chứa ý liên quan đến kho có thể không có kết quả. Không dùng AI/API trả phí.
8. **Tiến độ cuối:** **100%**; các ca kiểm tra liên quan đều đạt.

### Bằng chứng kiểm tra chung

- `tests/phase2.test.mjs` (mới): **13/13 nhóm đạt**, gồm dữ liệu, logic tìm kiếm, bộ lọc, tạo đề, lưu trữ, tải lại module và đo thời gian.
- `scripts/browser-phase2.mjs` (mới): **93/93 kiểm tra đạt** trên Chrome headless, không ghi nhận lỗi JavaScript của ứng dụng.
- Toàn bộ JavaScript trong `frontend/js` vượt qua `node --check`; `git diff --check` không có lỗi khoảng trắng.
- Số đo tốc độ là kết quả chạy cục bộ trên máy kiểm thử với 64 từ, không phải cam kết hiệu năng trên mọi thiết bị.
- Chrome không khởi động được trong sandbox do tiến trình GPU bị chặn; đã chạy kiểm thử với quyền ngoài sandbox. Ứng dụng không cần thêm thư viện hay dịch vụ.
- `README.md` được cập nhật để lưu báo cáo và cách chạy lại kiểm thử.
