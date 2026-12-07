# Quy tắc làm việc — Giáo vụ Khoa CNTT (Trường TC Kinh tế - Kỹ thuật số 2, Đồng Nai)

Workspace này dùng để lập, kiểm định, xuất Excel và vận hành Web App **Kế hoạch Giảng dạy (KHGV) Khoa Công nghệ Thông tin** (`khgv-web`). Mọi yêu cầu lập KHGV mới, rà soát, xếp phòng, điều chỉnh giáo viên, xuất Excel hoặc cập nhật web PHẢI tuân thủ tuyệt đối các quy tắc cứng dưới đây và kích hoạt skill `lap-khgv-cntt` (`.agents/skills/lap-khgv-cntt/SKILL.md`).

---

## 1. An toàn tệp gốc & cấu trúc thư mục
- **TUYỆT ĐỐI KHÔNG chỉnh sửa hay ghi đè** các tệp gốc trong `APP_KHGV\` và `TIẾN ĐỘ+KHGV\`.
- Mọi tệp đầu ra (`.xlsx`, `.json`) lưu vào `output\`.
- Ứng dụng web nằm tại `khgv-web\`:
  - Dữ liệu mặc định: `khgv-web\src\data\initialData.json` (HK1) và `khgv-web\src\data\hk2Data.json` (HK2).
  - Sau khi cập nhật `initialData.json` hoặc `hk2Data.json`, nhớ tăng phiên bản key trong `STORAGE_KEY_MAP` ở `khgv-web\src\App.jsx` rồi chạy `npm run build` để trình duyệt tự nạp bản mới.
- Tham chiếu chi tiết đầy đủ: `KHGV_AI_RULESET_AND_KNOWLEDGE.md` và `khgv_knowledge_base.json`.

---

## 2. Quy tắc cứng 10 phòng chuẩn & phân loại `TH` / `LT`
- **CHỈ sử dụng đúng 10 phòng trong `APP_KHGV\DS PHÒNG.txt`** (cấm tuyệt đối bịa phòng cũ/ảo như `4.10`, `4.15`, `304..405`, `413`):
  - **6 phòng Thực hành (`TH`)**: `3.4`, `3.5`, `3.6`, `3.7`, `4.5`, `2.6` (~25–30 máy).
  - **4 phòng Lý thuyết (`LT`)**: `4.4`, `3.8`, `3.9`, `tuyển sinh` (~35–45 chỗ; ưu tiên `4.4, 3.8, 3.9` trước, để dành `tuyển sinh` khi cao điểm).
- **TÁCH CỨNG `(TH)` vs `(LT)` — KHÔNG NGOẠI LỆ:**
  - **CHỈ** các môn có đuôi `(LT)` mới được xếp vào 4 phòng `LT`: *Phân tích thiết kế HTTT (LT)*, *Phần cứng máy tính (LT)*, *Kỹ năng làm việc nhóm (LT)*, *Nguyên lý hệ điều hành (LT)*, *Cấu trúc máy tính (LT)*, *An toàn vệ sinh công nghiệp (LT)*, *An toàn mạng (LT)*.
  - **TẤT CẢ các môn chuyên môn & tin học còn lại** — bao gồm **Cơ sở dữ liệu (TH)**, **Lắp ráp và cài đặt máy tính (TH)**, **CTDL và giải thuật (TH)**, **Kỹ thuật lập trình (TH)**, các môn Lập trình, Mạng, SQL, Tin học căn bản, Tin học MOS... — **BẮT BUỘC gắn hậu tố `(TH)` ở cuối tên môn và CHỈ XẾP trong 6 phòng máy `TH`**. Không được đẩy môn `(TH)` sang phòng `LT` để giải tỏa kẹt phòng.
  - Môn `Thực tập tốt nghiệp / Thực tập sản xuất` để `roomType: "NONE"`, `room: ""`. Môn `Anh văn chuyên ngành` chuyển Khoa Văn hóa để `roomType: "NONE"`, `status: "transfer"`, `batchId: "chuyen-khoa"`.

---

## 3. Chương trình đào tạo, lịch học theo khóa & tách nhóm
- **Đúng CTĐT từng khóa:**
  - **K24, K25** học theo `PP CTDT KHOA CNTT K2022` (6 học kỳ chuyên môn).
  - **K26 trở đi** học theo `PP CTDT KHOA CNTT K2026` (chuyên môn gói gọn trong HK1..HK4; HK5..HK6 chỉ học Văn hóa 12).
  - Cảnh giác lỗi quán tính trong file phân công cũ (tiêu đề năm cũ, nhầm môn K2022 cho K26).
- **Tách nhóm thực hành:** Lớp có sĩ số `> 32` học sinh bắt buộc tách 2 nhóm (`group: 1`, `group: 2`).
- **Quy ước 1 buổi = `4G`**, làm tròn tuần chuẩn Khoa (`rem = totalHours % hoursPerWeek`):
  - `rem === 0` → `totalHours / hoursPerWeek` tuần.
  - `rem >= 4` (hoặc `hoursPerWeek <= 4 && rem >= 3`) → làm tròn lên (`ceil`).
  - `rem === 1` → giữ `floor` (gộp buổi cuối 5 tiết).
  - `rem === 2 || rem === 3` (khi `hpw >= 8`) → giữ `floor` (phần dư bù/gộp theo quy ước Khoa).
- **Khung ngày học theo Tiến độ đào tạo (TĐĐT):**
  - Năm 1 (`K26`): HK1 học `T2–3`; HK2 trước tuần `TVH` học `T2–3 & S4` (tối đa `20G/tuần`), sau `TVH` học cả tuần `T2–T7` (khóa cứng các tuần `GDQP`).
  - Năm 2 (`K25`): học `T5–6–7` (tối đa `24G/tuần`), né tuần `TVH`.
  - Năm 3 (`K24`): học `T2–3–4` (tối đa `24G/tuần`), `TTTN` 6 tuần né tuần `TVH` & `Thi TN THPT`.
- **Nghỉ lễ & Tuần thi:** Luôn tách `segments` rõ 2 chặng né tuần nghỉ Tết / tuần `TVH` (không chạy thanh Gantt xuyên qua tuần khóa) và tính bù đủ số giờ mất do ngày lễ cố định (`dayOffs`: Giỗ Tổ 10/3 ÂL, 30/04, 01/05, 02/09, 01/01...).

---

## 4. Định mức giờ chuẩn, NCKH, vượt giờ & GV Thực dạy
- **GV Cơ hữu:** `standardHours: 216` (`432G/năm`), nghĩa vụ NCKH `96G/năm` (`48G/HK`). Nếu GV không thực hiện NCKH thì phải dạy bù → `convertedStandardHours: 264` (`528G/năm`).
- **Trần vượt giờ cả năm (luật cứng):** `overtime_HK1 + overtime_HK2 <= 200G` (mặc định `<= 100G/HK`, nếu HK1 vượt `X` giờ thì HK2 tối đa vượt `200 - X` giờ).
- **Định mức nhiệm vụ khác (`duties`):**
  - `chu_nhiem`: **`67.5G`/lớp/HK** (từ 2026–2027 trở đi).
  - `chuc_vu`: Trưởng khoa CNTT (`Lê Quang Ái`) = **`65G/HK`**.
  - `thuc_tap_dn`: **`48G`** (mỗi GV cơ hữu hưởng **1 lần/năm học**; ai đã đi HK1 thì HK2 = `0G`).
  - Lãnh đạo trường: Hiệu trưởng (`Nguyễn Thanh Phong`) `17.5G/HK`; Trưởng phòng ĐT (`Lương Xuân Quang`) `30G/HK`.
- **Chống trùng lịch theo GV THỰC DẠY (`realTeacherId`):** Khi kiểm tra trùng lịch và tải tuần (`<= 40G/tuần`, khuyến nghị `<= 32G/tuần`), BẮT BUỘC gộp lịch của GV Cơ hữu với GV Đứng tên hợp đồng (`Nguyễn Cao Thông → Lê Quang Ái`, `Võ Triệu Bảo → Trần Đào Minh Hải`, `Đỗ Văn Thiện → Bùi Đức Tuấn`, `Trần Văn Đại → Nguyễn Tấn Đức`, `Nguyễn Gia Huy → Nguyễn Thành Lộc / Lê Phạm Bá Học`).
- **Môn chưa chốt GV:** Dùng batch `du-kien-cho-gv` và mã `tbd-gv-*`, `status: "unscheduled"`, nhưng vẫn giữ sẵn phòng & khung buổi không trùng.

---

## 5. Chuẩn đầu ra JSON & Excel (Đúng mẫu HK1 / Web App)
- Mọi kế hoạch học kỳ mới PHẢI xuất ra JSON đúng `schemaVersion: "1.0"` (đặt `meta.currentWeek: 0` nếu học kỳ chưa bắt đầu).
- **KHÔNG tự chế format Excel riêng.** Luôn xuất file `.xlsx` bằng bộ xuất chính thức của Web App (`khgv-web/src/utils/excelExport.js` thông qua script `.agents/skills/lap-khgv-cntt/scripts/verify_and_export.mjs`) để giữ đúng chuẩn 4 sheet HK1 (`TIEN DO LOP`, `KH GV Cơ hữu`, `KH GV Hợp đồng`, `Chuyển khoa khác`) kèm 3 chữ ký.
- Luôn báo cáo rõ bằng tiếng Việt, kèm bảng kiểm chứng 0 xung đột và danh sách các điểm nghi vấn (sĩ số, lớp thiếu, lịch GV thỉnh giảng) để Giáo vụ xác nhận.

---

## 6. Quy chuẩn trình bày câu trả lời & báo cáo
- **Trả lời nhanh / hỏi ngắn:** Trả lời tự nhiên, thẳng vào trọng tâm (1 câu kết luận ở đầu), không spam emoji/icon màu, không ép kẻ bảng dài.
- **Báo cáo nhiều thông tin / đối chiếu / điều chuyển / kiểm định KHGV:** Ưu tiên dùng **TUI khung hộp có màu theo cụm ngang** (HTML inline widget qua `generative_ui`, dùng semantic tokens thích ứng nền đen, chiều cao gọn, chia cụm theo luồng có mũi tên nối `───►`) thay vì đổ nhiều bảng dọc đơn điệu.
- **Câu hỏi xác nhận hoặc bước tiếp theo:** Luôn đặt gọn và nổi bật ở cuối cùng trong khối trích dẫn (`>`).

---

## 7. Quy tắc đồng bộ nhiều máy / nhiều AI (`SYNC_LOG.md` & GitHub)
Repo đồng bộ chung là `https://github.com/bnvtoi5/Quanlylichday` (nhánh `main` — trên máy gốc nằm tại `khgv-web\`, trên máy khác là thư mục clone `Quanlylichday\`).

- **Đầu mỗi phiên làm việc mới (bắt buộc trước khi chỉnh sửa):**
  1. Chạy `git pull --rebase origin main` trong thư mục repo để kéo toàn bộ thay đổi mới nhất từ máy/AI khác.
  2. Đọc phần đầu của `SYNC_LOG.md` để nắm rõ AI bên kia vừa cập nhật những gì và điểm nào đang chờ xử lý.
- **Cuối mỗi lần hoàn tất sửa Web App / Phân công / KHGV:**
  1. Cập nhật các file Excel/JSON mới nhất vào `khgv-files/` bên trong repo.
  2. Ghi thêm **1 mục mới lên ĐẦU** `SYNC_LOG.md` (theo mẫu: `Ngày giờ · Tóm tắt thay đổi · File đã sửa · Lưu ý cho bên kia`).
  3. Chạy `npm run build` xác nhận không lỗi, sau đó `git add`, `git commit`, `git push origin main` để máy kia và Vercel tự cập nhật.
- **An toàn chống ghi đè:** Không dùng `git push --force`. Nếu `git pull` báo xung đột (conflict) do 2 máy sửa cùng 1 file, phải dừng lại báo người dùng chọn giữ bản nào.
