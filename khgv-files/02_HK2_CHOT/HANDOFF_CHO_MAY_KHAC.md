# BÀN GIAO CHẠY TIẾP HK2 (`v23` → `v24`) CHO MÁY / AI KHÁC

> **Nguồn chuẩn duy nhất:** Repo `https://github.com/bnvtoi5/Quanlylichday` (nhánh `main`).  
> **Bước 0 bắt buộc:** Chạy `git pull --rebase origin main`, đọc `AGENTS.md`, `SYNC_LOG.md` và file này trước khi sửa bất kỳ dòng nào.

---

## 1. LUẬT CỨNG (CẤM SỬA BẬY — VI PHẠM 1 ĐIỂM = FAIL)
1. **Phòng học:**
   - **6 phòng máy TH của Khoa (ưu tiên dồn tối đa):** `3.4`, `3.5`, `3.6` (**ĐỘC QUYỀN T. Lê Quang Ái + T. Thông + C. Duyên môn LAN do T.Ái dạy**), `3.7`, `4.5`, `2.6` (sĩ số `≤ 30`).
   - **Phòng LT được phép mượn:** Hiện `v23` chỉ dùng **2 phòng LT (`4.4`, `3.8`)**, 0 dùng `3.9`, `4.15`, `4.10`, `tuyển sinh`. Tuyệt đối không bịa phòng ảo (`304..405`, `413`).
   - **Cấm cứng 1 chiều:** Môn `(TH)` TUYỆT ĐỐI KHÔNG ĐƯỢC đẩy sang phòng `(LT)`. Môn `(LT)` được phép dạy trong phòng `(TH)`.
2. **Khung ngày học từng khóa (ĐÃ CHỐT 15/12/2026):**
   - **K24 (`LTMT24, QTM24, CNTT24`):** Full **`SC2,3,4`** (`≤ 24G/tuần`); `TTTN/TTSX` `T24–T29` (`room: ""`, GV hướng dẫn từ xa **vẫn dạy lớp khác bình thường** trong 6 tuần đó!).
   - **K25 (`LTMT25, QTM25, CNTT25`):** Full **`SC5,6,7`** (`≤ 24G/tuần`).
   - **`QTM26TH` (N1 & N2 — ĐÃ XIN ĐƯỢC):** Trước TVH (`T24–T37`) = **`SC2,3 + S4`** (`≤ 20G/tuần`, cấm `C4` và `T5–7`); sau TVH (`T39–T43`) = `T2–T7`.
   - **`LTMT26TH`, `CNTT26TH` và 8 lớp ngoài khoa K26:** Trước TVH (`T24–T37`) = **`S5; SC6,7`** (`≤ 20G/tuần`); sau TVH (`T39–T43`) = `T2–T7`.
   - **Tuần khóa cứng:** `T38` (tuần tương đối `15`) = Thi Văn hóa (TVH, nghỉ 100%). Lễ cố định trong `calendar.dayOffs`: `T32` (Giỗ Tổ T6 `SC6`), `T34` (30/04–01/05 `SC6,7`). Nhãn dính lễ ghi kiểu toán học **`nT x hpwG - lễG lễ = thực_dạyG`**.
3. **Chống trùng 2 lớp (BẮT BUỘC):**
   - **0 trùng phòng, 0 trùng lớp/nhóm, 0 trùng GV đứng tên (`teacherId`), 0 trùng GV thực dạy (`realTeacherId`)**, tải thực dạy **`≤ 40G/tuần`**.
   - **Quy đổi đứng tên → thực dạy (`realTeacherId`):**
     - `Nguyễn Cao Thông` → **Lê Quang Ái**
     - `Phạm Thị Duyên` (**riêng 2 môn `TK XD Mạng LAN` QTM25 N1,2**) → **Lê Quang Ái** *(C.Duyên chỉ thực dạy Đồ họa/Photoshop + TT)*
     - `Võ Triệu Bảo` → **Trần Đào Minh Hải**
     - `Đỗ Văn Thiện` → **Bùi Đức Tuấn**
     - `Trần Văn Đại` → **Nguyễn Tấn Đức**
     - `Nguyễn Gia Huy` → **Nguyễn Thành Lộc** (`007, 044, 055, 063`) + **Lê Phạm Bá Học** (`034, 045`)
   - **Trần vượt giờ GV Cơ hữu:** `overtime_HK1 + overtime_HK2 ≤ 200G` (giữ nguyên tổng giờ từng GV Cơ hữu trong `v23`, không tự ý tăng giờ GV Cơ hữu).
   - **0 đứt quãng** (trừ `T38` TVH), **0 chẻ khúc cùng giai đoạn**.
