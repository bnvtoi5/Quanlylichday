## [2026-12-15 08:20] Sắp xếp lại toàn bộ HK2 theo phân công thực dạy mới (`HK2 v22 → v23`): T.Ái đứng tên C.Duyên dạy LAN, C.Tuyết Anh nhận K25, T.Bảo nhận QTM26 CSDL, T.Thông nhận QTM26 SQL
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Ma trận năng lực giảng dạy đã chốt (lưu chuẩn dùng lâu dài):**
  - `T. Thanh Tuấn`: CSDL, NLHĐH, HĐH WinServer, Tin học, PTTK HTTT.
  - `C. Kim Liên` & `C. Như Nguyện`: Full Lập trình + full CSDL/SQL, Mạng CB, Quản trị Mạng, PTTK HTTT, HĐH WinServer.
  - `C. Vũ Thị Hạnh`: Tin học, CTDL & GT, KTLT.
  - `T. Hoàng Văn Nhân`: Full CSDL, PTTK HTTT, CTDL & GT, các môn Lập trình.
  - `C. Phạm Thị Duyên`: Chỉ thực dạy Đồ họa ứng dụng & Photoshop; các môn khác đứng tên C.Duyên (như `TK XD Mạng LAN`) do **T. Lê Quang Ái** thực dạy (`realTeacherId: "le-quang-ai"`).
- **Điều chuyển phân công & sắp lịch `v23`:**
  1. **`QTM25 N1, N2 · TK XD Mạng LAN` (`180G`, đứng tên C.Duyên):** Gắn `realTeacherId: "le-quang-ai"`, chuyển về **`P.3.6`** (`T24–T31 S5,6,7` & `C5,6,7`), nối thẳng lên `QTM25 N1, N2 · Quản trị mạng` (`T32–T43 S5,6,7` & `C5,6,7`) → **hết triệt để đụng lịch T.Ái ↔ C.Duyên**, xong sớm ở `T43`.
  2. **`QTM26 N1, N2 · HQT CSDL SQL` (`150G`, TH):** Chuyển từ C.Tuyết Anh → **`T.Thông` (T.Ái thực dạy, `P.3.6`)**: N2 `T24–T29 S2,3,4`, N1 `T37 + T39–T43 S2,3,4` (`T.Thông = 245G`, T.Ái peak đúng `40G/tuần`).
  3. **`LTMT25 · Quản trị mạng` (`120G`, TH) & `CNTT25 N1, N2 · QTCSDL SQL` (`150G`, TH):** Chuyển về **`C.Tuyết Anh`** (`270G`), gom gọn **100% trong `P.3.4` (`T5–6–7`)**, chạy đều `T24–T44` (peak chỉ `24G/tuần`).
  4. **`QTM26 N1, N2 · Cơ sở dữ liệu` (`150G`, LT):** Chuyển từ C.Liên/C.Tuyết Anh → **`T.Bảo` (T.Hải thực dạy)**: N1 `T24–T29 S2,3,4 (P.3.5)`, N2 `T40–T43 S2,3,4,5,6 (P.4.4)` (`T.Bảo = 265G`, T.Hải peak `36G/tuần`, C.Liên giảm nhẹ `465G → 390G`).
  5. **`LTMT26 N2 · CTDL & GT` (`75G`, LT):** Chuyển từ `T.Huy (T.Ái)` → **`C.Hạnh`** (`T24–T29 S5,6,7`, `P.4.5`) để giải tải T5–6–7 cho T.Ái và dạy trọn cặp N1–N2 CTDL&GT (`C.Hạnh = 285G`, peak `24G/tuần`; `T.Huy` giảm còn `378G`).
- **Kiểm định & đồng bộ:** Đạt **12/12 audit độc lập (`0 lỗi`) + 5/5 `verify_and_export` (`0 lỗi`)**, giữ nguyên **6 phòng TH (`57/71 = 80.3%`) + chỉ 2 phòng LT (`4.4: 7`, `3.8: 7`)**, **0 đứt quãng**, **0 chẻ khúc cùng giai đoạn**, đồng bộ MD5 cả 3 file HK2 vào `khgv-files/02_HK2_CHOT/` & `PHAN_CONG_HK2_26-27/03_KHGV_DAU_RA/`, nâng `STORAGE_KEY_MAP.HK2` (`v22 → v23`), `npm run build` & `git push origin main`.

---

## [2026-12-14 11:55] Sửa cột **`GV DẠY`** trên Web & Excel hiện đúng **GV thực dạy** (`T.Ái / T.Hải / T.Tuấn / T.Đức / T.Lộc / T.Học` thay vì tên đứng tên `T.Huy / T.Thông / T.Bảo / T.Thiện / T.Đại`)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Nguyên nhân lỗi:**
  1. Cột `GV DẠY` ở `TIẾN ĐỘ LỚP` (`excelExport.js` & `TienDoLopView.jsx`) trước đây lấy `teacher.shortName` (tên đứng tên hợp đồng) trước nên hiện `T.Thông, T.Thiện, T.Huy, T.Đại, T.Bảo` thay vì người thực dạy như mẫu HK1 gốc.
  2. Cột `GV DẠY` ở sheet `KH GV Hợp đồng` (`excelExport.js` & `TeacherPlanView.jsx`) trước đây bị in trùng chuỗi buổi học `TIẾN ĐỘ ĐT` thay vì tên người thực dạy.
- **Đã hoàn tất:**
  1. Thêm hàm chuẩn `getRealTeacherShortName()` (`src/utils/calendar.js`) ưu tiên `assignment.realTeacherId` và bảng quy đổi đứng tên (`T.Thông → T.Ái`, `T.Bảo → T.Hải`, `T.Thiện → T.Tuấn`, `T.Đại → T.Đức`, `T.Huy → T.Lộc / T.Học / T.Ái`), đồng thời vẫn giữ đúng tên GV mới cho các ca thay GV (`isTeacherChanged`).
  2. Áp dụng đồng bộ vào `excelExport.js` (cả `TIEN DO LOP` lẫn `KH GV Hợp đồng`), `TienDoLopView.jsx`, `TeacherPlanView.jsx`, và chuẩn hóa 2 dòng `originalTeacherShort` trong `hk2Data.json`.
  3. Xuất lại Excel chuẩn (`0 lỗi`), kiểm tra trực tiếp bằng `openpyxl` xác nhận **0 tên đứng tên sót lại ở cột `GV DẠY`**, đồng bộ MD5 cả 3 file HK2, `npm run build` & `git push origin main`.

---

## [2026-12-14 11:20] San tải & kéo sớm về trước TVH cho **Học – Lộc – Tuyết Anh** (và bảng tên **Nguyễn Gia Huy**) · Tăng phòng TH lên `57/71` (`80.3%`) (`HK2 v21 → v22`)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`) — xử lý triệt để phản ánh Trưởng khoa về tình trạng rỗng đầu/giữa kỳ rồi dồn nặng cuối kỳ của 3 thầy cô Học, Lộc, Tuyết Anh.
- **Đã hoàn tất:**
  1. **T. Lê Phạm Bá Học (`T.Học` + 2 môn `T.Huy` thực dạy):** Đưa `QTM26 N2 PTTK` (`P.2.6`) sang `T30–T35` và kéo `LTMT26 N2 CSDL` (`P.4.4`) lên bắt đầu từ `T30–T37 S7` (`8T x 4G - 4G lễ = 28G`) + `T39–T42 C4,5,6` (`48G`) → **hạ đỉnh thực dạy `40G → 32G/tuần`**, hết hẳn tuần trống `0G` (`T30–31`) và `LTMT26 N2` giảm đỉnh `48G → 40–44G`.
  2. **T. Nguyễn Thành Lộc (`T.Lộc` + 3 môn `T.Huy` thực dạy) & bảng tên `Nguyễn Gia Huy`:** Kéo `QTM26 N2 Lắp ráp` (`P.3.8`) từ `T41–43 (24G/tuần)` lên `T36–T37 S2,3,4` (`24G`) + `T39–T42 S3; C3,4` (`48G`) → **T.Lộc sau TVH hạ từ `36G → 24G/tuần`**, bảng tên **`Nguyễn Gia Huy` hạ hẳn từ `48G → 36G/tuần`** (và `T43` chỉ còn `24G`).
  3. **Cô Nguyễn Thị Tuyết Anh:** Đưa `QTM26 N2 SQL` (`P.2.6`) lên dạy ngay `T24–T29` (hết trống 6 tuần đầu!), kéo `QTM26 N1 SQL` (`P.3.5`) lên `T35–T37 S2,3,4` + `T39–T43 SC5` và giãn `QTM26 N2 CSDL` (`P.4.4`) sang `T39–T41 S2; C7` (`8G/tuần`) → **hạ đỉnh `28G → 20G/tuần`**, chạy đều toàn kỳ.
  4. **Bonus đẩy thêm 1 môn LT về phòng TH:** Chuyển `QTM26 N1 PTTK` (`T.Nhân`) từ `P.4.4 (LT)` sang **`P.3.5 (TH)`** (`T33–T37 C2,3` + `T39–T42 S6; C4`), nâng tỷ lệ **phòng máy TH của Khoa lên `57/71` (`80.3%`)**; 2 phòng LT chỉ còn `14/71` (`P.3.8: 7`, `P.4.4: 7`).
  5. **Kiểm định & đồng bộ:** Đạt **12/12 audit độc lập (`0 lỗi`) + 5/5 `verify_and_export` (`0 lỗi`)**, đồng bộ MD5 cả 3 file HK2 vào `khgv-files/02_HK2_CHOT/` & `PHAN_CONG_HK2_26-27/03_KHGV_DAU_RA/`, nâng `STORAGE_KEY_MAP.HK2` (`v21 → v22`), `npm run build` & `git push origin main`.

