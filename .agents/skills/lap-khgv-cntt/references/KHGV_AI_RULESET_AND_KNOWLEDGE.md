# BỘ QUY TẮC & CƠ SỞ TRI THỨC LẬP KẾ HOẠCH GIẢNG DẠY (KHGV) — KHOA CÔNG NGHỆ THÔNG TIN

> **Đơn vị:** Khoa Công nghệ Thông tin — Trường Trung cấp Kinh tế - Kỹ thuật số 2 (Đồng Nai)  
> **Mục đích tài liệu:** Cung cấp đầy đủ quy tắc nghiệp vụ, thuật toán tính tuần/tiết, cơ sở tri thức về Chương trình đào tạo (K2022 & K2026), Chuyên môn Giáo viên, Danh mục Phòng học (`TH`/`LT`) và Khuôn JSON chuẩn v1.0 để **bất kỳ AI nào (ChatGPT, Gemini, Claude, Antigravity...)** có thể đọc hiểu ngay và lập/cập nhật KHGV cho các học kỳ sau (HK2 2026–2027 và nhiều năm học tới) một cách nhanh chóng, chính xác và không trùng lịch.  
> **File dữ liệu đi kèm (machine-readable):** `khgv_knowledge_base.json` (nằm cùng thư mục).

---

## PHẦN 1 — QUY TRÌNH 6 BƯỚC ĐỂ AI LẬP KHGV MỘT HỌC KỲ MỚI

Khi nhận yêu cầu lập KHGV cho học kỳ mới (ví dụ: HK2 năm học 2026–2027, hoặc HK1/HK2 các năm sau), AI **BẮT BUỘC** thực hiện theo đúng 6 bước sau:

1. **Bước 1 — Chốt khung lịch học kỳ (`calendar`) từ file `TIẾN ĐỘ ĐÀO TẠO` của năm học đó:**
   - Xác định ngày Thứ 2 của Tuần 1 học kỳ (`startDate`, định dạng `YYYY-MM-DD`), tổng số tuần (`totalWeeks`), kỳ nghỉ dài nguyên tuần (`holidays` — Tết Nguyên đán ở HK1) và các ngày lễ nghỉ lẻ (`dayOffs` — 20/11, 01/01, 10/3 ÂL, 30/4–01/5...).
   - Đọc bảng quy ước **ngày học Mô đun Chuyên ngành (`MĐCN`)** của từng khóa (Năm 1, Năm 2, Năm 3) trong học kỳ đó.
2. **Bước 2 — Lập danh sách Môn học & Tách nhóm (`TH1`/`TH2`):**
   - Đối chiếu khóa học dùng **CTĐT K2022** (K24, K25) hay **CTĐT K2026 mới** (từ K26 trở đi) + danh sách môn trong file `PHANCONG` (nếu Giáo vụ đã cung cấp).
   - Kiểm tra **Sĩ số lớp (`SSL`)**: nếu sĩ số `<= 31 HS` giữ 1 nhóm (`group: "1"`); nếu `>= 32 HS` tách 2 nhóm (`group: "1"` và `"2"` — tức `TH1`, `TH2`) để vừa sức chứa phòng máy (~25–30 máy/phòng).
   - Đừng quên các lớp **Khoa bạn** học môn `Tin học căn bản (45G)` và lớp `VTHC` học `Tin học MOS / Tin học văn phòng (60G)`.
3. **Bước 3 — Xác định Loại phòng (`TH` / `LT` / `NONE` / `TRANSFER`) cho từng môn:**
   - Tra theo **Phần 4** hoặc đuôi nhãn `LT`/`TH` do Giáo vụ gắn trong tên môn (VD: `PTTK HTTT (TH1) LT` → phòng `LT`).
   - **QUY TẮC VÀNG:** TUYỆT ĐỐI KHÔNG tự đoán phòng `LT` hay `TH` bằng cách so sánh cột `theoryHours` và `practiceHours`. Nhiều môn có `30 LT / 45 TH` hoặc `15 LT / 30 TH` (như *PTTK HTTT*, *Nguyên lý HĐH*, *Kỹ năng làm việc nhóm*) vẫn dạy hoàn toàn ở phòng `LT`!
4. **Bước 4 — Phân công Giáo viên (hoặc đặt chỗ "Để hờ GV" nếu chưa chốt):**
   - Nếu Giáo vụ đã đưa bảng `PHANCONG` có sẵn tên GV → giữ đúng GV đó.
   - Nếu cần AI đề xuất GV → tra Ma trận Chuyên môn (**Phần 5**), ưu tiên cân bằng tải cho **GV Cơ hữu** quanh mức ~`360–368G/HK` (gồm cả Chủ nhiệm, Chức vụ, Thực tập DN), phần dôi dư phân cho **GV Thỉnh giảng / GV phối hợp chuyên môn**.
   - Nếu có môn **chưa có GV** → áp dụng **Cơ chế Để hờ GV (Phần 7)** để vẫn xếp được tuần, buổi, giữ chỗ phòng học mà không làm lỗi lịch hay nộp nhầm bản chính.
5. **Bước 5 — Xếp Buổi học (`scheduleSlot`), Chia tuần (`segments`) & Xếp Phòng (`room`) không trùng:**
   - Gán `scheduleSlot` nằm gọn trong ngày học `MĐCN` của khóa đó và phù hợp lịch rảnh (`avail`) của GV thỉnh giảng.
   - Tính số tuần chính xác bằng công thức **Phần 3** (xử lý đúng số tiết lẻ `5t` / `+2..3G` và tự động cắt đôi chặng nếu chạm kỳ nghỉ Tết).
   - Xếp phòng từ đúng 10 phòng chuẩn trong `DS PHÒNG.txt`, đảm bảo **0 trùng lịch Lớp**, **0 trùng lịch GV**, **0 trùng lịch Phòng** trên mọi cặp `(tuần, thứ, buổi)`.
6. **Bước 6 — Đóng gói JSON chuẩn v1.0 & Tự kiểm tra (Self-Check):**
   - Xuất đúng cấu trúc JSON tương thích 100% với Web App `khgv-web` (**Phần 7.2**).
   - Tự rà soát lại: tổng giờ từng GV, không trùng phòng, không trùng lớp, không trùng GV, các môn `AVCN` vào `chuyen-khoa`, các môn chưa có GV nằm trong đợt `du-kien-cho-gv` với `status: "unscheduled"`.

---

## PHẦN 2 — QUY TẮC LỊCH NĂM HỌC, NGÀY HỌC THEO KHÓA & TÁCH NHÓM

### 2.1. Cấu trúc Năm học & Học kỳ (52 tuần/năm)
- **Học kỳ I (HK1):**
  - Bắt đầu: Thứ Hai đầu tháng 9 (VD: `2025-09-08`, `2026-09-07`).
  - Độ dài: `23–26` tuần (gồm ~18–20 tuần học, 1–2 tuần Thi HK & Thi Văn hóa `THK & TVH`, và **3 tuần nghỉ Tết Nguyên đán** thường rơi vào Tuần 21–23 hoặc 22–24 tùy âm lịch).
- **Học kỳ II (HK2):**
  - Bắt đầu: Thứ Hai ngay sau kỳ nghỉ Tết Nguyên đán (VD năm 2026–2027: `2027-02-22` hoặc `2027-03-01` tùy chốt của Phòng Đào tạo).
  - Độ dài: `20–23` tuần (không có nghỉ Tết, nhưng có các ngày lễ lẻ như Giỗ Tổ Hùng Vương `10/3 ÂL`, `30/4–01/5`).
  - *Lưu ý đánh số tuần HK2:* Trên file Excel truyền thống, HK2 đánh số tuần tiếp nối (Tuần `26..47`). Trên Web App `khgv-web`, nên đánh số tuần từ `1..23` kèm `calendar.startDate` là ngày Thứ 2 đầu HK2 để Gantt tự sinh đúng ngày tháng dương lịch.

### 2.2. Quy ước Ngày học Chuyên ngành (`MĐCN`) theo Khóa
Theo `TIẾN ĐỘ ĐÀO TẠO 2026–2027`, trường chia ngày học giữa Văn hóa (VH) và Mô đun Chuyên ngành (MĐCN) để tránh kẹt phòng toàn trường:

| Khóa học (tính theo Năm học) | Ví dụ năm 2026–2027 | Học kỳ | Ngày học MĐCN (Khoa CNTT được xếp lịch) | Ngày học Văn hóa / Môn chung (KHÔNG xếp MĐCN) | Ghi chú đặc biệt |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **Khóa Năm 3** *(hệ 3 năm K2022)* | K24 (`LTMT24TH`, `CNTT24TH`, `QTM24TH`) | HK5 & HK6 | **Thứ 2, Thứ 3, Thứ 4** (`T2-3-4`) | Thứ 5, 6, 7 (`VH 12`) | HK6 học MĐCN ~11 tuần đầu (`W24..W34`), rồi đi **TTTN 6 tuần** (`W39..W42` & `W44..W45`, **né Tuần 38 `THK & TVH` và Tuần 43 `TTN THPT`**!). |
| **Khóa Năm 2** | K25 (`LTMT25TH`, `CNTT25TH`, `QTM25TH`) | HK3 & HK4 | **Thứ 5, Thứ 6, Thứ 7** (`T5-6-7`) | Thứ 2, 3, 4 (`VH 11`) | **Né Tuần 38 (`TVH`)** — nếu môn chạy xuyên qua W38 phải tách 2 chặng trước/sau W38! Nếu theo CTĐT K2026 (từ K26 lên Năm 2): **HK4 có TTTN**! |
| **Khóa Năm 1** *(mới tuyển)* | K26 (`LTMT26TH`, `CNTT26TH`, `QTM26TH` + khoa bạn) | **HK1** | **Thứ 2, Thứ 3** (`T2-3`) | Thứ 4, 5, 6, 7 (`VH 10 & MC`) | Tối đa `16G/tuần` (`SC2,3`) cho MĐCN mỗi nhóm. **Lưu ý:** Khóa Năm 1 có thể nghỉ Tết lệch (`W23..W25`) so với Năm 2–3 (`W21..W23`)! |
| **Khóa Năm 1** *(mới tuyển)* | K26 | **HK2 (Trước `TVH`)** | **Thứ 2, Thứ 3 & Sáng Thứ 4** (`T2-3 & S4`) | Chiều T4 & T5-6-7 (`VH 10 & MC`) | Tối đa `20G/tuần` (`SC2,3 + S4`) trong giai đoạn `W26..W37`. **KHÔNG xếp `C4` hay `T5-6-7` trước `TVH`!** |
| **Khóa Năm 1** *(mới tuyển)* | K26 | **HK2 (Sau `TVH`, trước `GDQP`)** | **Cả tuần (`T2..T7`)** *(VD `W39..W43`)* | Đã thi xong VH 10 ở Tuần 38 (`TVH`) | **Mở khóa cả tuần** trong 5 tuần `W39..W43` để đẩy nhanh môn trước khi **khóa cứng 4 tuần `GDQP` (`W44..W47`)**! |
| **Hệ BT (Bổ túc / Trung cấp 2 năm)** | VD `KTDN26BT`, `DCN26BT` | HK1..HK4 | Linh hoạt theo TDDT (thường cả tuần không vướng VH) | — | Khoa CNTT ít khi có lớp BT, chủ yếu dạy Tin học CB cho khoa bạn nếu có. |