4. **Cấm tự chế định dạng Excel hay sửa code hiển thị:**
   - Xuất Excel CHỈ bằng script chính thức: `node .agents/skills/lap-khgv-cntt/scripts/verify_and_export.mjs src/data/hk2Data.json "khgv-files/02_HK2_CHOT/KHGV_HK2_2026-2027_KHOA_CNTT_CHUAN 11.12.26.xlsx"`
   - Chạy kiểm định độc lập 12 điểm: `python .agents/skills/lap-khgv-cntt/scripts/audit_hk2_strict.py`
   - Nâng phiên bản `STORAGE_KEY_MAP.HK2` (`v23 → v24`) trong `src/App.jsx`, cập nhật `PHANCONG_HK2_2026-2027_KHOA_CNTT_CHOT 11.12.26.xlsx` nếu có đổi GV, ghi lên đầu `SYNC_LOG.md`, chạy `npm run build` sạch rồi `git push origin main` (KHÔNG `--force`).

---

## 2. NĂNG LỰC & LỊCH RẢNH CÁC GV (CẬP NHẬT 15/12/2026)
- **T. Nguyễn Thanh Tuấn (`405G`):** Rảnh FULL (`>400G`). Dạy tốt: **CSDL, NLHĐH, HĐH Windows Server, Tin học, PTTK HTTT** (xếp thoải mái nếu cần cân tải!).
- **C. Võ Thị Kim Liên (`390G`):** Rảnh FULL Sáng/Chiều (`>400G`). Dạy: Full Lập trình + full CSDL/SQL, Mạng CB, Quản trị Mạng, PTTK HTTT, HĐH WinServer.
- **C. Trần Như Nguyện (`150G`):** **CHỈ RẢNH `C6` + `S7`** (`~150–160G`). Năng lực như cô Liên.
- **C. Phạm Thị Duyên (`426G` đứng tên / `120G` Photoshop + `126G` TT thực dạy):** Chỉ thực dạy Đồ họa ứng dụng & Photoshop; 2 môn `TK XD Mạng LAN` do **T.Ái** đứng tên dạy (`P.3.6`).
- **C. Nguyễn Thị Tuyết Anh (`270G`):** Làm ngoài (chưa khóa cứng buổi HK2, quanh `200–270G`). Đang dạy: `LTMT25 QTM`, `CNTT25 N1,2 SQL` (tất cả `T5–6–7`, `P.3.4`).
- **C. Vũ Thị Hạnh (`285G`):** Làm ngoài (chưa khóa cứng buổi HK2, quanh `200–285G`). Dạy: Tin học, CTDL & GT, KTLT.
- **T. Hoàng Văn Nhân (`225G`):** Làm ngoài (`~200–240G`). Dạy: Full CSDL, PTTK HTTT, CTDL & GT, các môn Lập trình.
- **C. Đào Thụy Hạ Quyên (`0G`):** Xin nghỉ HK2.

---

## 3. TRẠNG THÁI HIỆN TẠI (`HK2 v23`) & MỤC TIÊU TIẾP THEO (`v24`)
- **Nền `v23` hiện đã đạt 12/12 audit + 5/5 export (`0 lỗi`):** `5,172G + 240G AVCN`, `TH 57/71 (80.3%)`, `LT 14/71 (4.4: 7, 3.8: 7)`.
- **Mục tiêu `v24` (theo chỉ đạo mới của Trưởng khoa Lê Quang Ái / Song Khanh ngày 15/12/2026):**
  - Xếp lại **K25 (`CNTT25TH`, `QTM25TH`)** và **K26 (`QTM26TH`, `LTMT26TH`, `CNTT26TH`)** theo mô hình **Cặp Đảo Buổi Sáng ↔ Chiều (Mirror Pair)** giống `CNTT24TH`:
    - Mỗi đợt lấy **2 môn A & B chạy đồng thời**: Nhóm 1 học **Sáng Môn A + Chiều Môn B**, Nhóm 2 đảo ngược **Sáng Môn B + Chiều Môn A** → cả 2 nhóm chạy song song cùng tiến độ, không có tuần bị hổng Sáng hoặc hổng Chiều (như `QTM26 N1 T35–36` và `QTM26 N2 T32–37` ở `v23`), 1 GV dạy cả 2 nhóm trong cùng 1 phòng rất gọn.
  - **Trước khi chạy sửa file**, phải hỏi xác nhận với người dùng xem có thêm lịch rảnh cố định nào của các cô hay chốt đổi GV nào không (tránh tự ý chạy sai ý rồi tốn token).