---

## [2026-12-14 10:56] Tự động cắt tiến độ theo **ngày thực tế trong tuần** (vào ngày dạy mới tính xong, không nhảy `100%` sớm cho các buổi chưa tới)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. **Nâng cấp `computeAssignmentProgress()` (`src/utils/calendar.js`):** Thêm `getWeekNumForDate()`, `getAutoAsOfDateForWeek()`, `getWeekProgressFractionByDate()`. Khi tuần đang xem trùng với tuần lịch thực tế hôm nay (VD Thứ 2 `14/12/2026` thuộc `T15`), hệ thống tự cắt theo ngày (`<= hôm nay`, cứ vào ngày dạy coi như xong, không cần chia theo buổi) và khóa cứng không cho nhảy `100%` trước ngày dạy buổi cuối.
  2. **Khắc phục triệt để 6 môn kết thúc T5–T7 Tuần 15:** Tại Thứ 2 `14/12`, 6 môn (`SQL 85%`, `KTLT 93%`, `Mos 93%`, `CSDL 96%`, `Lắp ráp N1–N2 98%`) giữ đúng phần trăm thực tế, chỉ tự nhảy `100%` khi bước sang đúng ngày dạy buổi cuối (`17/12`, `18/12`, `19/12`), và tự nổi lên đầu ở nhóm **`Sắp 100% trước 21/12`** khi bật Sort theo ngày kiểm tra.
  3. **Giao diện minh bạch (`DeanDashboard.jsx`, `TienDoLopView.jsx`):** Hiển thị rõ *"Hôm nay (Thứ 2, 14/12/2026) · trong Tuần 15"* kèm nút 1 chạm `Xem hết Tuần 15` ↔ `Về hôm nay`; khi bấm `‹ ›` sang tuần khác vẫn tính trọn tuần bình thường.
  4. **Kiểm định & đồng bộ:** `npm run build` sạch `0 lỗi` & `git push origin main`.

---

## [2026-12-14 10:42] Thêm bộ sắp xếp (Sort) môn dự kiến đạt `100%` trước ngày kiểm tra (giữ nguyên nhãn `%` tiến độ thực tế)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. **Tiện ích tính ngày kết thúc & phân nhóm mốc ngày (`src/utils/calendar.js`):** Thêm `toISODate()`, `getAssignmentCompletionInfo()` (tính chính xác ngày kết thúc theo tuần cuối + thứ cuối trong lịch giảng, trừ ngày nghỉ lễ, đồng thời kiểm tra `reachesFull100` để không báo nhầm môn thiếu giờ), `classifyAssignmentByCutoff()`, và `compareByCutoff()`. **Tuyệt đối không làm thay đổi `prog.percent` hay trạng thái `%` thực tế.**
  2. **Tab Tổng quan & Báo cáo tuần (`src/components/DeanDashboard.jsx`):** Thêm thanh chọn **"Môn đạt 100% trước ngày"** (ô chọn ngày + 3 nút nhanh `Đầu tuần sau`, `+2 tuần`, `Cuối HK`), mặc định chế độ **`Chỉ xếp lên đầu (Sort)`** (kèm tùy chọn thu gọn `Sắp 100%` hoặc `Đủ 100% trước mốc`), bổ sung cột **`Dự kiến xong`** ở cả bảng *Chi tiết từng Môn* và bảng con *Tổng hợp theo GV*.
  3. **Tab Tiến độ theo lớp (`src/components/TienDoLopView.jsx`):** Tích hợp cùng bộ chọn **"Xong trước ngày"** ngay trên thanh công cụ — tự động đưa các lớp và môn sắp đạt `100%` trước ngày kiểm tra lên đầu bảng mà giữ nguyên hoàn toàn ô nhãn `%` (`SubjectProgressCell`).
  4. **Kiểm định & đồng bộ:** `npm run build` sạch `0 lỗi` & `git push origin main`.

---

## [2026-12-14 10:35] Sửa lỗi hiển thị `100%` sớm ở 12 môn HK1 chưa dạy xong & nạp giờ thực tế `weeklyHours` từ `lichtest` (`HK1 v5 → v6`)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Nguyên nhân lỗi:** `computeAssignmentProgress()` trong `src/utils/calendar.js` trước đây nhân đều `số tuần đã qua × giờ/tuần` và cắt trần bằng `totalHours`, nên 12 môn HK1 kết thúc ở `T16–T19` (có tuần nghỉ 20/11, thay đổi số tiết theo tuần, hoặc đồng giảng chia giờ) bị cộng vượt tổng giờ sớm tại `T15` và nhảy thành **`100%` / `completed`**.
- **Đã hoàn tất:**
  1. **Nâng cấp `computeAssignmentProgress()` (`src/utils/calendar.js`):** Ưu tiên tính trực tiếp từ `assignment.weeklyHours` nếu có; tự động chia tỷ lệ khi tổng giờ kế hoạch vượt `totalHours` (đồng giảng / tuần trống); bổ sung chốt chặn cứng `if (cw < maxEndWeek && percent >= 100)` → tuyệt đối không bao giờ báo `100%` / `completed` khi môn còn tuần chưa học.
  2. **Nạp chính xác `weeklyHours` từng tuần từ `lichtest` vào `61` phân công HK1 đang hoạt động (`src/data/initialData.json`):** Khớp nghiêm ngặt tên môn + khung tuần (0 ghi đè, 0 lệch tuần). Kết quả tại `T15`: **0/67 môn** còn tuần `T16–T20` bị báo `100%`; các môn thiếu giờ hiển thị trung thực (`Phạm Gia Khánh: 8/60G = 13%`, `Nguyễn Thanh Tuấn QTM25 N1: 16/75G = 21%`, `Bùi Đức Tuấn LTMT24 Web: 90%`, `Nguyễn Thành Lộc CNTT26 Lắp ráp: 32%`).
  3. **Kiểm định & đồng bộ:** Đạt `0 lỗi` trên cả HK1 (`T15` & `T20`) và HK2 (`T0` & `T30`), nâng `STORAGE_KEY_MAP.HK1` (`v5 → v6`) trong `src/App.jsx`, `npm run build` & `git push origin main`.

---