> **Cảnh báo:** Đầu mỗi năm học mới, AI phải kiểm tra lại file `TIẾN ĐỘ ĐÀO TẠO` mới nhất (đọc đúng **vùng ô merge** từng khóa!) để nắm chính xác tuần nghỉ Tết từng khóa, tuần `TVH`, tuần `TTN THPT`, và tuần `GDQP`.

### 2.3. Quy tắc Tách nhóm Thực hành (`TH1` / `TH2`)
- **Ngưỡng tách nhóm:** Dựa trên sĩ số lớp (`SSL`) và sức chứa phòng máy (~25–30 máy/phòng):
  - `Sĩ số <= 31 HS`: **Không tách** — chỉ 1 nhóm (`group: "1"`). (VD: `LTMT24TH`: 20–21 HS, `QTM24TH`: 24–25 HS, `LTMT25TH`: 31 HS, `VTHC25TH`: 30 HS).
  - `Sĩ số >= 32 HS`: **Tách 2 nhóm** `TH1` (`group: "1"`) và `TH2` (`group: "2"`), chia đều sĩ số (VD: `CNTT24TH`: 41 → 20+21; `CNTT25TH`: 35 → 16+19; `QTM25TH`: 39 → 18+21; `LTMT26TH`: 45 → 22+23; `QTM26TH`: 50 → 25+25).
- **Lịch học song song giữa `TH1` và `TH2`:**
  - Nếu 2 nhóm học **cùng 1 buổi** (VD cùng `S5,6`), có thể xếp 2 GV khác nhau dạy 2 môn (hoặc cùng 1 môn ở 2 phòng khác nhau).
  - Nếu **cùng 1 GV** dạy cả `TH1` và `TH2` → bắt buộc xếp lệch buổi (VD: `TH1` học `S2,3` và `TH2` học `C2,3`, hoặc `TH1` học `T1→T9` xong rồi `TH2` học nối tiếp `T10→T18`).

### 2.4. Quy tắc 3 nhóm Môn học Đặc thù
1. **Thực tập tốt nghiệp (`TTTN`) / Thực tập sản xuất (`TTSX`):**
   - Trong CTĐT ghi `240G` (K2022) hoặc `160G` (K2026) là số giờ học sinh đi doanh nghiệp.
   - **Trên KHGV của Giáo viên:** Quy đổi thành **`63G` thực hành** (`theoryHours: 0, practiceHours: 63`) cho mỗi nhóm/lớp hướng dẫn, bố trí trong **6 tuần cuối học kỳ** (thanh Gantt ghi `6T x 12G = 72G` hoặc `6 tuần TTTN`), **KHÔNG xếp phòng học** (`roomType: "NONE"`, `room: ""`).
2. **Anh văn chuyên ngành (`AVCN` — 30 LT / 30 TH = 60G):**
   - Luôn chuyển sang **Khoa Văn hóa** giảng dạy: `teacherId: "khoa-van-hoa"`, `batchId: "chuyen-khoa"`, `status: "transfer"`, `room: ""` (không chiếm phòng Khoa CNTT).
3. **Môn Tin học dạy cho các Khoa bạn (`CĐT, ĐCN, KTML, CGKL, NSCM, KTDN, CBMA, NVNH, VTHC`):**
   - Các lớp kỹ thuật/kinh tế khác: học `Tin học căn bản` (`15 LT / 30 TH = 45G`), thường tách 2 nhóm (`TH1`, `TH2`), xếp `4G/tuần` (`11T x 4G = 44G`, lẻ 1t gộp buổi cuối 5t) hoặc `8G/tuần` (`6T x 8G = 48G`).
   - Riêng lớp `VTHC` (Văn thư hành chính): học `Tin học MOS` hoặc `Tin học văn phòng` (`15 LT / 45 TH = 60G`), thường do Thầy Lương Xuân Quang & Cô Nguyễn Thị Thu Phong phụ trách.

---

## PHẦN 3 — QUY TẮC TÍNH TUẦN, TIẾT LẺ, ĐỒNG GIẢNG, ĐỢT NỘP & ĐỊNH MỨC

### 3.1. Quy đổi Ký hiệu Buổi học (`scheduleSlot`)
- `S` = Sáng (**4 tiết**), `C` = Chiều (**4 tiết**), `SC` = Sáng + Chiều (**8 tiết**).
- Số `2..7` = Thứ 2 đến Thứ 7.
- Ví dụ chuẩn:
  - `S2` = 4G/tuần | `S2,3` = 8G/tuần | `SC2` = 8G/tuần | `S2,3,4` = 12G/tuần | `SC2,3` = 16G/tuần | `SC2,3,4` = 24G/tuần.
  - Hai chặng có buổi khác nhau: nối bằng dấu `;` (VD: `scheduleSlot: "C7;SC7"` — chặng 1 học `C7` = 4G/tuần, chặng 2 học `SC7` = 8G/tuần; mỗi phần tử trong `segments` ghi thêm `"slot": "C7"` / `"slot": "SC7"`).

### 3.2. Công thức Chia tuần & Xử lý Tiết lẻ (BẮT BUỘC CHÍNH XÁC)
Cho tổng số giờ của môn là $H$ và số tiết/tuần là $W$ (`hoursPerWeek`, bội số của 4). Đặt phần dư $r = H \bmod W$:

| Trường hợp phần dư $r$ | Số tuần vẽ trên thanh Gantt (`weeks`) | Giải thích thực tế giảng dạy | Ví dụ chuẩn thực tế tại Khoa |
| :--- | :--- | :--- | :--- |
| $r = 0$ | $H / W$ | Chia chẵn hoàn toàn. | `120G / 12G → 10T x 12G = 120G`<br>`60G / 4G → 15T x 4G = 60G` |
| $r \ge 4$ **HOẶC** ($W \le 4$ và $r \ge 3$) | $\lceil H / W \rceil$ (Làm tròn LÊN) | Đủ 1 buổi trở lên nên tính trọn thêm 1 tuần. | `105G / 12G (dư 9) → 9T x 12G = 108G`<br>`150G / 16G (dư 6) → 10T x 16G = 160G`<br>`60G / 8G (dư 4) → 8T x 8G = 64G`<br>`75G / 4G (dư 3) → 19T x 4G = 76G` |
| $r = 1$ | $\lfloor H / W \rfloor$ (Lấy phần nguyên) | **+1 tiết gộp vào buổi cuối thành 5 tiết**, kết thúc ngay trong `endWeek` (KHÔNG tràn tuần sau). | `45G / 4G (dư 1) → 11T x 4G = 44G` *(buổi cuối dạy 5t)*<br>`105G / 8G (dư 1) → 13T x 8G = 104G` *(buổi cuối dạy 5t)* |
| $2 \le r \le 3$ (với $W \ge 8$) | $\lfloor H / W \rfloor$ (Lấy phần nguyên) | Thanh chính giữ phần nguyên để bảng nộp P.ĐT không bị hiểu nhầm dư cả tuần; thực tế lớp học nốt `+2G` hoặc `+3G` ở tuần dạy kế tiếp (`endWeek + 1`, bỏ qua tuần lễ/Tết). | `75G / 12G (dư 3) → 6T x 12G = 72G` *(+3t tuần kế)*<br>`75G / 8G (dư 3) → 9T x 8G = 72G` *(+3t tuần kế)*<br>`90G / 8G (dư 2) → 11T x 8G = 88G` *(+2t tuần kế)* |

### 3.3. Quy tắc Né kỳ nghỉ Tết (`holidays`) & Ngày lễ lẻ (`dayOffs`)
- **Nghỉ nguyên tuần (`holidays`):** Nếu dải tuần của môn chạy băng qua kỳ nghỉ Tết (VD nghỉ Tuần 21–23), **BẮT BUỘC tách thành 2 `segments`**: chặng 1 kết thúc ở Tuần 20, chặng 2 tiếp tục từ Tuần 24. Không bao giờ vẽ thanh đè qua tuần nghỉ Tết!
- **Nghỉ lẻ 1 buổi / 1 ngày (`dayOffs`):** Khai báo chung ở `calendar.dayOffs` (VD: `20/11`, `01/01`, `10/3 ÂL`, `30/4`, `01/5`). Web App tự động trừ giờ buổi trùng ngày lễ khi tính tiến độ tuần cho Trưởng khoa.

### 3.4. Quy tắc Đồng giảng (2 đến 4+ GV cùng dạy 1 môn)
- **Ưu tiên tổng số tiết:** Khi tách đồng giảng (VD 1 môn `105G` chia `20G` cho Thầy A + `85G` cho Thầy B, hoặc `75G` chia `40G` + `35G`), bảo toàn chính xác `Tổng LT` và `Tổng TH` toàn môn (không cần ép tỷ lệ LT/TH từng người phải giống nhau; thường người dạy đầu nhận phần LT trước).
- **Xếp đợt nộp:** Nếu đồng giảng được lên kế hoạch ngay từ đầu học kỳ → đưa mỗi GV vào **Đợt chính tương ứng với loại GV** (`co-huu-chinh` cho GV cơ hữu, `hop-dong-chinh` cho GV hợp đồng).
- **Chuyển giao nối tiếp giữa tuần (Fractional Handoff):** Khi số giờ của GV trước không chia chẵn theo tuần (VD `20G` ở nhịp `12G/tuần` = `1.67` tuần), đánh dấu `startFrac` và `endFrac` trên phần tử `segments` để 2 thanh nối khít nhau bên trong tuần chuyển giao (`handoffWeek`), không sinh ra tuần dư ảo; GV cuối luôn chốt `endFrac = 1`.
- **Phòng học đồng giảng:** Tất cả các dòng đồng giảng của cùng `(className, subject, group)` **dùng chung 1 phòng học** và được miễn cảnh báo trùng phòng với nhau.

