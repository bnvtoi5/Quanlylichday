---
name: lap-khgv-cntt
description: >-
  End-to-end automated workflow for building, auditing, conflict-checking, and exporting
  semester teaching plans (KHGV) for Khoa CNTT (Trường TC Kinh tế - Kỹ thuật số 2, Đồng Nai).
  Use this skill whenever the user drops new semester input files (Tiến độ đào tạo, Bảng phân công,
  DS phòng) into the workspace or asks to generate, audit, reschedule, fix rooms, check teacher
  overtime/conflicts, update the khgv-web app, or export official HK1-format KHGV Excel workbooks.
---

# Quy trình Tự động Lập & Kiểm định KHGV Khoa CNTT

Sử dụng skill này khi cần lập mới hoặc rà soát/sửa đổi Kế hoạch Giảng dạy (HK1 hoặc HK2) từ các file đầu vào trong workspace và xuất ra JSON chuẩn `v1.0` + Excel đúng mẫu HK1 + đồng bộ Web App `khgv-web`.

## Tài nguyên đính kèm
- **CSDL chuẩn (10 phòng, 31 GV, 37 môn, CTĐT K2022 & K2026):** [khgv_knowledge_base.json](./resources/khgv_knowledge_base.json)
- **Bộ Quy tắc chi tiết toàn tập:** [KHGV_AI_RULESET_AND_KNOWLEDGE.md](./references/KHGV_AI_RULESET_AND_KNOWLEDGE.md)
- **Script kiểm định & xuất Excel chuẩn HK1:** [verify_and_export.mjs](./scripts/verify_and_export.mjs)

---

## Quy trình 6 bước bắt buộc

### Bước 1 — Quét & Đối chiếu đầu vào
1. **Ưu tiên đọc file Mẫu Đầu Vào chuẩn** `output\MAU_DAU_VAO_LAP_KHGV_KHOA_CNTT.xlsx` (nếu Giáo vụ cung cấp — gồm 4 sheet `1_DIEU_KIEN_GV`, `2_PHAN_CONG_LOP_MON`, `3_PHONG_HOC`, `4_KHUNG_LICH_NGAY_LE`). Mọi ràng buộc trong file này (trần giờ/tuần, chỉ dạy sáng/chiều, phòng độc quyền, phòng mới bổ sung, GV chỉ định trước hoặc để trống cho AI tự chia, ngày lễ) được áp dụng trực tiếp!
2. Đọc thêm các file gốc khác nếu có (Tiến độ đào tạo `.xls/.xlsx`, Bảng phân công, DS phòng, và dữ liệu HK1 liền trước nếu đang làm HK2 để lấy số giờ vượt HK1).
2. Đối chiếu từng lớp/môn/số giờ `LT/TH` với `curriculums` trong [khgv_knowledge_base.json](./resources/khgv_knowledge_base.json):
   - Khóa `K24`, `K25` → `K2022_3N`.
   - Khóa `K26` trở đi → `K2026_3N`.
3. Xác định rõ:
   - Tuần bắt đầu học kỳ (`startDate`, `weekNumberOffset`), tổng số tuần (`totalWeeks`, `progressWeeks`).
   - Các tuần khóa cứng (`holidays`: nghỉ Tết, tuần `TVH`, `GDQP`, `TTTN`, `Thi TN THPT`).
   - Các ngày lễ cố định trong học kỳ (`dayOffs`: Giỗ Tổ 10/3 ÂL, 30/04, 01/05, 02/09, 01/01...).
4. Kiểm tra các điểm bất thường (sĩ số lệch, lớp thiếu trong phân công, môn thiếu GV, lỗi tiêu đề copy năm cũ) và ghi chú lại để hỏi Giáo vụ ở cuối báo cáo.

### Bước 2 — Gắn nhãn cứng `(TH)` / `(LT)` & Cân đối giờ GV Cơ hữu
1. Gắn hậu tố rõ ràng cho mọi môn giảng dạy:
   - Chỉ 7 môn lý thuyết (*PTTK HTTT*, *Phần cứng MT*, *KN Làm việc nhóm*, *Nguyên lý HĐH*, *Cấu trúc MT*, *An toàn VSCN*, *An toàn mạng*) → đuôi `(LT)`, `roomType: "LT"`, chỉ xếp vào `4.4, 3.8, 3.9, tuyển sinh`.
   - **Tất cả các môn khác** (kể cả *Cơ sở dữ liệu*, *Lắp ráp & CĐMT*, *CTDL & GT*, *Kỹ thuật LT*, *Tin học*...) → đuôi `(TH)`, `roomType: "TH"`, chỉ xếp vào 6 phòng `3.4, 3.5, 3.6, 3.7, 4.5, 2.6`.