## [2026-12-14 10:22] Chuyển `QTM26TH` sang khung `SC2,3 + S4` trước TVH · Cắt bỏ hẳn `P.3.9` (chỉ còn 2 phòng LT: `4.4, 3.8`), 0 đứt quãng, 0 chẻ khúc (`HK2 v20 → v21`)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`) — áp dụng khung mới sau khi xin được `QTM26TH N1–2` học full Thứ 2, 3 và Sáng 4 trước TVH (`LTMT26, CNTT26` và 8 lớp ngoài khoa giữ nguyên `S5; SC6,7` trước TVH).
- **Đã hoàn tất:**
  1. **Cắt bỏ hoàn toàn phòng `P.3.9` (`3 phòng LT → 2 phòng LT`):** Toàn HK2 chỉ còn mượn đúng **`P.4.4` (7 môn)** và **`P.3.8` (8 môn)** = **`15/71` môn**; **6 phòng máy TH của Khoa** gánh tới **`56/71` môn (`78.9%`)** (`3.4: 12`, `2.6: 11`, `4.5: 10`, `3.5: 10`, `3.7: 7`, `3.6: 6`).
  2. **Tận dụng 6 tuần trống `T24–T29` (`SC2,3 + S4`) cho `QTM26TH`:** Đưa `8/10` môn `QTM26TH` lên học trước TVH trên `P.3.5` & `P.2.6` (`0` dính lễ, `6/10` môn xong gọn 1 chặng trước `T35`).
  3. **Dọn sạch `0 đứt quãng` & `0 chẻ khúc cùng giai đoạn`:** Khắc phục triệt để 1 ca đứt quãng cũ (`CNTT26 N2 CSDL`) và cả 4 ca chẻ khúc cũ (`035, 036, 056, 073`) → 100% môn chạy mượt.
  4. **Kiểm định & đồng bộ:** Đạt **12/12 audit độc lập (`0 lỗi`) + 5/5 `verify_and_export` (`0 lỗi`)**, đồng bộ MD5 cả 3 file HK2 vào `khgv-files/02_HK2_CHOT/` & `PHAN_CONG_HK2_26-27/03_KHGV_DAU_RA/`, nâng `STORAGE_KEY_MAP.HK2` (`v20 → v21`), `npm run build` & `git push origin main`.

---

## [2026-12-14 09:55] Đồng bộ lịch thực tế HK1 2026–2027 lên Web từ bảng `lichtest` cổng ĐT (`HK1 v4 → v5`)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`) — đối chiếu toàn bộ 56 dòng CNTT trong file `lichtest` (`T1: 07/09–13/09` → `T20: 18/01–24/01`).
- **Đã hoàn tất:**
  1. **Mốc tuần & ngày tuần HK1 (`initialData.json`):** Cập nhật `currentWeek: 14 → 15` (`14/12–20/12`) và `weekEndOffsetDays: 6` (Thứ 2–Chủ nhật khớp cổng web trường).
  2. **Tạo Đợt 3 thay GV (`hop-dong-bs-3`) cho 2 môn trước đó `chưa lên lịch`:**
     - `CNTT26TH N1 · CTDL & GT (75G)`: **Hoàng Văn Nhân** thay **Cao Hùng Thiên Bảo** (`T14–T20`, `7T = 75G`).
     - `LTMT26TH N2 · Kỹ thuật lập trình (60G)`: **Phạm Gia Khánh** thay **Vũ Thị Hạnh** (`T14–T20`, hiện `lichtest` mới xếp `7T × 4G = 28/60G`, ghi chú cảnh báo còn thiếu `32G`).
  3. **Cập nhật 4 môn đổi mốc tuần thực tế:**
     - `LTMT24TH · Lập trình Web` (Bùi Đức Tuấn): `T10–T14` → **`T10–T16 (7T)`**.
     - `CNTT24TH N1 & N2 · HQT CSDL MS Access` (Nguyễn Cao Thông): `T11–T19` → **`T10–T19 (10T)`**.
     - `QTM25TH N1 · Nguyên lý HĐH` (Nguyễn Thanh Tuấn): tách đúng 2 chặng **`T14–T18 (5T)` + `T20 (1T)`** (nghỉ `T19`, tổng `64/75G`, ghi chú còn thiếu `11G`).
  4. **Chuyển `8` môn kết thúc ở `T14–T15` sang trạng thái `done`** tại mốc `T15`, nâng `STORAGE_KEY_MAP.HK1` (`v4 → v5`), `npm run build` & `git push origin main`.

---

## [2026-12-14 07:25] Đổi 24 nhãn dính lễ sang kiểu toán học thẳng `nT x hpwG - lễG lễ = thực_dạyG` (`v19 → v20`)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. Đổi toàn bộ **24/24 thanh dính lễ** trong `hk2Data.json` sang định dạng `8T x 8G - 8G lễ = 56G` (VD `CNTT26TH N2 · Mạng MT`: `8T x 8G - 8G lễ = 56G` + `1T x 4G = 4G ▶`; `QTM25TH N2 · Quản trị mạng`: `11T x 12G - 12G lễ = 120G`; `NVNH26TH N1 · Tin học`: `5T x 12G - 12G lễ = 48G ▶`).
  2. Kiểm định **5/5 (`0 lỗi`) + 12/12 audit**, xuất lại & đồng bộ MD5 cả 3 file HK2 vào `khgv-files/02_HK2_CHOT/` & `PHAN_CONG_HK2_26-27/03_KHGV_DAU_RA/`, nâng `STORAGE_KEY_MAP.HK2` (`v19 → v20`), `npm run build` & `git push origin main`.

---

## [2026-12-13 21:26] Cập nhật 24 thanh dính lễ sang định dạng `nT x hpwG = thực_dạyG (-lễG lễ)` (`v18 → v19`)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. **Hiển thị rõ số giờ thực dạy sau khi trừ lễ trên 24/24 thanh dính 3 ngày lễ cố định (`T32` Giỗ Tổ, `T34` 30/04–01/05):** Theo mẫu `8T x 8G = 56G (-8G lễ)` (VD `CNTT26TH N2 · Mạng MT`: `8T x 8G = 56G (-8G lễ)` + `1T x 4G = 4G` → cộng nhẩm tròn `60G`; `QTM25TH N2 · QTM`: `11T x 12G = 120G (-12G lễ)`; `NVNH26TH N1 · Tin học`: `5T x 12G = 48G (-12G lễ)`).
  2. **Chống cắt nhãn trên thanh Excel (`excelExport.js`):** Nâng cấp điều kiện `inlineArrow` (`spanCols < 5 || baseText.length > (spanCols - 1) * 4`) để thanh 5 tuần có nhãn trừ lễ dài như `5T x 12G = 48G (-12G lễ) ▶` tràn mượt, không bị ô `▶` ở cột cuối chặn chữ.
  3. **Kiểm định & đồng bộ:** Đạt **5/5 (`0 lỗi`) + 12/12 audit**, đồng bộ MD5 cả 3 file HK2 vào `khgv-files/02_HK2_CHOT/` & `PHAN_CONG_HK2_26-27/03_KHGV_DAU_RA/`, nâng `STORAGE_KEY_MAP.HK2` (`v18 → v19`), `npm run build` & `git push origin main`.

---

## [2026-12-13 21:15] Bù đủ giờ lễ cho `CNTT26TH N2 · CSDL` (72G→76G) & gọt 3 tuần thừa chuẩn quy ước Khoa (`v17 → v18`)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. **Bù đủ `+4G` lễ `01/05` cho `CNTT26TH N2 · CƠ SỞ DỮ LIỆU (LT)` (C. Kim Liên, `P.2.6`, `75G`):** Đổi chặng 2 thành `T41–T43 [S4,5]` (`3T x 8G = 24G`) → tổng thực dạy `52G + 24G = 76G` (hết hụt `3G`, giảm tải C. Kim Liên ở `T39–T40` từ `40G → 36G/tuần`, giữ nguyên `P.2.6`, không tăng phòng LT). Đi kèm nhường `S4 P.2.6` từ `CGKL26TH N2 · Tin học` (T. Thanh Tuấn, `T41–T43` đổi thành `S2,3; C4,5 → SC2; S3; C4`, vẫn đủ `48G`, `0` xung đột).
  2. **Gọt gọn 3 môn dư 1 tuần về đúng quy ước Khoa (`rem = 1..3`):**
     - `CNTT25TH N2 · Mạng MT` (C. Nguyện, `75G`, `P.3.5`): `10T (80G)` → **`9T (72G)`**, xong sớm 1 tuần ở `T44`.
     - `KTML26TH N2 · Tin học` (T. Thanh Tuấn, `45G`, `P.3.7`): `8T (52G thực)` → **`7T (44G thực)`**, xong sớm 1 tuần ở `T36`.
     - `ĐCN26TH N1 · Tin học` (C. Hạnh, `45G`, `P.2.6`): `14T (48G thực)` → **`13T (44G thực)`**, xong sớm 1 tuần ở `T36`.
  3. **Kiểm định & đồng bộ:** Đạt **5/5 (`0 lỗi`) + 12/12 audit độc lập**, `79/79` môn chuẩn giờ/tuần/trừ lễ, đồng bộ MD5 cả 3 file HK2 vào `khgv-files/02_HK2_CHOT/` & `PHAN_CONG_HK2_26-27/03_KHGV_DAU_RA/`, nâng `STORAGE_KEY_MAP.HK2` (`v17 → v18`), `npm run build` & `git push origin main`.