### 3.5. Quy tắc Bất biến Đợt nộp (`batches`) & Chuỗi Thay thế GV (`A → B → C`)
- **KHÔNG BAO GIỜ xóa hoặc sửa đè tên GV** trên bản nộp gốc (`co-huu-chinh`, `hop-dong-chinh`) sau khi đã trình ký Phòng Đào tạo!
- **Thêm GV mới giữa kỳ:** Tạo đợt bổ sung mới (`isSupplement: true`, VD `co-huu-bs-1`).
- **Đổi GV (`A → B`, hoặc tiếp tục `B → C`):**
  - Dòng của GV cũ giữ nguyên trong đợt gốc, nhưng cập nhật: `"activeInProgress": false`, `"supersededByBatchId": "<id_đợt_mới>"`, `"supersededByAssignmentId": "<id_dòng_mới>"`.
  - Tạo dòng mới cho GV thay thế trong **đợt bổ sung khác** (`isSupplement: true`) với: `"activeInProgress": true`, `"replacesAssignmentId": "<id_dòng_cũ>"`, `"isTeacherChanged": true`, `"changeNote": "Thay thầy/cô ..."`.
  - Chỉ **nút cuối cùng** trong chuỗi (`activeInProgress: true`) hiển thị trên `Tiến độ lớp` và tính vào Báo cáo Trưởng khoa.

### 3.6. Định mức Giờ chuẩn, Quy định Vượt giờ (Cả năm ≤ 200G) & Nhiệm vụ khác (`duties`)
*(Căn cứ thực tế bảng KHGV 2025–2027 + Thông tư 07/2017 & 28/2022/TT-BLĐTBXH về chế độ làm việc nhà giáo GDNN + Điều 107 Bộ luật Lao động 2019)*

- **1. Định mức giờ chuẩn GV Cơ hữu (Trình độ Trung cấp):**
  - **Giờ chuẩn giảng dạy cả năm:** **`432G/năm`** → chia 2 học kỳ: `standardHours` = **`216G/HK`**.
  - **Nghĩa vụ Học tập bồi dưỡng, NCKH:** **`96G/năm`** (`48G/HK`).
    - **QUY TẮC BẮT BUỘC:** Nếu GV **KHÔNG thực hiện NCKH `96G/năm`** (trong bảng ghi `Học tập bồi dưỡng, NCKH: Không tham gia = 0G`), thì **PHẢI dạy bù thêm `96G/năm` (`48G/HK`)** để đủ định mức → do đó `convertedStandardHours` (**Giờ chuẩn qui đổi HK**) tăng từ `216G` lên **`264G/HK`** (`= 216G + 48G`, tức **`528G/năm`**)!
    - Nếu GV **CÓ thực hiện NCKH / Học tập bồi dưỡng** (hoặc **Thực tập tại doanh nghiệp `48G`**, mỗi năm 1 lần), số giờ thực hiện được cộng vào cột **Nhiệm vụ khác** để khấu trừ vào phần nghĩa vụ phải dạy bù này (nhưng cột mẫu số `Giờ chuẩn qui đổi HK` vẫn giữ `264G` trên biểu mẫu trường).
    - Trường hợp đặc biệt nếu GV làm trọn `96G` NCKH cả năm (`48G/HK`) thì chỉ cần dạy `216G/HK` là đạt định mức và bắt đầu tính vượt giờ.
  - Công thức so sánh giờ chuẩn từng HK:
    $$\text{Tổng giờ HK} = \text{Giờ giảng trực tiếp} + \text{Tổng Nhiệm vụ khác}$$
    $$\text{Giờ vượt HK} = \text{Tổng giờ HK} - \text{Giờ chuẩn qui đổi HK (264G)}$$
    $$\%\text{ Vượt HK} = \frac{\text{Giờ vượt HK}}{\text{Giờ chuẩn HK (216G)}} \times 100\%$$
- **2. QUY TẮC TRẦN VƯỢT GIỜ CẢ NĂM (`≤ 200G/NĂM HỌC` — BẮT BUỘC BÙ TRỪ HK1 ↔ HK2):**
  - Theo luật lao động & quy chế trường, tổng giờ vượt (làm thêm giờ) của mỗi GV Cơ hữu **KHÔNG ĐƯỢC vượt quá `200 giờ chuẩn / năm học`** (trung bình `≤ 100G/HK`, tức tổng `≤ 364G/HK`).
  - **Cơ chế bù trừ liên học kỳ (rất quan trọng khi lập HK2!):**
    - Ở **HK1**, một GV cơ hữu có thể tạm vượt nhỉnh quá `100G` (VD năm 2026–2027: T.Ái vượt `101G`, T.Đức vượt `103.5G`, T.Hải vượt `103.5G`, T.Lộc vượt `101.5G`).
    - Khi lập **HK2**, AI **BẮT BUỘC phải đọc cột `Giờ vượt HK1`** của từng GV để tính **Trần tối đa được phép phân ở HK2**:
      $$\text{Trần vượt HK2} = 200 - \text{Giờ vượt HK1}$$
      $$\text{Tổng giờ tối đa HK2} = 264 + (200 - \text{Giờ vượt HK1}) = 464 - \text{Giờ vượt HK1}$$
    - *Ví dụ thực tế 2026–2027:* T.Ái vượt HK1 `101G` → HK2 tối đa chỉ được vượt `99G` (`Tổng ≤ 363G`); T.Hải vượt HK1 `103.5G` → HK2 tối đa chỉ được vượt `96.5G` (`Tổng ≤ 360.5G`); T.Tuấn vượt HK1 `96.5G` → HK2 có thể lên tới `103.5G` (`Tổng ≤ 367.5G`).
    - **Xử lý phần vượt trần:** Mọi giờ vượt trên `200G/năm` không được thanh toán vượt giờ, do đó khi chạm trần AI phải **tách phần giờ dư (đồng giảng hoặc nhóm `TH2`) chuyển sang GV Thỉnh giảng hoặc GV Đứng tên hợp đồng** tương ứng!
  - **Trần giờ giảng theo tuần:** Tổng giờ thực dạy của 1 GV không vượt quá **`40G/tuần`** (khuyến nghị `≤ 32G/tuần`).
- **3. Định mức Lãnh đạo trường tham gia giảng dạy tại Khoa:**
  - Hiệu trưởng (Nguyễn Thanh Phong): `35G/năm` → `standardHours: 17.5`, `convertedStandardHours: 17.5` *(giờ dư HK1 có thể chuyển sang HK2)*.
  - Trưởng phòng ĐT & ĐBCL (Lương Xuân Quang): `60G/năm` → `standardHours: 30`, `convertedStandardHours: 30` *(tổng vượt cả năm vẫn phải `≤ 200G`)*.
- **4. Định mức quy đổi Nhiệm vụ khác (`duties`):**
  - `chu_nhiem` (Chủ nhiệm lớp): **`67.5G`/lớp/HK** (áp dụng thống nhất từ năm học **2026–2027 trở đi** cho cả HK1 & HK2; các năm 2025–2026 trở về trước là `59G/HK`). *GV Hợp đồng cũng có thể nhận nhiệm vụ `chu_nhiem`.*
  - `chuc_vu`: Trưởng khoa CNTT (`Lê Quang Ái`) = **`65G/HK`** (`130G/năm`).
  - `thuc_tap_dn`: Thực tập tại doanh nghiệp = **`48G`** (mỗi GV cơ hữu tham gia **1 lần/năm học** — ai đã đi ở HK1 như T.Tuấn thì HK2 đặt `0G`).
  - `tap_su`: Thời gian tập sự (GV cơ hữu năm đầu, VD chế độ `85%` 2 tháng T9–T10) = **`43G`**.
  - `coi_thi`: Coi – chấm thi (theo phát sinh thực tế nếu có).

### 3.7. Quy tắc "GV Đứng tên Hợp đồng" vs "GV Thực dạy" (RÀNG BUỘC CỨNG CHỐNG TRÙNG LỊCH THẬT)
- Trong thực tế vận hành Khoa CNTT, khi GV Cơ hữu chạm trần `364G/HK`, một số môn/nhóm vẫn do GV Cơ hữu đó trực tiếp lên lớp nhưng ký hợp đồng dưới tên **GV Đứng tên phối hợp** (`realTeacherId` khác `teacherId`):
  - `Nguyễn Cao Thông` *(trước là Trần Khắc Sâm)* → GV thực dạy: **Lê Quang Ái**
  - `Võ Triệu Bảo` → GV thực dạy: **Trần Đào Minh Hải**
  - `Đỗ Văn Thiện` → GV thực dạy: **Bùi Đức Tuấn**
  - `Trần Văn Đại` → GV thực dạy: **Nguyễn Tấn Đức**
  - `Nguyễn Gia Huy` → GV thực dạy: **Nguyễn Thành Lộc** *(hoặc Lê Phạm Bá Học tùy môn)*
- **BẮT BUỘC khi AI kiểm tra trùng lịch Giáo viên:** Phải gộp toàn bộ lịch dạy theo **`GV Thực dạy`** (không chỉ theo `teacherId` đứng trên giấy)! Nếu tách riêng sẽ dẫn đến lỗi 1 GV Cơ hữu bị xếp đứng lớp 2 phòng cùng 1 buổi!
- **Lưu ý tải thực dạy tối đa:** Tuy không bị trần `364G` trên giấy, nhưng tổng giờ/tuần của 1 **GV Thực dạy** (hoặc GV Thỉnh giảng) KHÔNG ĐƯỢC vượt quá **`40G/tuần`** (khuyến nghị `<= 32G/tuần` để đảm bảo sức khỏe và còn thời gian di chuyển).