2. Tính quỹ giờ chuẩn & vượt giờ cho từng GV Cơ hữu:
   - `convertedStandardHours = 264` (`216 + 48` bù NCKH; lãnh đạo `17.5` / `30`).
   - Nếu là HK2: `maxOvertimeHK2 = 200 - overtimeHK1`.
   - Nếu vượt trần: tách sang GV Đứng tên hợp đồng tương ứng (gắn đúng `realTeacherId` là GV Cơ hữu thực dạy!).
   - Nếu môn chưa có GV: gán `teacherId: "tbd-gv-*"`, `batchId: "du-kien-cho-gv"`, `status: "unscheduled"`.

### Bước 3 — Viết script Python tối ưu lịch 0 xung đột
1. Viết script Python (chạy trong scratch hoặc thư mục tạm, dùng `$env:PYTHONIOENCODING='utf-8'`) với các ràng buộc cứng:
   - **0 xung đột** `(className, group, week, session, day)`.
   - **0 xung đột** `(realTeacherId, week, session, day)` (gộp GV Cơ hữu + Đứng tên).
   - **0 xung đột** `(room, week, session, day)`.
   - **Tải thực dạy** `<= 40G/tuần` cho mọi `realTeacherId`.
   - **Đúng loại phòng:** `TH` chỉ vào 6 phòng `TH`, `LT` chỉ vào 4 phòng `LT`.
   - **Bù đủ ngày lễ (`dayOffs`)** và **tách `segments` né tuần `holidays` (`TVH`/Tết)**, không tràn qua hạn khóa (`GDQP` / `TTTN`).
2. **Mẹo tối ưu khi 6 phòng `TH` cao điểm (đã kiểm chứng ở HK2 2026–2027):**
   - Tăng tốc Khóa Năm 3 ở các tuần đầu (tận dụng `W1..W2` trước khi Năm 1 vào + tận dụng `C4` Chiều Thứ 4 mà Năm 1 không học).
   - Canh sóng chẵn (`6T + 6T = 12T`) để tránh tạo đuôi lẻ `2–3T` không nhét được môn `45G`.
   - Với Năm 2 (`T5–6–7`), có thể đưa các tuần kết thúc sang các tuần riêng của Năm 2 (lúc Năm 1 học `GDQP`) để mở tối đa 6 phòng `TH` trong đợt cao điểm sau `TVH`.
   - Khi dùng backtracking ghép lớp cùng GV, luôn **khử đối xứng** (`start_idx = prev_idx + 1` với các lớp cùng GV) để chạy dưới 1 giây.

### Bước 4 — Xuất JSON chuẩn `schemaVersion: "1.0"`
1. Lưu JSON vào `output\KHGV_<HK>_<NAMHOC>_KHOA_CNTT_CHUAN.json` và đồng bộ vào `khgv-web\src\data\hk2Data.json` (hoặc `initialData.json` nếu là HK1).
2. Đặt `meta.currentWeek: 0` nếu học kỳ chưa bắt đầu (để dashboard hiện 0% "Chưa bắt đầu HK").

### Bước 5 — Kiểm định tự động & Xuất Excel chuẩn mẫu HK1 (1 lệnh duy nhất)
Chạy script kiểm định & xuất Excel chính thức (sử dụng trực tiếp `calendar.js` và `excelExport.js` của `khgv-web`):

```powershell
node ".agents\skills\lap-khgv-cntt\scripts\verify_and_export.mjs" "output\KHGV_HK2_2026-2027_KHOA_CNTT_CHUAN.json" "output\KHGV_HK2_2026-2027_KHOA_CNTT_CHUAN.xlsx"
```

*(Tùy chọn truyền thêm tham số thứ 3 là file JSON HK1 để kiểm tra luôn trần vượt giờ cả năm `HK1 + HK2 <= 200G`!)*

Script PHẢI trả về **exit code 0** với:
- `0` xung đột theo `teacherId`
- `0` xung đột theo `realTeacherId`
- `0` vi phạm loại phòng `TH` / `LT` hoặc phòng ngoài `DS PHÒNG.txt`
- `0` lỗi parse buổi học (`getHoursFromSlot`)
- Xuất thành công file `.xlsx` 4 sheet chuẩn HK1.

### Bước 6 — Cập nhật & Build Web App `khgv-web`
1. Tăng version key trong `STORAGE_KEY_MAP` tại `khgv-web\src\App.jsx` (VD `v5` → `v6`) để trình duyệt tự nạp bản mới khi F5.
2. Chạy `npm run build` trong `khgv-web\`.
3. Khởi động lại preview server (`npx vite preview --port 4173 --host 127.0.0.1`) nếu cần xem trực tiếp.
4. Báo cáo kết quả ngắn gọn bằng tiếng Việt kèm đường link `file://` tới file `.xlsx`, `.json` và liệt kê mọi điểm nghi vấn cần Giáo vụ xác nhận.