---

## [2026-12-13 20:45] Gọt khuyết tuần đồng giảng (0 trùng ô tuần) & rút gọn cột `TIẾN ĐỘ ĐT` chỉ dùng `→` (`v16 → v17`)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. **Tách rạch ròi 2 cặp đồng giảng (0 trùng ô tuần trên cả Excel & Web):**
     - `LTMT24TH · Lập trình QL (P.3.6, SC2,3)`: `T. Lê Quang Ái` dạy `10G` ở **`T30`**, `T. Nguyễn Cao Thông` nối tiếp khuyết ô `T30`, dạy **`T31–T36` (`6T x 16G = 96G` khớp `95G`)**.
     - `QTM25TH N2 · CN Mạng KD (P.3.4, C5,6,7)`: `T. Võ Triệu Bảo` dạy `10G` ở **`T39`**, `T. Trần Đào Minh Hải` nối tiếp khuyết ô `T39`, dạy **`T40–T45` (`6T x 12G = 72G` khớp `65G`)**.
  2. **Rút gọn cột `TIẾN ĐỘ ĐT` (`calendar.js`, `hk2Data.json`, `DANH_SACH_MON_THEO_GV`):** Bỏ tiền tố `T..-..:`, chỉ dùng `→` giữa các chặng (VD `C5,7 → S5,6; C5,7`, `S5,6 → C5`, `SC4,6,7 → C7`).
  3. Kiểm định **5/5 (`0 lỗi`) + 12/12 audit**, đồng bộ MD5 cả 3 file HK2, nâng `STORAGE_KEY_MAP.HK2` (`v16 → v17`), `npm run build` & `git push origin main`.

---

## [2026-12-13 20:35] Chuẩn hóa buổi gọn `S...; C...` (tách chặng dùng `→`) & gắn đủ tam giác `▶` trên 100% thanh ngắn Excel (`v15 → v16`)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. `calendar.js` & `hk2Data.json`: chuẩn hóa mọi buổi học về đúng 2 cụm gọn `S...; C...` (chỉ viết `SC...` khi Sáng và Chiều trùng khít các thứ, VD `SC5 + S6 + C7 → S5,6; C5,7`, `SC4 + S2,3,7 + C5 → S2,3,4,7; C4,5`), còn tách chặng dùng rõ mũi tên `→` kèm tuần.
  2. `excelExport.js`: gắn ` ▶` ngay sau nhãn với thanh ngắn `1–4` tuần (`1T x 12G = 12G ▶`, `2T x 24G = 48G ▶`, `3T x 16G = 48G ▶`, `4T x 12G = 48G ▶`) và giữ `▶` ở ô cuối với thanh `≥ 5` tuần → 100% môn đều có tam giác kết thúc, không co chữ, tràn mượt 8pt.
  3. Kiểm định **5/5 (`0 lỗi`) + 12/12 audit**, xuất lại & đồng bộ MD5 cả 3 file HK2, nâng `STORAGE_KEY_MAP.HK2` (`v15 → v16`), `npm run build` & `git push origin main`.

---

## [2026-12-13 20:15] Chuẩn hóa ngày tuần HK2 khớp 100% cổng web trường (`T2–CN`) & phân tách rõ ký hiệu chặng `+` / `→` + sửa cắt chữ thanh Excel (`v14 → v15`)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. **Khớp ngày tuần HK2 theo cổng `ktktso2.phanmemdaotao.edu.vn`:** Thêm `weekEndOffsetDays: 6` (Thứ 2 → Chủ nhật) cho HK2 trong `calendar.js` & `hk2Data.json` (HK1 vẫn giữ mặc định `+5` Thứ 2–Thứ 7) → mọi cột tuần HK2 hiển thị chuẩn `T24: 15/02–21/02`, `T25: 22/02–28/02`, …, `T46: 19/07–25/07` trên Web App, Excel KHGV và `DANH_SACH_MON_THEO_GV`.
  2. **Phân biệt rõ 1 chặng vs tách 2 chặng ở cột `TIẾN ĐỘ ĐT`:** Thêm `formatAssignmentSlotDisplay()` trong `calendar.js` và áp dụng đồng bộ trên `excelExport.js`, `TienDoLopView.jsx`, `TeacherPlanView.jsx`:
     - Trong cùng 1 chặng: dùng dấu **`+`** (VD `SC6,7 + C3,5`, `SC4 + S2,3,7 + C5`) để không nhầm với tách chặng.
     - Môn tách 2 chặng thật sự (qua TVH hoặc 3 môn đổi nhịp sau TVH): xuống 2 dòng rõ ràng kèm số tuần và mũi tên **`→`** (VD `T39-40: SC4,6,7` / `→ T41-43: C7`).
  3. **Hiển thị nhãn thanh ngắn trên Excel (`excelExport.js`):** Bỏ `mergeCells` & `shrinkToFit` (giữ đồng đều cỡ chữ `8pt` đậm, căn trái, chỉ đặt `▶` ở ô cuối với thanh `≥ 5` tuần) để thanh 1–4 tuần (`1T x 12G = 12G`, `2T x 24G = 48G`, `3T x 16G = 48G`) tràn tự nhiên sang phải, không co chữ nhỏ xíu và không bị cắt.
  4. **Kiểm định & đồng bộ:** Đạt **5/5 (`0 lỗi`)** + **12/12 audit độc lập**, đồng bộ MD5 cả 3 file HK2 vào `khgv-files/02_HK2_CHOT/` & `PHAN_CONG_HK2_26-27/03_KHGV_DAU_RA/`, nâng `STORAGE_KEY_MAP.HK2` (`v14 → v15`), `npm run build` & `git push origin main`.

---

## [2026-12-13 19:45] Chốt lịch PA 2 HK2 (`3 phòng LT xuyên suốt: 4.4, 3.8, 3.9` · bỏ hẳn `4.15`), dọn sạch 0 đứt quãng & trả giao diện Gantt gọn cũ (`v13 → v14`)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`) — giữ nguyên 100% phân công GV (`PHANCONG_HK2` không đổi, T. Thanh Tuấn giữ 9 lớp Tin học `405G`).
- **Đã hoàn tất:**
  1. **Tối ưu phòng học (`3 → 3` xuyên suốt HK2):** Dồn **`50/71` môn (`70,4%`)** vào 6 phòng TH Khoa CNTT (`3.4: 12`, `4.5: 10`, `2.6: 8`, `3.5: 7`, `3.7: 7`, `3.6: 6` độc quyền T.Ái/Thông — trong đó nhét được **`7/28` môn LT** vào phòng máy TH: `015/016/019/032 → 3.5`, `043 → 3.6`, `047 → 2.6`, `053 → 4.5`). Chỉ còn **`21/71` môn** chia đều **`7–7–7`** trên đúng **3 phòng LT (`4.4, 3.8, 3.9`)**, trả trắng sau `T43` — **bỏ hẳn `4.15`**, `0` phòng Khoa VH (`4.10`, `tuyển sinh`).
  2. **Khóa lịch GV thỉnh giảng & xóa đứt quãng:**
     - **0 môn đứt quãng** (xóa sạch 2 vết đứt cũ `CNTT26 N1 Mạng MT` 4 tuần và `CGKL26 N1 Tin học` 6 tuần).
     - Khóa cứng **`C. Trần Như Nguyện` đúng `C6 + S7`** (dời phòng `4.4 → P.3.5`). Không chẻ đổi buổi trên GV làm ngoài (`C. Hạnh`, `C. Tuyết Anh`, `T. Nhân` đều `8G–24G/tuần`); chỉ 3 môn đổi nhịp sau TVH đặt lên GV Cơ hữu/FULL (`036 T. Tuấn`, `035 & 056 C. Liên`).
     - Gộp gọn `LTMT24TH Lập trình QL` (`T. Thông` nối sau `T. Ái 10G`) thành **1 thanh liền `T30–T36` (`SC2,3`)**, hết tách lẻ tuần cuối.
  3. **Giao diện Web App (`GanttTimelineCells.jsx` & `App.jsx`):** Trả thanh Gantt về bản gọn sạch (hết hộp nhãn trắng lơ lửng tràn cột), giữ `weekOffset` tooltip chuẩn; tăng `STORAGE_KEY_MAP.HK2` từ `v13 → v14`.
  4. **Kiểm định & đồng bộ:** Đạt **5/5 (`0 lỗi`)** qua `verify_and_export.mjs` + **12/12 kiểm toán độc lập** (`0` trùng giấy/thực dạy/lớp/phòng, đỉnh tải mọi GV `≤ 40,0G/tuần`, trần vượt giờ năm 6 GV Cơ hữu `≤ 200G`). Xuất đồng bộ & khớp MD5 giữa `khgv-files/02_HK2_CHOT/` và `PHAN_CONG_HK2_26-27/03_KHGV_DAU_RA/`.