### 3.8. Cảnh báo các "Bẫy Quán tính" trong file Excel lịch sử (AI KHÔNG ĐƯỢC sao chép mù quáng)
Khi đọc các file nháp/lịch sử trong thư mục `APP_KHGV` và `TIẾN ĐỘ+KHGV`, AI phải nhận diện và **loại bỏ** các lỗi quán tính sau của người làm file thủ công:
1. **Tiêu đề cũ chưa sửa khi copy template:** VD `PHANCONG_HK2.xls` ghi tiêu đề `HK 2 NĂM HỌC 2025-2026` và tiêu đề cột `HK5/HK3/HK1` dù dữ liệu bên trong là cho HK2; `KHGV 26-27 HK2` có sheet Cơ hữu/Hợp đồng vẫn để tiêu đề `2025-2026` và lớp K23 cũ.
2. **Nhầm CTĐT K2022 sang Khóa K26:** File nháp `PHANCONG_HK2.xls` từng ghi môn của K2022 (*Cấu trúc MT, Photoshop*) cho lớp K26 — **SAI**, vì K26 trở đi bắt buộc học theo `PP CTDT KHOA CNTT K2026`!
3. **Phòng cũ ngoài `DS PHÒNG.txt`:** Các mã phòng `304..405`, `4.10`, `4.15`, `413` xuất hiện trong lịch sử đều là phòng cũ/không còn trong danh sách 10 phòng hiện hành (`DS PHÒNG.txt`).
4. **Thanh Gantt chạy xuyên tuần `TVH` (Tuần 38) hoặc `Tết`:** Trên Excel cũ hay gõ 1 dòng `15T x 8G` chạy thẳng — AI mới phải tách rõ 2 chặng né tuần nghỉ/tuần thi để tránh trùng tuần cuối.

---

## PHẦN 4 — CƠ SỞ TRI THỨC PHÒNG HỌC (`TH` vs `LT`) & MA TRẬN MÔN HỌC

### 4.1. Danh mục 10 Phòng học Chính thức (theo `DS PHÒNG.txt`)
Từ năm học 2026–2027, nhà trường chuyển ký hiệu phòng từ dạng 3 chữ số (`304, 305...`) sang dạng dấu chấm (`3.4, 3.5...`). AI **CHỈ ĐƯỢC XẾP** vào 10 phòng chuẩn sau (trừ khi Giáo vụ cung cấp danh sách phòng mới):

| Nhóm phòng | Mã phòng chuẩn (`room`) | `type` | Mã cũ (trước 2026) | Sức chứa khuyến nghị | Phòng "ruột" / Chuyên dùng theo thực tế Khoa |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Phòng Thực hành (6 phòng máy)** | **`3.4`** | `TH` | `304` | ~25–30 máy | **CSDL / Web PHP / Window / SQL** — Quen thuộc của *T.Hải, T.Triệu Bảo, C.Tuyết Anh* |
| | **`3.5`** | `TH` | `305` | ~25–30 máy | **Tin học CB / MOS / Kỹ thuật LT / SQL** — Quen thuộc của *T.Học, C.Quyên, C.Hạnh, C.Liên, T.Lộc* |
| | **`3.6`** | `TH` | `306` | ~25–30 máy | **Phòng Mạng / Quản trị mạng / Access / Window** — Quen thuộc của *T.Ái, T.Thông, T.Sâm* |
| | **`3.7`** | `TH` | `307` | ~25–30 máy | **Thiết kế Web / Lập trình Web / Lập trình HĐT** — Quen thuộc của *T.Tuấn, T.Thiện* |
| | **`4.5`** | `TH` | `405` | ~25–30 máy | **Linux / Đồ họa / Photoshop / Phần cứng / Tin CB** — Quen thuộc của *T.Đức, T.Đại, C.Duyên* |
| | **`2.6`** | `TH` | `206` | ~25–30 máy | **Tin học CB / MOS / Access / WebServer / Đa năng** — Quen thuộc của *T.Học, T.Triệu Bảo, C.Tuyết Anh, C.Nguyện* |
| **Phòng Lý thuyết (4 phòng)** | **`4.4`** | `LT` | `404` | ~35–45 chỗ | **Phần cứng máy tính (LT), Kỹ năng làm việc nhóm (LT), An toàn VSCN (LT), An toàn mạng (LT), Nguyên lý HĐH (LT)** |
| | **`3.8`** | `LT` | — | ~35–45 chỗ | **Phân tích thiết kế HTTT (LT), Nguyên lý HĐH (LT), Cấu trúc máy tính (LT)** |
| | **`3.9`** | `LT` | — | ~35–45 chỗ | **Phòng LT cho các môn đuôi `(LT)`** |
| | **`tuyển sinh`** | `LT` | — | ~35–45 chỗ | **Phòng LT dự phòng (chỉ dùng khi 3 phòng `4.4, 3.8, 3.9` đã kín slot)** |

### 4.2. Ma trận Phân loại Môn học → Loại phòng (`TH` / `LT`) & Chuyên môn
*(Tổng hợp từ dữ liệu thực tế 5 học kỳ 2024–2027 + `PHANCONG_HK2.xls` + `PP CTDT K2022 & K2026`)*

> **QUY TẮC CỨNG PHÂN LOẠI `TH` / `LT` (BẮT BUỘC — KHÔNG NGOẠI LỆ):**
> 1. **CHỈ những môn có gắn nhãn đuôi `LT` / `(LT)`** mới được xếp vào **4 phòng Lý thuyết** (`4.4, 3.8, 3.9, tuyển sinh`) — gồm nhóm 7 môn lý thuyết: *Phân tích thiết kế HTTT (LT)*, *Phần cứng máy tính (LT)*, *Kỹ năng làm việc nhóm (LT)*, *Nguyên lý hệ điều hành (LT)*, *Cấu trúc máy tính (LT)*, *An toàn vệ sinh công nghiệp (LT)*, *An toàn mạng (LT)*.
> 2. **TẤT CẢ các môn chuyên môn & tin học còn lại** — bao gồm cả **Cơ sở dữ liệu (TH)**, **Lắp ráp và cài đặt máy tính (TH)**, **Cấu trúc dữ liệu & giải thuật (TH)**, **Kỹ thuật lập trình (TH)**, các môn Lập trình, Mạng, SQL, Tin học căn bản, Tin học MOS... — **BẮT BUỘC gắn đuôi `(TH)` và CHỈ ĐƯỢC XẾP vào 6 phòng máy Thực hành** (`3.4, 3.5, 3.6, 3.7, 4.5, 2.6`). **TUYỆT ĐỐI KHÔNG** đẩy môn `(TH)` sang phòng `LT` để giải tỏa kẹt phòng!
> 3. **Quy ước ghi tên môn:** Trong file KHGV và JSON đầu ra, gắn rõ hậu tố `(TH)` hoặc `(LT)` ở cuối tên môn học (trừ `Thực tập tốt nghiệp/sản xuất` và `Anh văn chuyên ngành` chuyển khoa) để Giáo vụ & Giảng viên nhận diện ngay loại phòng. *(Chú ý phân biệt hậu tố loại phòng `(TH)` ở cuối tên môn với ký hiệu nhóm `(TH1)`/`(TH2)` trong bảng phân công cũ!)*

| STT | Tên môn chuẩn hóa | Biến thể tên hay gặp | Số giờ chuẩn (LT/TH=Tổng) | Loại phòng mặc định | Phòng ưu tiên | GV Dạy chính (Ưu tiên 1) | GV Dự bị / Phối hợp |
| :-: | :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| 1 | **Tin học căn bản** | Tin học, Tin học CB, TIN HỌC CƠ BẢN | 15/30 = 45G | `TH` | `3.5, 2.6, 4.5` | T.Học, T.Lộc, T.Đức, C.Quyên | T.Đại, T.Kiệt, C.Hạnh, C.Nguyện, T.Quang, C.Thu Phong |
| 2 | **Tin học MOS** | TH MOS, Tin học Mos | 15/45 = 60G | `TH` | `2.6, 3.5, 3.4` | T.Học, T.Lộc, C.Quyên, C.Nguyện, C.Hạnh | T.Kiệt, T.Quang, C.Thu Phong *(lớp VTHC)* |
| 3 | **Tin học văn phòng** *(K2022)* | TIN HỌC VĂN PHÒNG | 45/75 = 120G *(hoặc 60G VTHC)* | `TH` | `3.5, 2.6, 4.5` | T.Kiệt, T.Học, T.Lộc, C.Quyên | T.Quang, C.Thu Phong *(lớp VTHC)* |
| 4 | **Kỹ thuật lập trình (TH)** *(K2026)* | Kỹ thuật lập trình | 30/30 = 60G | **`TH`** | `3.5, 3.4, 2.6` | C.Liên, T.Học, C.Nguyện, C.Hạnh | T.Kiệt |
| 5 | **Lập trình căn bản** *(K2022)* | Lập trình căn bản | 30/45 = 75G | `TH` | `3.5, 2.6` | T.Học, T.Lộc, T.Đại, T.Kiệt | C.Liên |
| 6 | **Cấu trúc dữ liệu & giải thuật** | CTDL VÀ GIẢI THUẬT, CTDL & GT | 30/45 = 75G | `TH` | `3.6, 2.6, 3.5` | C.Quyên, C.Liên, T.Thanh Tuấn, T.Ái | T.Thiên Bảo, T.Học, C.Tuyết Anh, T.Sâm |
| 7 | **Lập trình hướng đối tượng** | Lập trình HĐT (Console/C++/C#) | 30/45=75G *(hoặc 30/30=60G, 15/45=60G)* | `TH` | `3.7, 4.5, 3.4` | T.Đức, T.Học, T.Thiện, T.Đại | T.Tuấn |
| 8 | **Lập trình Windows** | Lập trình Window (C#.Net) | 45/105=150G *(LTMT)* / 45/75=120G *(CNTT)* | `TH` | `3.6, 3.4` | T.Ái, T.Hải, T.Triệu Bảo | T.Thông |
| 9 | **Lập trình Web** | Lập trình Web (ASP.Net) | 45/75=120G *(hoặc 40/80=120G)* | `TH` | `3.7` | T.Tuấn | T.Thiện |
| 10 | **Thiết kế Web** | Thiết kế trang WEB, TKW | 30/75=105G *(K22)* / 30/60=90G *(K26)* | `TH` | `3.7` | T.Tuấn, T.Thiện | T.Hải |
| 11 | **Lập trình PHP & MySQL** | PHP & MYSQL, LT PHP&MYSQL | 45/60=105G *(K22)* / 30/60=90G *(K26)* | `TH` | `3.4, 2.6, 3.7` | T.Hải, T.Triệu Bảo | T.Thiện, T.Văn Nguyên |
| 12 | **Lập trình quản lý** *(K2022)* | LT QUẢN LÝ, LTQL | 30/75 = 105G | `TH` | `3.4, 3.6, 3.5` | C.Tuyết Anh, T.Thông, T.Ái | — |
| 13 | **Lập trình trực quan Access** *(K2022)* | LT trực quan Access | 30/90 = 120G | `TH` | `2.6, 3.5` | C.Tuyết Anh, T.Thiên Bảo | — |
| 14 | **Cơ sở dữ liệu (TH)** | CSDL | 30/45 = 75G | **`TH`** | `3.4, 3.5, 2.6` | T.Hải, T.Học, C.Liên, C.Tuyết Anh, T.Nhân | T.Thanh Phong, T.Thiên Bảo, T.Thắng |
| 15 | **Hệ quản trị CSDL (MS SQL Server)** | HQT CSDL SQL, QTCSDL với SQL cơ bản | 30/45 = 75G | `TH` | `3.4, 2.6, 3.5, 3.6` | C.Tuyết Anh, C.Duyên, C.Liên | T.Thắng |
| 16 | **Hệ quản trị CSDL MS Access** *(K2022)* | HQT CSDL MS Access | 30/75 = 105G | `TH` | `3.6` | T.Thông, T.Sâm | T.Ái |
| 17 | **Mạng căn bản** | MẠNG CĂN BẢN | 30/30=60G *(K22)* / 15/45=60G *(K26)* | `TH` | `3.6` | C.Duyên, T.Ái | T.Thanh Phong |
| 18 | **Mạng máy tính** | MẠNG MÁY TÍNH | 30/45=75G *(K22)* / 15/45=60G *(K26)* | `TH` | `3.6, 2.6, 3.5` | T.Ái, C.Sanh, C.Nguyện | C.Duyên |
| 19 | **Quản trị mạng** | QUẢN TRỊ MẠNG | 45/75=120G / 36/84=120G / 40/80=120G | `TH` | `3.6` | T.Ái, T.Thông | T.Sâm |
| 20 | **Thiết kế, xây dựng mạng LAN** | TK XD MẠNG LAN | 40/50=90G *(K22)* / 30/60=90G *(K26)* | `TH` | `3.6, 2.6` | T.Triệu Bảo, T.Ái | T.Sâm, T.Học |
| 21 | **Công nghệ mạng không dây** | CN MẠNG KHÔNG DÂY | 30/45=75G *(K22)* / 30/60=90G *(K26)* | `TH` | `3.4, 3.7` | T.Hải, T.Triệu Bảo | T.Văn Nguyên |
| 22 | **QTHT WebServer và MailServer** | QTHT Web và Mail | 40/65=105G *(K22)* / 30/60=90G *(K26)* | `TH` | `3.4, 2.6` | T.Triệu Bảo, T.Hải | — |
| 23 | **Hệ điều hành Windows Server** | HĐH WINDOWS SERVER | 30/75=105G *(K22)* / 30/90=120G *(K26)* | `TH` | `4.5, 3.4, 3.5` | T.Lộc, C.Liên, T.Học, T.Huy | T.Đông Nam |
| 24 | **Hệ điều hành Linux** *(K2022)* | HĐH LINUX | 30/60 = 90G | `TH` | `4.5` | T.Đức, T.Đại | — |
| 25 | **Lắp ráp và cài đặt máy tính (TH)** | LRCĐMT, LR CĐ MT | 30/60=90G *(K22)* / 30/45=75G *(K26)* | **`TH`** | `4.5, 3.5, 2.6` | T.Lộc, T.Đức, T.Đại, T.Huy | C.Nguyện |
| 26 | **Đồ họa ứng dụng** | Đồ hoạ ứng dụng | 45/75=120G / 15/30=45G / 30/60=90G | `TH` | `4.5, 3.7` | C.Duyên | — |
| 27 | **Xử lý ảnh với Photoshop** | XỬ LÝ ẢNH | 30/45=75G *(K22)* / 15/45=60G *(K26)* | `TH` | `4.5, 3.5` | C.Duyên | — |
| 28 | **Xây dựng hệ thống camera quan sát** *(Mới K2026)* | Camera quan sát | 15/45 = 60G | `TH` | `3.6, 4.5` | *(Môn mới — Đề xuất: T.Ái, T.Lộc, T.Đức hoặc Để hờ GV)* | T.Triệu Bảo |
| 29 | **Phân tích thiết kế HTTT** | PTTK HTTT, PTTKHTTT | 30/45 = 75G | **`LT`** | `3.8, 4.4, 3.9` | C.Liên, T.Thanh Tuấn, T.Thiên Bảo, T.Học | T.Thắng, T.Nhân |
| 30 | **Nguyên lý hệ điều hành** *(K2022)* | Nguyên lý HĐH | 30/45 = 75G | **`LT`** | `4.4, 3.8, 3.9` | T.Thanh Tuấn, C.Liên, C.Sanh | T.Thắng, T.Đông Nam |
| 31 | **Cấu trúc máy tính** *(K2022)* | CẤU TRÚC MÁY TÍNH | 30/30=60G *(CNTT)* / 45/45=90G *(QTM)* | **`LT`** | `3.8, 3.9, 4.4` *(hoặc `3.7`)* | T.Tuấn, T.Thiện | — |
| 32 | **Phần cứng máy tính** | PHẦN CỨNG MT | 30/30 = 60G | **`LT`** | `4.4, 3.8, 3.9` *(hoặc `4.5`)* | T.Đức, T.Đại | — |
| 33 | **Kỹ năng làm việc nhóm** | KN LÀM VIỆC NHÓM | 15/30=45G *(K22)* / 15/15=30G *(K26)* | **`LT`** | `4.4, 3.8, 3.9, tuyển sinh` | T.Đức, T.Lộc, T.Đại | — |
| 34 | **An toàn vệ sinh công nghiệp** *(K2022)* | An toàn VSCN | 30/0 = 30G | **`LT`** | `4.4, 3.8, 3.9` | T.Đức, T.Học | — |
| 35 | **An toàn mạng** | An toàn mạng | 30/30 = 60G | **`LT`** | `4.4, 3.8, 3.9` | T.Lộc, T.Đại | T.Thắng |
| 36 | **Thực tập tốt nghiệp / Thực tập SX** | TTTN, TTSX | 0/63 = 63G *(GV hướng dẫn)* | **`NONE`** | *(Không dùng phòng)* | C.Duyên, T.Học | Các GV cơ hữu |
| 37 | **Anh văn chuyên ngành** | AVCN | 30/30 = 60G | **`TRANSFER`** | *(Khoa Văn hóa tự xếp)* | Khoa Văn hóa (`khoa-van-hoa`) | — |

### 4.3. Thuật toán Xếp Phòng Không Trùng (Conflict-Free Room Allocation)
Khi xếp phòng cho toàn bộ học kỳ (hoặc chỉ xếp phòng khi đã có sẵn GV & lịch tuần):
1. **Xác định tập phòng ứng viên:**
   - `roomType === "TH"` → chỉ chọn trong `["3.4", "3.5", "3.6", "3.7", "4.5", "2.6"]`.
   - `roomType === "LT"` → chỉ chọn trong `["4.4", "3.8", "3.9", "tuyển sinh"]`.
   - `roomType === "NONE"` hoặc `"TRANSFER"` → để `room: ""`.
2. **Sắp xếp thứ tự ưu tiên phân bổ:** Xếp trước các môn dài tuần / nhiều buổi (`hoursPerWeek >= 12`, kéo dài 10–15 tuần) → rồi mới đến các môn ngắn (`4G/tuần`).
3. **Kiểm tra xung đột theo từng slot nguyên tử:**
   - Mỗi dòng phân công chiếm tập hợp các bộ 3 `(week, day, session)` (`day ∈ {2..7}`, `session ∈ {'S', 'C'}`) trên toàn bộ các `segments` của nó.
   - Hai phân công được phép trùng phòng **DUY NHẤT** khi chúng là **đồng giảng của cùng 1 nhóm lớp & môn học** (`className + subject + group`).
4. **Điểm ưu tiên chọn phòng (Heuristic):**
   - `+100 điểm`: Phòng đang dùng bởi dòng đồng giảng cùng môn/lớp (bắt buộc ưu tiên).
   - `+30 điểm`: Phòng nằm trong danh sách `preferredRooms` của môn hoặc của GV đó (VD T.Ái → `3.6`, T.Tuấn → `3.7`, T.Hải → `3.4`, T.Đức → `4.5`).
   - `+20 điểm`: Phòng mà GV đó đã có môn khác trong cùng học kỳ (giúp GV không phải chạy nhiều tầng).
   - `+10 điểm`: Phòng `4.4 / 3.8 / 3.9` ưu tiên trước phòng `tuyển sinh` (để dành phòng `tuyển sinh` khi cao điểm).
5. **Nếu hết phòng trống ở slot đó:** KHÔNG cố nhét gây trùng! Ghi cảnh báo rõ `(week, day, session)` bị thiếu phòng và đề xuất đổi buổi học (`S ↔ C` hoặc sang ngày khác trong khung `MĐCN` của khóa).
6. **Kỹ thuật tối ưu 6 phòng máy `TH` khi cao điểm (đã chứng minh thực nghiệm 100% `TH` trong 6 phòng ở HK2 2026–2027):** Khi Khóa Năm 3 (`T2-3-4`) và Khóa Năm 1 (`T2-3 & S4`) trùng ngày đầu tuần, tuyệt đối **KHÔNG** đẩy môn `TH` sang phòng `LT`! Thay vào đó, áp dụng 3 đòn bẩy hợp lệ để nhét trọn 100% môn `TH` vào 6 phòng máy (`3.4, 3.5, 3.6, 3.7, 4.5, 2.6`):
   - **Tăng tốc Khóa Năm 3 ở `W1..W7` (tận dụng `W1..W2` trước khi K26 nhập học + tận dụng `C4` Chiều Thứ 4 mà K26 không học):** VD `QTM24` chạy `SC2,3,4` (`W1..W5`), `LTMT24` chạy `S2,3,4, C4` (`W1..W7`) để mở sớm phòng `3.7` từ `W6` và `3.6 C2,3` xuyên suốt `W3..W14`.
   - **Canh sóng chẵn `6T + 6T = 12T` (`W3..W8` & `W9..W14`):** Tránh xếp nhiều môn `9T` làm rơi các đuôi `3T` vụn không đủ xếp môn `45G`.
   - **Giải phóng `W16..W20` cho K26 bằng tuần riêng của K25 (`W21..W22` khi K26 đi GDQP):** Đưa các tuần kết thúc của K25 (T5–T7) ra `W21..W22` để mở tối đa 6 phòng `TH` trong 5 tuần vàng `W16..W20` cho K26 chính khóa & Khoa bạn.

---

## PHẦN 5 — HỒ SƠ CHUYÊN MÔN GIÁO VIÊN KHOA CNTT

### 5.1. Đội ngũ Giáo viên Cơ hữu & Lãnh đạo (`type: "co_huu"`)

| `id` (chuẩn JSON) | Họ và tên | `shortName` | Định mức HK (`std` / `conv`) | Môn chuyên môn chính | Phòng quen | Vai trò / Cặp phối hợp khi vượt trần ~365G |
| :--- | :--- | :---: | :---: | :--- | :---: | :--- |
| `le-quang-ai` | **Lê Quang Ái** | `T.Ái` | `216 / 264` | Quản trị mạng, Mạng máy tính, Lập trình Window, CTDL&GT, TK XD Mạng LAN, LT Quản lý | `3.6` | **Trưởng khoa (`+65G`)**. Cặp phối hợp: **Nguyễn Cao Thông** *(hoặc Trần Khắc Sâm)*. |
| `nguyen-tan-duc` | **Nguyễn Tấn Đức** | `T.Đức` | `216 / 264` | HĐH Linux, Tin học CB, Lắp ráp CĐMT, Phần cứng MT, An toàn VSCN, KN làm việc nhóm, Lập trình HĐT | `4.5, 4.4` | Hay CN `QTM24TH`. Cặp phối hợp: **Trần Văn Đại**. |
| `bui-duc-tuan` | **Bùi Đức Tuấn** | `T.Tuấn` | `216 / 264` | Thiết kế Web, Lập trình Web, Cấu trúc máy tính | `3.7` | Hay CN `CNTT25TH`. Cặp phối hợp: **Đỗ Văn Thiện**. |
| `tran-dao-minh-hai` | **Trần Đào Minh Hải** | `T.Hải` | `216 / 264` | Cơ sở dữ liệu, Lập trình PHP & MySQL, CN Mạng không dây, Lập trình Window, QTHT Web&Mail, Thiết kế Web | `3.4, 3.7` | Hay CN `LTMT24TH`. Cặp phối hợp: **Võ Triệu Bảo**. |
| `le-pham-ba-hoc` | **Lê Phạm Bá Học** | `T.Học` | `216 / 264` | Tin học CB, Tin học MOS, Tin học VP, PTTK HTTT, Lập trình HĐT, Lập trình CB, Kỹ thuật LT, HĐH Windows Server, An toàn VSCN, TTSX | `2.6, 3.5` | Cơ hữu mới (từ HK1 26-27; tập sự 85% T9-T10). Đa năng, gánh tải rất tốt. |
| `nguyen-thanh-loc` | **Nguyễn Thành Lộc** | `T.Lộc` | `216 / 264` | Lắp ráp CĐMT, Tin học CB, Tin học MOS, An toàn mạng, HĐH Windows Server, KN làm việc nhóm | `4.4, 4.5, 3.5` | Cơ hữu mới (từ HK1 26-27), hay CN `LTMT25TH`. Cặp phối hợp: **Nguyễn Gia Huy**. |
| `nguyen-thanh-phong` | **Nguyễn Thanh Phong** | `T.Phong` | `17.5 / 17.5` | Cơ sở dữ liệu, Mạng căn bản | `3.4, 3.5` | **Hiệu trưởng** (giờ vượt chuyển HK2). |
| `luong-xuan-quang` | **Lương Xuân Quang** | `T.Quang` | `30 / 30` | Tin học văn phòng, Tin học CB, TH MOS (lớp VTHC) | `2.6, 3.5` | **Trưởng phòng ĐT & ĐBCL**. Hay đồng giảng cùng **Nguyễn Thị Thu Phong**. |

### 5.2. Đội ngũ Giáo viên Hợp đồng / Thỉnh giảng (`type: "hop_dong"`)

| `id` (chuẩn JSON) | Họ và tên | `shortName` | Nhóm | Môn chuyên môn chính | Phòng quen | Khung rảnh lịch sử (`avail`) | Ghi chú |
| :--- | :--- | :---: | :---: | :--- | :---: | :---: | :--- |
| `pham-thi-duyen` | **Phạm Thị Duyên** | `C.Duyên` | TG thực dạy | **TTTN / TTSX (chủ lực)**, Đồ họa ứng dụng, Xử lý ảnh Photoshop, Mạng CB, Mạng MT, HQT CSDL SQL | `4.5, 3.6, 3.5` | `S2,3,4`, `C2,3,4` | Chuyên phụ trách mảng Đồ họa & hướng dẫn TTTN. |
| `nguyen-thi-tuyet-anh` | **Nguyễn Thị Tuyết Anh** | `C.T.Anh` | TG thực dạy | **HQT CSDL SQL Server**, Lập trình quản lý, Lập trình trực quan Access, CTDL&GT | `3.4, 2.6, 3.5` | `S2,3,4`, `C2,3,4`, `S5`, `S7` | Chủ lực mảng SQL & Access. |
| `vo-thi-kim-lien` | **Võ Thị Kim Liên** | `C.Liên` | TG thực dạy | **Kỹ thuật lập trình**, PTTK HTTT, Nguyên lý HĐH, HQT CSDL SQL, HĐH Windows Server, CTDL&GT | `3.5, 3.8, 4.4, 3.4` | `C6`, linh hoạt T2-T6 | Dạy tốt cả `LT` lẫn `TH`. |
| `nguyen-thanh-tuan` | **Nguyễn Thanh Tuấn** | `T.Th.Tuấn` | TG thực dạy | Nguyên lý HĐH, PTTK HTTT, CTDL&GT, Tin học CB | `4.4, 3.8` | `S6, C6` | Chuyên mảng môn lý thuyết/cơ sở. |
| `cao-hung-thien-bao` | **Cao Hùng Thiên Bảo** | `T.Th.Bảo` | TG thực dạy | Cơ sở dữ liệu, PTTK HTTT, Lập trình trực quan Access, CTDL&GT | `3.8, 4.4, 3.4, 2.6` | `S6` | Mạnh CSDL & PTTK HTTT. |
| `dao-thuy-ha-quyen` | **Đào Thụy Hạ Quyên** | `C.Quyên` | TG thực dạy | Tin học CB, Tin học MOS, Tin học VP, CTDL&GT | `3.5, 2.6, 4.5` | `S3, C3, C4` | Chủ lực Tin học & CTDL. |
| `tran-nhu-nguyen` | **Trần Như Nguyện** | `C.Nguyện` | TG thực dạy | Mạng máy tính, Tin học MOS, Kỹ thuật LT, Tin học CB, Lắp ráp CĐMT | `3.4, 2.6, 3.8` | Linh hoạt | TG mới từ 2026–2027. |
| `vu-thi-hanh` | **Vũ Thị Hạnh** | `C.Hạnh` | TG thực dạy | Kỹ thuật lập trình, Tin học MOS, Tin học CB | `3.5, 3.8` | `S3` | TG mới từ 2026–2027. |
| `hoang-van-nhan` | **Hoàng Văn Nhân** | `T.Nhân` | TG thực dạy | PTTK HTTT, Cơ sở dữ liệu, Nguyên lý HĐH | `3.8, 4.4` | Linh hoạt | TG mới/quay lại 2026–2027. |
| `cao-thi-hong-sanh` | **Cao Thị Hồng Sanh** | `C.Sanh` | TG thực dạy | Mạng máy tính, Nguyên lý HĐH | `2.6, 4.4, 3.5` | `S6, C6` | — |
| `trinh-dinh-thang` | **Trịnh Đình Thắng** | `T.Thắng` | TG thực dạy | PTTK HTTT, Cơ sở dữ liệu, HQT CSDL, Nguyên lý HĐH, An toàn mạng | `3.7, 3.8, 4.5` | `C7` | — |
| `mai-luu-anh-kiet` | **Mai Lưu Anh Kiệt** | `T.Kiệt` | TG / Cơ hữu dự nguồn | Tin học CB, Tin học VP, Tin học MOS, Kỹ thuật LT, Lập trình CB | `3.5, 4.5, 2.6` | `S3,4`, `C3,4` | Kiểm tra lại trạng thái công tác từng HK. |
| `nguyen-cao-thong` | **Nguyễn Cao Thông** | `T.Thông` | Phối hợp *(T.Ái)* | HQT CSDL MS Access, Quản trị mạng, Lập trình quản lý | `3.6` | `C2,3,4`, `SC5,6,S7` | Phối hợp chuyên môn với T.Ái. |
| `tran-van-dai` | **Trần Văn Đại** | `T.Đại` | Phối hợp *(T.Đức)* | Tin học CB, KN làm việc nhóm, Lắp ráp CĐMT, Phần cứng MT, An toàn mạng, Lập trình HĐT, HĐH Linux | `4.5, 3.5, 4.4` | `S2, C2`, `S3,4, C4` | Phối hợp chuyên môn với T.Đức. |
| `do-van-thien` | **Đỗ Văn Thiện** | `T.Thiện` | Phối hợp *(T.Tuấn)* | Cấu trúc máy tính, Thiết kế Web, Lập trình HĐT (Console), PHP & MySQL | `3.7` | `C2,3,4`, `S5,6,7` | Phối hợp chuyên môn với T.Tuấn. |
| `vo-trieu-bao` | **Võ Triệu Bảo** | `T.Bảo` | Phối hợp *(T.Hải)* | QTHT Web&Mail, CSDL, PHP & MySQL, CN Mạng không dây, Lập trình Window, TK XD Mạng LAN | `3.4, 2.6` | `S2,3`, `C2,3`, `C5,6` | Phối hợp chuyên môn với T.Hải. |
| `nguyen-gia-huy` | **Nguyễn Gia Huy** | `T.Huy` | Phối hợp *(T.Lộc)* | HĐH Windows Server | `4.5` | Theo lịch T.Lộc | Phối hợp chuyên môn với T.Lộc. |
| `nguyen-thi-thu-phong` | **Nguyễn Thị Thu Phong** | `C.Thu Phong` | Phối hợp *(T.Quang)* | Tin học văn phòng, TH MOS, Tin học CB (lớp VTHC) | `3.5, 4.5` | Theo lịch T.Quang | Phối hợp cùng T.Quang. |
| `tran-khac-sam` | **Trần Khắc Sâm** | `T.Sâm` | TG cũ *(T.Ái)* | CTDL&GT, Quản trị mạng, TK XD Mạng LAN, HQT CSDL MS Access | `3.6` | `S2,3,4`, `C2,3,4` | Các năm trước phối hợp T.Ái. |
| `mai-hoai-vuong-linh` / `nguyen-thi-lan` / `dao-thi-duyen` | **GV Chủ nhiệm HĐ** | `C.Linh` / `C.Lan` / `C.Đ.Duyên` | Chủ nhiệm | Chỉ nhận nhiệm vụ `chu_nhiem` (`67.5G` / `59G`) | — | — | Không xếp môn dạy chuyên ngành. |

---

## PHẦN 6 — CHƯƠNG TRÌNH ĐÀO TẠO (CHUYỂN TIẾP K2022 → K2026)

AI phải kiểm tra **Khóa học** để chọn đúng bảng môn học!

### 6.1. Chương trình K2022 (Áp dụng cho Khóa K24, K25 — học 6 HK chuyên môn)
| Ngành | HK1 | HK2 | HK3 | HK4 | HK5 | HK6 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`LTMT`** | Tin học (45)<br>TH Văn phòng (120)<br>LT Căn bản (75) | Phần cứng MT (60)<br>CTDL & GT (75)<br>AVCN (60 - VH) | Mạng căn bản (60)<br>LT HĐT (75)<br>CSDL (75)<br>Đồ họa ứng dụng (120) | Thiết kế Web (105)<br>PHP & MySQL (105)<br>Quản trị mạng (120) | HQT CSDL SQL (75)<br>LT Window (150)<br>LT Web (120) | **LT Quản lý (105)**<br>**Thực tập SX (63G GV)** |
| **`CNTT`** | Tin học (45)<br>TH Văn phòng (120)<br>LT Căn bản (75) | Cấu trúc MT (60)<br>KN Làm việc nhóm (45)<br>CTDL & GT (75)<br>Xử lý ảnh PS (75) | Lắp ráp CĐMT (90)<br>Nguyên lý HĐH (75)<br>AVCN (60 - VH)<br>CSDL (75)<br>LT HĐT Console (60) | Mạng máy tính (75)<br>HĐH Win Server (105)<br>PTTK HTTT (75)<br>QTCSDL SQL CB (75) | HQT CSDL Access (105)<br>Thiết kế trang Web (105)<br>LT Windows (120) | **HĐH Linux (90)**<br>**LT PHP & MySQL (105)**<br>**Thực tập TN (63G GV)** |
| **`QTM`** | Tin học (45)<br>TH Văn phòng (120)<br>LT Căn bản (75) | Cấu trúc MT (90)<br>Lắp ráp CĐMT (90) | Mạng máy tính (75)<br>Nguyên lý HĐH (75)<br>CSDL (75)<br>HQT CSDL SQL (75)<br>AVCN (60 - VH) | PTTK HTTT (75)<br>Quản trị mạng (120)<br>TK XD Mạng LAN (90)<br>CN Mạng ko dây (75) | An toàn VSCN (30)<br>QTHT Web&Mail (105)<br>An toàn mạng (60)<br>LT Trực quan Access (120)<br>Đồ họa ứng dụng (45) | **Thiết kế Web (105)**<br>**Thực tập TN (63G GV)** |

### 6.2. Chương trình K2026 MỚI (Áp dụng từ Khóa K26, K27, K28... — 20 tháng gói trong 4 HK chuyên môn; HK5 & HK6 chỉ học Văn hóa!)
| Ngành | HK1 | HK2 | HK3 | HK4 *(Hoàn tất nghề!)* |
| :--- | :--- | :--- | :--- | :--- |
| **`LTMT`** | Tin học (45)<br>Tin học Mos (60)<br>Kỹ thuật lập trình (60) | Phần cứng MT (60)<br>Mạng căn bản (60)<br>CTDL & GT (75)<br>LT HĐT C++ (75)<br>CSDL (75)<br>AVCN (60 - VH) | Đồ họa ứng dụng (90)<br>Thiết kế Web (90)<br>HQT CSDL SQL (75)<br>Quản trị mạng (120) | LT Window C#.Net (150)<br>LT Web ASP.Net (120)<br>**Thực tập TN (63G GV / 160G HS)** |
| **`CNTT`** | Tin học (45)<br>Tin học Mos (60)<br>Kỹ thuật lập trình (60)<br>Lắp ráp CĐMT (75)<br>CTDL & GT (75) | KN Làm việc nhóm (30)<br>Mạng máy tính (60)<br>AVCN (60 - VH)<br>CSDL (75)<br>LT HĐT C# (60) | Xử lý ảnh PS (60)<br>HĐH Win Server (120)<br>Thiết kế Web (90)<br>PTTK HTTT (75) | QTCSDL SQL CB (75)<br>LT Windows (120)<br>LT PHP & MySQL (90)<br>**Thực tập TN (63G GV / 160G HS)** |
| **`QTM`** | Tin học (45)<br>Tin học Mos (60)<br>Kỹ thuật lập trình (60) | Lắp ráp CĐMT (75)<br>Mạng máy tính (60)<br>CSDL (75)<br>HQT CSDL SQL (75)<br>PTTK HTTT (75) | AVCN (60 - VH)<br>Quản trị mạng (120)<br>QTHT Web&Mail (90)<br>An toàn mạng (60)<br>Đồ họa ứng dụng (60) | TK XD Mạng LAN (90)<br>XD Hệ thống Camera (60)<br>CN Mạng ko dây (90)<br>Thiết kế Web (90)<br>**Thực tập TN (63G GV / 160G HS)** |

> **Lưu ý thực tế:** Đôi khi trong thực tế HK2 2026–2027, Khoa vẫn điều chỉnh cục bộ thứ tự một vài môn giữa K2022 và K2026 (như trong `PHANCONG_HK2.xls`). **Luôn ưu tiên danh sách môn trong `PHANCONG` của Giáo vụ nếu có; chỉ dùng bảng CTĐT trên khi Giáo vụ yêu cầu AI tự lên danh sách môn từ đầu!**

---

## PHẦN 7 — CƠ CHẾ "ĐỂ HỜ GIÁO VIÊN" & KHUÔN JSON + PROMPT CHUẨN CHO AI

### 7.1. Giải pháp Thiết kế "Để hờ Giáo viên" (Typed Placeholder Teacher)
Khi có môn cần xếp lịch sớm nhưng **chưa chốt được GV giảng dạy**, AI **KHÔNG ĐƯỢC** bỏ trống `teacherId` (gây vỡ cấu trúc) và **KHÔNG ĐƯỢC** dồn tất cả môn chưa có GV vào chung 1 tên `"Chưa có GV"` (gây báo trùng lịch giả khi 2 môn học cùng buổi). Thay vào đó, áp dụng **Quy tắc 4 điểm "Để hờ GV thông minh"**:

1. **Tạo thực thể GV dự kiến theo Cụm tải không trùng (`tbd-gv-<nhóm>-<số>`):**
   - Gom các môn chưa có GV cùng mảng chuyên môn và **không trùng buổi** vào 1 slot `tbd-gv-...` (tối đa ~150–210G/slot để tương đương 1 GV thỉnh giảng thật):
     - `id: "tbd-gv-1"`, `name: "[CHỜ GV #1] Chuyên môn Lập trình / Web"`, `shortName: "Chờ GV#1"`, `type: "hop_dong"`
     - `id: "tbd-gv-2"`, `name: "[CHỜ GV #2] Chuyên môn Mạng / Hệ thống"`, `shortName: "Chờ GV#2"`, `type: "hop_dong"`
     - `id: "tbd-gv-3"`, `name: "[CHỜ GV #3] Chuyên môn CSDL / PTTK"`, `shortName: "Chờ GV#3"`, `type: "hop_dong"`
     - `id: "tbd-gv-4"`, `name: "[CHỜ GV #4] Chuyên môn Tin học CB / MOS"`, `shortName: "Chờ GV#4"`, `type: "hop_dong"`
   - *Lợi ích cho Trưởng khoa:* Nhìn bảng tổng hợp biết ngay **cần mời thêm bao nhiêu GV thỉnh giảng**, mỗi người dạy mảng gì, bao nhiêu tiết và khung thứ/buổi nào!
2. **Đặt vào Đợt nháp cách ly (`batchId: "du-kien-cho-gv"`):**
   - Khai báo batch: `{ "id": "du-kien-cho-gv", "type": "hop_dong", "name": "⏳ Dự kiến (Chờ chốt GV)", "docTitle": "KẾ HOẠCH DỰ KIẾN - CHỜ PHÂN CÔNG GV", "isSupplement": true }`.
   - Cách ly tuyệt đối khỏi bản chính `co-huu-chinh` và `hop-dong-chinh` để **không bao giờ in/nộp nhầm** lên Phòng Đào tạo.
3. **Đặt trạng thái `status: "unscheduled"`:**
   - Trên Web App, các môn này tự động hiện **viền nét đứt màu đỏ hồng** trên `Tiến độ lớp` và Báo cáo Trưởng khoa (tính `0%` tiến độ), giúp Giáo vụ nhìn lướt qua là thấy ngay môn nào đang thiếu GV!
4. **VẪN xếp đầy đủ Tuần, Buổi, Phòng (`segments`, `scheduleSlot`, `roomType`, `room`) + Gợi ý ứng viên:**
   - Nhờ giữ chỗ phòng máy/phòng LT trước, các môn đã có GV sẽ không đụng vào slot này.
   - Ghi gợi ý ứng viên vào `changeNote` (VD: `"Chờ chốt GV · Đề xuất: C.Liên (rảnh C6) hoặc T.Thanh Tuấn"`).
   - Khi chốt được GV thật: chỉ cần mở Web App → sửa GV (hoặc chuyển sang đợt chính/bổ sung) + đổi trạng thái sang `auto` là hoàn tất trong 5 giây mà **không phải xếp lại phòng hay lịch lớp**!

### 7.2. Khuôn JSON Chuẩn v1.0 (Tương thích 100% Web App `khgv-web`)
Khi AI sinh dữ liệu cho Web App, **BẮT BUỘC** xuất đúng cấu trúc gốc sau (trả về duy nhất 1 block JSON hợp lệ):

```json
{
  "schemaVersion": "1.0",
  "meta": {
    "schoolName": "TRƯỜNG TRUNG CẤP KINH TẾ - KỸ THUẬT SỐ 2",
    "facultyName": "KHOA CÔNG NGHỆ THÔNG TIN",
    "semester": "HK2",
    "semesterLabel": "HỌC KỲ II",
    "academicYear": "2026 - 2027",
    "location": "Đồng Nai",
    "currentWeek": 1,
    "signatories": {
      "principalTitle": "HIỆU TRƯỞNG",
      "principalName": "NGUYỄN THANH PHONG",
      "academicTitle": "PHÒNG ĐÀO TẠO & ĐBCL",
      "academicName": "LƯƠNG XUÂN QUANG",
      "deanTitle": "TRƯỞNG KHOA",
      "deanName": "LÊ QUANG ÁI"
    }
  },
  "calendar": {
    "startDate": "2027-02-22",
    "totalWeeks": 23,
    "progressWeeks": 23,
    "holidays": [],
    "dayOffs": [
      { "id": "do-1", "label": "Giỗ Tổ Hùng Vương 10/3 ÂL", "week": 8, "day": 5, "session": "SC" },
      { "id": "do-2", "label": "Nghỉ lễ 30/4 - 01/5", "week": 10, "day": 6, "session": "SC" }
    ]
  },
  "rooms": [
    { "id": "room-3-4", "name": "3.4", "type": "TH", "capacity": 30, "note": "Phòng máy CSDL/Web" },
    { "id": "room-3-5", "name": "3.5", "type": "TH", "capacity": 30, "note": "Phòng máy Tin học/Đa năng" },
    { "id": "room-3-6", "name": "3.6", "type": "TH", "capacity": 30, "note": "Phòng máy Mạng" },
    { "id": "room-3-7", "name": "3.7", "type": "TH", "capacity": 30, "note": "Phòng máy Web/Lập trình" },
    { "id": "room-4-5", "name": "4.5", "type": "TH", "capacity": 30, "note": "Phòng máy Linux/Đồ họa" },
    { "id": "room-2-6", "name": "2.6", "type": "TH", "capacity": 30, "note": "Phòng máy Tin học/Đa năng" },
    { "id": "room-4-4", "name": "4.4", "type": "LT", "capacity": 40, "note": "Phòng Lý thuyết" },
    { "id": "room-3-8", "name": "3.8", "type": "LT", "capacity": 40, "note": "Phòng Lý thuyết" },
    { "id": "room-3-9", "name": "3.9", "type": "LT", "capacity": 40, "note": "Phòng Lý thuyết" },
    { "id": "room-tuyen-sinh", "name": "tuyển sinh", "type": "LT", "capacity": 40, "note": "Phòng Lý thuyết dự phòng" }
  ],
  "classes": ["LTMT24TH", "CNTT24TH", "QTM24TH", "LTMT25TH", "CNTT25TH", "QTM25TH", "LTMT26TH", "CNTT26TH", "QTM26TH"],
  "batches": [
    { "id": "co-huu-chinh", "type": "co_huu", "name": "KH GV Cơ hữu (Bản chính)", "docTitle": "KẾ HOẠCH GIÁO VIÊN", "submittedDate": "Đồng Nai, ngày ... tháng ... năm 2027", "isSupplement": false },
    { "id": "hop-dong-chinh", "type": "hop_dong", "name": "KH GV Hợp đồng (Bản chính)", "docTitle": "KẾ HOẠCH GIÁO VIÊN THỈNH GIẢNG", "submittedDate": "Đồng Nai, ngày ... tháng ... năm 2027", "isSupplement": false },
    { "id": "du-kien-cho-gv", "type": "hop_dong", "name": "⏳ Dự kiến (Chờ chốt GV)", "docTitle": "KẾ HOẠCH DỰ KIẾN - CHỜ PHÂN CÔNG GV", "submittedDate": "", "isSupplement": true },
    { "id": "chuyen-khoa", "type": "chuyen", "name": "Chuyển khoa khác", "docTitle": "KẾ HOẠCH GIÁO VIÊN CHUYỂN", "submittedDate": "", "isSupplement": false }
  ],
  "teachers": [
    { "id": "le-quang-ai", "name": "Lê Quang Ái", "shortName": "T.Ái", "type": "co_huu", "defaultBatchId": "co-huu-chinh", "standardHours": 216, "convertedStandardHours": 264, "note": "" }
  ],
  "duties": [
    { "id": "duty-001", "teacherId": "le-quang-ai", "batchId": "co-huu-chinh", "category": "chuc_vu", "label": "TRƯỞNG KHOA CNTT", "hours": 65, "className": "" }
  ],
  "assignments": [
    {
      "id": "asg-001",
      "teacherId": "bui-duc-tuan",
      "batchId": "co-huu-chinh",
      "className": "LTMT25TH",
      "subject": "Thiết kế Web",
      "theoryHours": 30,
      "practiceHours": 75,
      "roomType": "TH",
      "room": "3.7",
      "group": "1",
      "students": 31,
      "coefficient": 1,
      "scheduleSlot": "S5,6,7",
      "availability": "",
      "status": "auto",
      "activeInProgress": true,
      "isTeacherChanged": false,
      "changeNote": "",
      "absences": [],
      "segments": [
        { "startWeek": 1, "endWeek": 9, "weeks": 9, "hoursPerWeek": 12, "label": "9T x 12G = 108G" }
      ]
    }
  ]
}
```

### 7.3. 3 Prompt Mẫu Copy-Paste Để Giao Việc Cho AI Khác

#### Mẫu A — Lập mới hoàn toàn KHGV cho học kỳ tới (đính kèm file này + `khgv_knowledge_base.json` + file `PHANCONG` / `TDDT`)
> Hãy đóng vai Giáo vụ Khoa CNTT. Đọc kỹ tài liệu `KHGV_AI_RULESET_AND_KNOWLEDGE.md` và `khgv_knowledge_base.json`.  
> Nhiệm vụ: Lập hoàn chỉnh KHGV cho **HỌC KỲ [I/II] NĂM HỌC [2026 - 2027]**, Tuần 1 bắt đầu ngày Thứ Hai **[YYYY-MM-DD]**, tổng số tuần **[23]**, dựa trên bảng phân công / danh sách lớp đính kèm: `[DÁN HOẶC ĐÍNH KÈM FILE PHANCONG + SSL]`.  
> Yêu cầu bắt buộc:
> 1. Xếp đúng ngày học `MĐCN` của từng khóa, không trùng Lớp / GV / Phòng.
> 2. Chia tuần đúng công thức tiết lẻ (`5t` / `+2..3G`) và né kỳ nghỉ Tết (nếu HK1).
> 3. Phân loại phòng `TH`/`LT` đúng theo đuôi nhãn hoặc Ma trận Phần 4 (không tự suy từ LT/TH hours), chỉ dùng 10 phòng trong `DS PHÒNG.txt`.
> 4. Môn nào chưa có GV thì dùng cơ chế `tbd-gv-*` + đợt `du-kien-cho-gv` + `status: "unscheduled"` và vẫn giữ chỗ phòng học.
> 5. Trả về: (a) Bảng tóm tắt kiểm tra tải GV & cảnh báo nếu có; (b) **1 khối JSON chuẩn v1.0** đầy đủ để nhập trực tiếp vào Web App `khgv-web`.

#### Mẫu B — Chỉ xếp phòng tự động cho học kỳ đã có sẵn GV & Lịch tuần
> Đọc Phần 4 của `KHGV_AI_RULESET_AND_KNOWLEDGE.md` (Danh mục 10 phòng `DS PHÒNG.txt` & Thuật toán xếp phòng).  
> Dưới đây là danh sách các môn học đã có sẵn GV, Lớp, Tuần, Buổi học nhưng chưa có Phòng: `[DÁN DỮ LIỆU HOẶC JSON]`.  
> Hãy phân loại `roomType` (`TH`/`LT`/`NONE`) dựa vào đuôi `LT`/`TH` trên tên môn hoặc Ma trận Phần 4, sau đó điền `room` sao cho **0 trùng phòng**, ưu tiên phòng ruột của GV/môn và giữ chung phòng cho các dòng đồng giảng. Trả về JSON cập nhật kèm báo cáo kiểm tra trùng.

#### Mẫu C — Xử lý phát sinh giữa kỳ (Đổi GV / Đồng giảng / Bổ sung GV mới)
> Đọc Phần 3.4 và 3.5 của `KHGV_AI_RULESET_AND_KNOWLEDGE.md`.  
> Dựa trên file JSON KHGV hiện tại đính kèm, hãy thực hiện: `[MÔ TẢ: VD Thay GV A bằng GV B cho môn X lớp Y từ tuần Z, hoặc Tách đồng giảng 20G/85G]`.  
> Đảm bảo giữ nguyên dòng gốc (`activeInProgress: false`), tạo đợt bổ sung riêng (`isSupplement: true`), nối chuỗi `replacesAssignmentId` / `supersededByAssignmentId` và giữ nguyên phòng học. Trả về JSON hoàn chỉnh.