- **File đã sửa:** `src/data/hk2Data.json`, `src/components/GanttTimelineCells.jsx`, `src/App.jsx`, `khgv-files/02_HK2_CHOT/KHGV_HK2_2026-2027_KHOA_CNTT_CHUAN.json`, `khgv-files/02_HK2_CHOT/KHGV_HK2_2026-2027_KHOA_CNTT_CHUAN 11.12.26.xlsx`, `khgv-files/02_HK2_CHOT/DANH_SACH_MON_THEO_GV_HK2_26-27.xlsx`.

---

## [2026-12-13 11:50] Sửa giao diện môn đồng giảng trên Web App, nâng khóa cache HK2 (`v12 → v13`) & sửa ghi chú `T24–T29`
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. `src/App.jsx`: tăng `STORAGE_KEY_MAP.HK2` từ `v12 → v13` để mọi trình duyệt tự nạp bản đã khôi phục `startFrac` đồng giảng (hết dính trùng cache cũ ở `LTMT24` T30 và `QTM25 N2` T39).
  2. `src/components/GanttTimelineCells.jsx`: tách ranh giới đồng giảng bằng đường nối tím nét nổi (`⇢`), đưa nhãn thanh hẹp (`10G ⇢`, `1T x 12G = 12G ▶`) nổi rõ bên cạnh để không bị cắt/chồng chữ, và cộng đúng `weekOffset` vào tooltip nghỉ lễ/chuyển giao.
  3. `src/components/TeacherScheduleGridModal.jsx` & `src/utils/calendar.js`: gắn nhãn `ĐG` (Đồng giảng nối tiếp) kèm tên đầy đủ 2 GV trên lưới lịch dạy GV (không báo trùng đỏ hay nuốt mất GV thứ 2); chuẩn hóa so sánh nhóm `Number(a.group) === Number(b.group)` trong `detectConflicts`.
  4. `src/data/hk2Data.json`: sửa 1 ghi chú cũ `T24–T32 → T24–T29` ở `hk2-asgn-043` (`LTMT26 N2 · CTDL`), xuất lại `KHGV_HK2_2026-2027_KHOA_CNTT_CHUAN 11.12.26.xlsx`, đồng bộ thư mục local & đẩy GitHub/Vercel.

---

## [2026-12-12 09:40] Kiểm định & sửa lỗi kỹ thuật bản HK2 11.12.26 (của máy kia)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`) — giữ nguyên toàn bộ khung lịch K24/K25/K26 của máy kia.
- **Đã sửa:**
  1. Khôi phục `startFrac` cho 2 cặp đồng giảng bị mất khi xếp lại: `hk2-asgn-002` (LTMT24 LTQL, Thông nối sau Ái 10G ở T30, `startFrac 0.42`) và `hk2-asgn-030` (QTM25 N2 CN Mạng KD, Hải nối sau Bảo 10G ở T39, `startFrac 0.833`) → hết trùng lịch ảo, tải T.Ái/T.Hải về `36G/tuần`.
  2. Gỡ UTF-8 BOM trong `src/data/hk2Data.json` (làm crash `verify_and_export.mjs`).
  3. Xuất lại `KHGV_HK2_2026-2027_KHOA_CNTT_CHUAN 11.12.26.xlsx` bằng bộ xuất chính thức → cột `GV DẠY` sheet `KH GV Hợp đồng` hết 38 dòng lịch cũ.
  4. Xóa 2 bản `08.12.26` cũ khỏi `khgv-files/02_HK2_CHOT/`; đồng bộ thư mục `PHAN_CONG_HK2_26-27/` máy chính sang bộ `11.12.26`.
- **Kiểm định:** 5/5 = 0 lỗi + audit độc lập: 0 trùng GV giấy/thực dạy/lớp/phòng, 0 vi phạm khung ngày, trần năm Ái/Hải đúng `200/200G`.
- **Lưu ý cho bên kia:** 2 môn còn đứt quãng do kín lịch GV (không nối được nếu không đổi GV thực dạy): `CNTT26 N1 Mạng MT` (T.Lộc, T24–29 + T36–37) và `CGKL26 N1 Tin học` (T.Thanh Tuấn, T37 + T42–43).

---

## 2026-12-11 — Chuẩn hóa quy luật K24/K25/K26, dồn lịch tối ưu & ưu tiên lớp CNTT đầu HK2 (đẩy lớp ngoài khoa sau TVH)
- **Tóm tắt thay đổi:**
  - Áp dụng đúng quy luật ngày học mới: **K24 full SC 2,3,4**, **K25 full SC 5,6,7**, **K26 S5 + SC 6,7 trước TVH (T24–T37) & cả tuần SC 2..7 sau TVH (T39–T43)**, khóa cứng tuần TVH (T38) và GDQP (T44–T47).
  - **Dồn lịch K24 & K25:** LTMT24TH (Lập trình QL, T. Ái/Thông) và QTM24TH (Thiết kế Web, T. Tuấn) dồn full SC 2,3,4 xong hẳn ở T34 trước TVH (rút 9→5 tuần); dồn gọn các môn K25 (LTMT25 PHP 5 tuần, LTMT25 TKW xong T39, CNTT25 N2 WinSrv xong T37, CNTT25/QTM25 PTTK 6 tuần, QTM25 N2 Mạng LAN xong T41).
  - **Ưu tiên lớp trong Khoa CNTT đầu HK2, đẩy tối đa lớp ngoài khoa ra sau TVH (T39–T43):** Toàn bộ **10/16 lớp ngoài khoa** (ĐCN26 N1/N2, KTML26 N1, KTDN26 N1/N2, VTHC26 N1/N2, CGKL26 N2, NSCM26 N1/N2) xếp 100% sau TVH + CGKL26 N1 chủ yếu sau TVH; chỉ giữ đúng 5 lớp bắt buộc của T. Thanh Tuấn trước TVH (do 405G > trần 200G/5 tuần sau TVH). Kéo **17/28 môn lớp CNTT K26** lên học ngay đầu HK2 trước TVH (11 môn xong hẳn trước TVH).
  - **Quy luật phòng học:** 0 phòng Khoa VH (4.10, 	uyển sinh); 0 môn TH ở phòng LT; P.3.6 độc quyền T. Ái; tận dụng phòng TH Khoa CNTT cho **4 môn LT** (LTMT26 N1 Phần cứng -> P.3.7, LTMT26 N2 CTDL -> P.3.6, CNTT26 N2 CSDL -> P.3.5, CNTT26 N1 KN LVN -> P.4.5).
  - **Kiểm chứng độc lập:** 0 xung đột (tên giấy 	eacherId, thực dạy ealTeacherId, lớp/nhóm, phòng) · đỉnh tải tuần 40G/tuần · 0 lỗi công thức Excel · tổng Phân công giữ nguyên 5.987G (1_THEO_GV_THUC_DAY = 2_THEO_GV_DUNG_TEN = 5.172G).
- **Files đồng bộ:**
  - src/data/hk2Data.json
  - khgv-files/02_HK2_CHOT/KHGV_HK2_2026-2027_KHOA_CNTT_CHUAN.json
  - khgv-files/02_HK2_CHOT/KHGV_HK2_2026-2027_KHOA_CNTT_CHUAN 11.12.26.xlsx
  - khgv-files/02_HK2_CHOT/PHANCONG_HK2_2026-2027_KHOA_CNTT_CHOT 11.12.26.xlsx
  - khgv-files/02_HK2_CHOT/DANH_SACH_MON_THEO_GV_HK2_26-27.xlsx

---
# SYNC LOG — NHẬT KÝ ĐỒNG BỘ GIỮA CÁC MÁY & AI (KHGV KHOA CNTT)

> **Quy tắc:** Mục mới nhất luôn ghi **ở trên cùng**. Trước khi bắt đầu làm việc, AI chạy `git pull --rebase origin main` và đọc mục đầu tiên tại đây. Làm xong ghi log + `git push origin main`.

---

## [2026-12-11 11:00] Đồng bộ số tuần HK2 (`24 → 46`) theo cổng web trường & xóa nhãn `(nối ...)`
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. `src/utils/calendar.js` (`buildWeeks`): bổ sung thuộc tính `displayWeek = weekNum + (calendar.weekNumberOffset || 0)` (giữ nguyên `weekNum` `1..23` bên trong cho logic chống trùng/nghỉ lễ).
  2. Cập nhật hiển thị `displayWeek` trên toàn bộ **Excel xuất ra** (`src/utils/excelExport.js`: dòng `TUẦN` ở cả 3 sheet + báo cáo Trưởng khoa) và **Web App** (`GanttTimelineCells.jsx`, `TeacherScheduleGridModal.jsx`, `SemesterConfigModal.jsx`, `DeanDashboard.jsx`, `App.jsx`) → **HK2 hiển thị chuẩn `Tuần 24 → 46`** khớp 100% cổng đào tạo trường (`15/02` = Tuần 24, `24/05` = Tuần 38 `TVH`, `19/07` = Tuần 46); HK1 giữ nguyên `Tuần 1 → 23`.
  3. Làm sạch nhãn `(nối T30)` / `(nối T39-T44)` / `(T30)` / `(T39)` của 2 cặp đồng giảng (`hk2-asgn-002/003`, `hk2-asgn-030/031`) trong `src/data/hk2Data.json` về chuẩn gọn (`8T x 12G = 96G`, `6T x 12G = 72G`, `10G`), nâng `STORAGE_KEY_MAP.HK2` (`v10 → v11`).
  4. Kiểm định 5/5 = 0 lỗi, xuất lại `KHGV_HK2_2026-2027_KHOA_CNTT_CHUAN 08.12.26.xlsx` (local & `khgv-files/02_HK2_CHOT/`), build sạch & đẩy GitHub/Vercel.

---

## [2026-12-11 10:43] Sửa hiển thị tam giác kết thúc (`▶`): mỗi môn đúng 1 tam giác duy nhất (Excel & Web App)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. `src/utils/excelExport.js` & `src/components/GanttTimelineCells.jsx`: chỉ vẽ **1 dấu tam giác `▶` duy nhất ở chặng cuối cùng (`lastSeg`)**, xóa `▶` thừa ở chặng giữa trước tuần `TVH`.
  2. Với chặng cuối chỉ dài **1 tuần (`startCol === endCol`)**, tự động ghép `▶ ` ngay đầu nhãn (`▶ 1T x 12G = 12G`) để tam giác nằm gọn đúng trong ô tuần kết thúc.
  3. Xuất lại `KHGV_HK2_2026-2027_KHOA_CNTT_CHUAN 08.12.26.xlsx` (local & `khgv-files/02_HK2_CHOT/`), kiểm định 5/5 = 0 lỗi, build sạch & đẩy GitHub/Vercel.

---

## [2026-12-09 19:15] Cập nhật tiến độ thực tế HK1 (mốc 09/12/2026 · W14) từ 2 ảnh in + cào trực tiếp cổng `phanmemdaotao`
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. Cào trực tiếp lịch dạy thực tế 16 GV HK1 từ `ktktso2.phanmemdaotao.edu.vn/Pages/Sims/SummaryScheduleOfTeacher.aspx?pt=5`, đối chiếu với 2 tờ in đánh dấu ngày `09/12/2026`.
  2. Cập nhật 63 dòng trong `src/data/initialData.json` (đặt `currentWeek: 14`, nâng storage key `HK1` từ `v3 → v4`):
     - **Phát hiện 4 môn trên tờ giấy bị đánh dấu `✗` nhưng trên cổng ĐT ĐÃ CÓ LỊCH:** `CNTT25 N1 & N2 Lập trình HĐT (Console)` (T.Thiện: T13–T20 & T13–T18), `CNTT25 N2 NLHĐH` (T.Thanh Tuấn: dồn T19–T20), `QTM25 N1 NLHĐH` (T.Thanh Tuấn: T14–T20).
     - **Chỉ còn 2 môn CNTT thực sự chưa lên lịch trên cổng ĐT (`unscheduled`):** `LTMT26 N2 KTLT` (C.Hạnh) & `CNTT26 N1 CTDL` (T.Thiên Bảo) (+ `VTHC26 N2` T.Quang).
     - **Cập nhật đúng tuần kết thúc sớm / dời trễ** toàn bộ các môn (VD: `QTM24 ATVSCN W8`, `QTM24 Access W16`, `QTM24 WebServer W18`, `QTM25 SQL Duyên W15`, `LTMT25 CSDL Hải/Phong W18`, `CNTT26 N1 Lắp ráp Lộc W19`, `CNTT26 N2 THCB Đức W17`, `QTM26 THCB Lộc W13`, `LTMT24 SQL Tuyết Anh W20`, `CNTT25 NLHĐH N1 W18`, v.v.).
  3. Build `khgv-web` sạch lỗi & đẩy GitHub/Vercel.

---

## [2026-12-08 17:53] Dọn gọn cấu trúc thư mục toàn workspace & xóa toàn bộ file nháp/trùng lặp
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. **Xóa 5 file nháp/dư thừa:** `KHGV_26-27_HK2_KHOA_CNTT_HOAN_CHINH.xlsx` (03/12), `Làm KHGV.zip` (04/12), `output/KHGV_26-27_HK2_KHOA_CNTT_REVIEW_V2.xlsx`, và 2 bản trùng lặp `output/KHGV_HK2_2026-2027_KHOA_CNTT_CHUAN.{xlsx,json}`.
  2. **Gom gọn đúng nơi, giữ nguyên tên chốt `08.12.26` của Giáo vụ:**
     - Toàn bộ HK2 nằm duy nhất tại `PHAN_CONG_HK2_26-27/` (đã đưa `DANH_SACH_MON_THEO_GV_HK2_26-27.xlsx` vào `03_KHGV_DAU_RA/` cạnh `KHGV_HK2... 08.12.26.xlsx`).
     - `output/` chỉ còn 2 thư mục con sạch: `CHECKIN_GIAY_TO_HK1_26-27/` & `MAU_BIEU_DUNG_CHUNG/`.
     - `khgv-web/khgv-files/` gom gọn 3 thư mục con đồng bộ: `01_HK1_CHECKIN/`, `02_HK2_CHOT/`, `03_MAU_BIEU/`.
  3. **Giữ nguyên 100%** các thư mục gốc (`APP_KHGV/`, `TIẾN ĐỘ+KHGV/`) và toàn bộ code Web App (`khgv-web/src/`).

---

## [2026-12-08 16:46] Hạ T. Thông về đúng 215G → chuyển đứng tên CTDL N2 sang T. Huy (453G, T. Ái dạy thực tế, 0 trùng)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. `hk2-asgn-043` (`LTMT26TH N2 · CTDL & GT · 75G`): chuyển đứng tên `T. Thông → T. Huy`, giữ `T. Ái` dạy thực tế (`P.3.8 · C2,3 · T24–T32`, đỉnh thực tế T. Ái giữ `36G/t`).
  2. `hk2-asgn-044` (`CNTT26TH N1 · Mạng MT · 60G`, `T. Huy / T. Lộc dạy`): giữ nguyên `P.4.4`, tách 2 chặng `T33–T37 C2,3 (40G) + T39–T43 S4 (20G) = 60G` để né sạch `T24–T32` (0 trùng giấy tờ với `T. Huy` & 0 trùng thực dạy `T. Lộc`, đỉnh `T. Lộc = 40G/t`).
  3. **Số giờ chốt mới:** `Thông = 215G` (trở lại đúng mức ~200G), `Huy = 453G`, `Thanh Tuấn = 405G`, `Học = 348G`, `Bùi Đức Tuấn = 352,5G` (nguyên bản), tổng `PHANCONG_CHOT = 5.987G`.
  4. Kiểm định `verify_and_export.mjs` **5/5 = 0 lỗi**, cập nhật đồng bộ `PHANCONG_CHOT`, `KHGV_CHUAN`, `DANH_SACH_MON_THEO_GV`, nâng Web App `v10`.

---

## [2026-12-08 11:18] Chốt PA A: Chuyển 3 môn khó của T. Nguyễn Thanh Tuấn sang Học / Huy(Học) / Thông(Ái) — giữ nguyên 100% T. Bùi Đức Tuấn
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất (đồng bộ 100% Web App + KHGV Excel + Phân công + File gom theo GV):**
  1. **T. Nguyễn Thanh Tuấn (`435G → 405G`):** Dạy **100% 9 lớp Tin học (`45G`)** — nhả 3 môn khó (`210G`), nhận 4 lớp Tin học (`CBMA26 N1–2` + `NVNH26 N1–2` = `180G`, đỉnh tuần `36G/t`).
  2. **3 môn khó (`210G`) — 0 xung đột giấy tờ & 0 xung đột lịch thực dạy:**
     - `QTM25TH N2 · PTTK HTTT (75G)`: chuyển sang **`T. Học`** đứng tên & thực dạy (giữ nguyên `P.3.8 · S5,7 · T24–T32`; Cơ hữu `T. Học` giảm nhẹ `363G → 348G = 178/200G`).
     - `LTMT26TH N1 · MẠNG CĂN BẢN (60G)`: chuyển sang **`T. Huy`** đứng tên · **`T. Học`** thực dạy (giữ nguyên `P.3.9 · C2,3,4 · T39–T43`; `Huy` = `378G`).
     - `LTMT26TH N2 · CTDL & GIẢI THUẬT (75G)`: chuyển sang **`T. Thông`** đứng tên · **`T. Ái`** thực dạy (`P.3.8 · C2,3 · T25–T33` né T34; `Thông` = `290G`, đỉnh thực tế T. Ái giữ nguyên `36G/t`, dùng đúng cặp đứng tên `Thông → Ái` để 0 trùng giấy tờ với `Huy`).
  3. **T. Bùi Đức Tuấn (`352.5G`) & T. Đỗ Văn Thiện (`243G`):** Giữ nguyên 100%.
  4. **Kiểm định:** `verify_and_export.mjs` **5/5 = 0 lỗi** (0 trùng giấy, 0 trùng thực dạy, 0 phòng VH `4.10/tuyển sinh`, 8/8 GV Cơ hữu ≤ 200G/năm), `PHANCONG_HK2_2026-2027_KHOA_CNTT_CHOT.xlsx` tổng khớp **`5,987G`**, nâng Web App lên `khgv_khoa_cntt_v9_hk2`.

---

## [2026-12-08 11:03] Xuất danh sách môn HK2 2026–2027 gom theo từng GV (`DANH_SACH_MON_THEO_GV_HK2_26-27.xlsx`)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. Tạo file Excel `output/DANH_SACH_MON_THEO_GV_HK2_26-27.xlsx` (đồng bộ `khgv-files/DANH_SACH_MON_THEO_GV_HK2_26-27.xlsx`) gồm 2 góc nhìn:
     - `1_THEO_GV_THUC_DAY` (15 GV thực tế đứng lớp, gộp cả môn đứng tên hộ, tô xanh nhẹ các lớp Tin học 45G–60G).
     - `2_THEO_GV_DUNG_TEN` (20 GV đúng như trên phân công / hợp đồng, ghi rõ GV thực dạy).
- **Việc đang chờ chốt:** Phương án hoán đổi bớt môn nặng của T. Bùi Đức Tuấn sang nhóm Lộc/Học/Ái/Huy đứng tên + chuyển các lớp Tin học dễ cho T. Tuấn (bảo đảm 0 đụng lịch thực dạy).

---

## [2026-12-08 10:44] Dọn sạch luật AGENTS.md & đóng gói skill riêng `tool-phanmemdaotao` (để tách chat sạch)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. **Cập nhật sạch `AGENTS.md` (cả bản gốc & repo):** Xóa câu cũ cấm `4.15`, chuẩn hóa 10 phòng chủ động của Khoa (`6 TH: 3.4, 3.5, 3.6 [độc quyền T.Ái], 3.7, 4.5, 2.6` + `4 LT: 4.4, 3.8, 3.9, 4.15`), tránh 2 phòng Khoa VH (`4.10`, `tuyển sinh`), ghi rõ luật 1 chiều (**cấm `(TH)` sang `LT`, cho phép `(LT)` dạy trong phòng máy `TH`**) và định tuyến 2 skill tách biệt (`lap-khgv-cntt` vs `tool-phanmemdaotao`).
  2. **Tạo skill mới `.agents/skills/tool-phanmemdaotao/SKILL.md`:** Đóng gói trọn bộ thông tin kỹ thuật đã test thành công trên `ktktso2.phanmemdaotao.edu.vn` (đường dẫn tải 4 file khớp `Yêu cầu.txt`, DOM ID `ScheduleChecking.aspx`, mẹo `.click()+.fill()+.press("Tab")` cho Telerik `RadNumericTextBox`, 3 lớp chống ghi đè GV cơ hữu, mẫu chuẩn 11 buổi `Tin học MC05`, tuyệt đối không lưu mật khẩu).
- **Lưu ý cho phiên chat mới:** Có thể mở `New Conversation` sạch bóng để viết Tool local (0 token AI) cho `phanmemdaotao` mà AI vẫn nắm đủ 100% chi tiết kỹ thuật.

---

## [2026-12-07 15:53] Chốt đúng 3 trạng thái sạch cho file check-in hồ sơ môn HK1 (`Đã xong` · `Xong trước 15/12` · trống)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. Cập nhật `2_CHECKIN_HOSO_MON_GIAO_AN_HK1_26-27.xlsx` (`output/` & `khgv-files/`) xét theo ngày kết thúc thực tế (bỏ tag `done` cũ bị lệch):
     - `Đã xong` (**28 môn** kết thúc `≤ 07/12/2026`)
     - `Xong trước 15/12` (**3 môn** kết thúc `09/12` & `12/12/2026`)
     - Để trống hoàn toàn (**37 môn** kết thúc sau `15/12/2026`)

---

## [2026-12-07 15:42] Tách riêng 2 file Excel check-in vào thư mục CHECKIN_GIAY_TO_HK1_26-27 (bỏ file gộp & mẫu trống)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. Tách thành 2 file độc lập (mỗi file 1 sheet duy nhất) trong `output/CHECKIN_GIAY_TO_HK1_26-27/` và `khgv-files/CHECKIN_GIAY_TO_HK1_26-27/`:
     - `1_CHECKIN_KY_HOPDONG_THANHTOAN_HK1_26-27.xlsx` (1 trang A4 ngang): ký Hợp đồng, Thanh toán 50%, Thanh lý HĐ, Giấy tờ khác.
     - `2_CHECKIN_HOSO_MON_GIAO_AN_HK1_26-27.xlsx` (3 trang A4 ngang): check-in 6 đầu mục giáo án & hồ sơ 68 môn HK1, đánh dấu mốc KT 15/12 (31 môn), môn không liên quan để trống.
  2. Xóa file gộp cũ `CHECKIN_KY_GIAY_TO_GV_HK1_26-27.xlsx` và bỏ sheet mẫu trống.

---

## [2026-12-07 15:38] Tinh chỉnh màu sắc thanh lịch (Navy/Slate) & wording cột Ghi chú mốc 15/12
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. Đổi toàn bộ bảng màu `CHECKIN_KY_GIAY_TO_GV_HK1_26-27.xlsx` sang 1 tông công sở thanh lịch (Xanh lam nhạt `#E8EFF7` / chữ Navy đậm), bỏ hẳn màu cam/vàng chói.
  2. Chỉnh lại cột Ghi chú trên `2_CHECKIN_HOSO_MON` rõ ràng, không viết tắt:
     - `Đã xong · KT 15/12` (23 môn đã xong `≤ 15/12`, xanh lá dịu)
     - `Xong trước 15/12` (8 môn kết thúc `≤ 15/12`, xanh dương dịu)
     - Môn kết thúc sau `15/12` (không liên quan đợt KT): **để trống hoàn toàn** (4 môn đã đánh `done` riêng ghi gọn `Đã xong`).

---

## [2026-12-07 15:32] Tách riêng 2 bản check-in (Hợp đồng vs Giáo án/Hồ sơ môn) + Gắn mốc KT ĐT 15/12/2026
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. Thiết kế lại `CHECKIN_KY_GIAY_TO_GV_HK1_26-27.xlsx` (`output/` & `khgv-files/`) tinh gọn, tách bạch hoàn toàn:
     - `1_KY_HOPDONG_THANHTOAN` (1 trang A4 ngang, chỉ 9 cột rộng thoáng): chỉ ký Hợp đồng, Thanh toán Đợt 1 (50%), Thanh lý HĐ, Giấy tờ khác + ô ký rộng cho 20 GV (12 HĐ + 8 Cơ hữu).
     - `2_CHECKIN_HOSO_MON` (tinh gọn 1 dòng tiêu đề, 68 môn HK1 theo 6 đầu mục `Yêu cầu.txt`): tự tính **ngày buổi học cuối cùng** từng môn và **tô cam nổi bật đúng 31 môn kết thúc `≤ 15/12/2026`** (`KT 15/12 — Cần đủ HS`) để chuẩn bị kỳ kiểm tra Phòng Đào tạo ngày `15/12/2026` (có sẵn bộ lọc cột N).
     - `3_MAU_TRANG_KY_HD` (1 trang A4 ngang): mẫu trắng 9 cột đồng bộ Sheet 1 cho các kỳ sau.
  2. Kiểm định trực tiếp qua Excel: 0 lỗi công thức.

---

## [2026-12-07 15:23] Tạo file Excel Check-in ký giấy tờ & hồ sơ kết thúc môn HK1 2026–2027
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. Tạo workbook chuẩn in A4 ngang `khgv-files/CHECKIN_KY_GIAY_TO_GV_HK1_26-27.xlsx` (bản gốc ở `output/CHECKIN_KY_GIAY_TO_GV_HK1_26-27.xlsx`) gồm 3 sheet:
     - `1_CHECKIN_KY_GV` (1 trang A4 ngang): 20 GV HK1 (12 Hợp đồng + 8 Cơ hữu), theo dõi ký Hợp đồng / Thanh toán 50% / Thanh lý HĐ / Giấy tờ khác + tự đếm hồ sơ từ Sheet 2 + ô GV ký nhận.
     - `2_CHITIET_HOSO_MON` (3 trang A4 ngang, lặp tiêu đề): 68 môn HK1 theo đúng 6 đầu mục `Yêu cầu.txt` + hạn kết thúc môn + kiểm đóng bộ `ĐỦ 6/6`.
     - `3_MAU_TRANG_KY_SAU` (1 trang A4 ngang): mẫu trắng tái sử dụng cho HK2 và các kỳ sau.
  2. Đã kiểm định trực tiếp qua Microsoft Excel: **0 lỗi công thức**, vừa khít đúng số trang A4.
- **Lưu ý cho bên kia:** Chỉ bổ sung file Excel trong `khgv-files/`, không sửa dữ liệu lịch dạy HK1/HK2 hay Web App.

---

## [2026-12-07 14:26] Bỏ hẳn P.4.10 & P.tuyển sinh (Khoa VH) → đẩy QTM26TH N1 sang P.2.6
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. **Chuyển phòng duy nhất 1 lớp (`hk2-asgn-060`):** `QTM26TH N1` · `PHÂN TÍCH THIẾT KẾ HTTT (LT)` · `T. Hoàng Văn Nhân` chuyển từ `P.4.10` → **`P.2.6`** (giữ nguyên 100% khung giờ `C2,3 · T29–T37`, không đổi giờ dạy hay tải GV; đỉnh `P.2.6` tăng nhẹ `6/12 → 8/12`).
  2. **Kết quả phòng HK2:** Bỏ hoàn toàn 2 phòng Khoa Văn hóa (`P.4.10 = 0`, `P.tuyển sinh = 0`), chỉ dùng gọn 10 phòng của Khoa (`6 TH + 4 LT`).
  3. **Cập nhật luật kiểm định (`verify_and_export.mjs`):** Cho phép môn `(LT)` dạy trong phòng máy `(TH)` theo xác nhận Giáo vụ (vẫn cấm tuyệt đối `(TH)` đẩy sang phòng `LT`). Đã qua kiểm định **5/5 bước = 0 lỗi**.
  4. **Đồng bộ file & Web App:** Cập nhật `src/data/hk2Data.json`, `khgv-files/KHGV_HK2_2026-2027_KHOA_CNTT_CHUAN.{json,xlsx}`, nâng `STORAGE_KEY_MAP.HK2` lên `khgv_khoa_cntt_v8_hk2`. **File Phân công (`PHANCONG_HK2_2026-2027_KHOA_CNTT_CHOT.xlsx`) không thay đổi.**
- **Lưu ý cho bên kia:** Chạy `git pull --rebase origin main` trước khi làm tiếp. Các mục mở trước đó (K24 TTTN theo TĐĐT, HK1 trước 24/01/2027) vẫn giữ nguyên.

---

## [2026-12-07 13:40] Thiết lập đồng bộ đa máy + Chốt HK2 2026–2027 (0 xung đột)
- **Nguồn cập nhật:** Máy chính (`Làm KHGV`)
- **Đã hoàn tất:**
  1. **Phân công HK2 (`5,987G`):** Đã chốt bản `khgv-files/PHANCONG_HK2_2026-2027_KHOA_CNTT_CHOT.xlsx` (giữ format 2 cột + công thức `SUMIF`, 6/6 GV Cơ hữu `≤ 200G/năm`, bỏ C. Quyên `0G`, giữ C. Nguyện `150G` đúng `C6, S7`, tách thực dạy `Huy = T. Lộc 195G + T. Học 150G + TTTN 63G`, đổi chéo `QTM26 SQL ↔ CNTT25 SQL` giữa Triệu Bảo & Tuyết Anh `±0G`).
  2. **Hoán đổi chương trình HK2 ↔ HK3 (`CNTT26TH N1–2`):** Kéo sớm `Xử lý ảnh với Photoshop` (`120G`, C. Duyên) từ HK3 lên HK2; chuyển `LT HĐT C#` (`120G`, T. Học) sang HK3 (HK1 năm học 2027–2028).
  3. **KHGV HK2 & Web App (`hk2Data.json`, storage key `v7`):** Đã xếp 69/69 môn giảng dạy + 4 TTTN + 4 AVCN, qua kiểm định **5/5 bước = 0 lỗi** (0 trùng phòng, 0 trùng GV thật, bù đủ lễ `16/04` & `30/04–01/05`, xong sạch trước tháng 7: `K24 ≤ 06/06`, `K26 ≤ 04/07`, `K25 ≤ 18/07`).
  4. **HK1 (`initialData.json`, storage key `v3`):** Đã cập nhật lịch chính thức P.ĐT của T. Lương Xuân Quang (`VTHC26TH N1`, `P.4.5`, T14–T20 = 45G).
  5. **Đưa trọn bộ lên GitHub:** `AGENTS.md`, `.agents/skills/lap-khgv-cntt/`, `SYNC_LOG.md`, `khgv-files/`.
- **Lưu ý / Việc còn mở cho phiên sau:**
  - `K24 TTTN` hiện đang để 6 tuần đầu HK2 (`T24–T29`) — cần rà soát lại nếu P.ĐT yêu cầu xếp cuối kỳ (`T39–42 & T44–45`) theo TĐĐT dự thảo.
  - Phòng `4.10` hiện mượn cho duy nhất 1 lớp (`QTM26TH N1` PTTK HTTT của T. Nhân); phòng `tuyển sinh` còn trống 100%.
  - HK1: còn 1 số môn `unscheduled` cũ (như `VTHC26TH N2` của T. Quang) và cảnh báo lịch lễ `01/01/2027` cần theo dõi trước mốc `24/01/2027`.
  - **Gu trình bày:** Trả lời nhanh tự nhiên, báo cáo nhiều thông tin dùng **TUI khung hộp có màu theo cụm ngang** (`generative_ui`), câu chốt đặt trong khối `>`.

