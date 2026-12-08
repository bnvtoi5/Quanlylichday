---
name: tool-phanmemdaotao
description: Tự động hóa và viết tool local (0 token AI) cho cổng đào tạo Trường TC Kinh tế - Kỹ thuật số 2 (https://ktktso2.phanmemdaotao.edu.vn/): tải trọn bộ 4 file hồ sơ kết thúc môn gom theo thư mục từng GV và điền Sổ đầu bài (nội dung + giờ LT/TH/KT) an toàn với 3 lớp chống ghi đè GV cơ hữu. Kích hoạt khi người dùng nhắc đến phanmemdaotao, tải sổ lên lớp/điểm danh/bảng điểm/danh sách dự thi, điền sổ đầu bài, hoặc viết tool/tutorial cho cổng web trường.
---

# Skill: Tự động hóa Cổng Đào tạo (`ktktso2.phanmemdaotao.edu.vn`)

Skill này đóng gói toàn bộ kiến thức kỹ thuật đã kiểm chứng thực tế trên cổng Digalaxy SIMS.NET của Trường TC Kinh tế - Kỹ thuật số 2 để mọi cuộc trò chuyện mới có thể viết tool chạy local (**0 token AI mỗi lần chạy**) hoặc làm tutorial chuẩn xác ngay lập tức mà không cần khảo sát lại từ đầu.

---

## 1. Bảo mật & Kiến trúc 0 Token AI
- **TUYỆT ĐỐI KHÔNG lưu mật khẩu GV** vào mã nguồn, file skill, file mẫu trong repo hay đẩy lên GitHub.
  - Danh sách tài khoản (nếu chạy hàng loạt) phải lưu ở file cục bộ riêng trên máy người dùng (ví dụ `accounts.local.xlsx` được đưa vào `.gitignore`) hoặc nhập trực tiếp lúc chạy.
- **Chạy local 0 token:** Tool chính viết bằng **Python + Playwright** (chạy trực tiếp trên Windows qua file `.bat` hoặc giao diện web local nhỏ). Chỉ dùng AI lúc tạo/sửa tool hoặc bóc đề cương môn học ra file Excel `NoiDung_SoDauBai.xlsx`; mỗi lần chạy thực tế về sau tốn **0 token AI**.

---

## 2. Bản đồ Cổng Web & 4 File Hồ sơ (`Yêu cầu.txt`)
- **URL:** `https://ktktso2.phanmemdaotao.edu.vn/` (ASP.NET WebForms, **không có CAPTCHA**).
- **Đăng nhập:** Bấm **Đăng nhập** góc phải trên → điền `User:` & `Pass:` → đăng nhập xong hiện `Xin chào <Họ tên> | Thoát`.
- **4 loại file Excel tải tự động (khớp 4/6 mục trong `Yêu cầu.txt`):**
  1. **Sổ lên lớp / Bảng tóm tắt nội dung** *(in ×2 bộ bấm)*:
     - Đường dẫn: **Sổ đầu bài** (`/Pages/Sims/ScheduleChecking.aspx?pt=8`) → chọn `Niên học`, `Học kì` → bấm **Chọn** ở lớp/môn → bấm **Xuất excel**.
     - File tải về: `So len lop_<Mon>_<Lop>.xls`
  2. **Bảng tổng hợp điểm danh** *(in ×3 = 2 bấm + 1 sổ tay)*:
     - Đường dẫn: **Sổ đầu bài** → **Chọn** lớp/môn → **Xem bảng điểm danh** (mở popup `SubjectCheckingSummary.aspx?csid=...`) → **Tải excel**.
     - File tải về: `Tong hop diem danh mon_<mon>_<lop>.xlsx`
  3. **Bảng ghi điểm quá trình / Bảng điểm** *(in ×3 = 2 bấm + 1 sổ tay)*:
     - Đường dẫn: **Nhập điểm** (`/Pages/Sims/SubjectMarkEdit.aspx?pt=7`) → **Chọn** lớp/môn → **Tải bảng điểm**.
     - File tải về: `Bang ghi diem_<Mon>_<Lop>.xls`
  4. **Danh sách dự thi / Ký tên kết thúc môn** *(in ×2 mực xanh)*:
     - Đường dẫn: **Nhập điểm** → **Chọn** lớp/môn → **Tải danh sách dự thi**.
     - File tải về: `Danh sach du thi - <TenGV>.xls`
- *(2 mục còn lại trong `Yêu cầu.txt` là **Giáo án ×1** và **Đề thi + Đáp án ≥2** do GV tự soạn, không nằm trên web).*
- **Quy cách đóng bộ nhắc kèm:** `×2` bộ bấm lại (Tóm tắt ND + Điểm danh + Bảng điểm + Ký tên mực xanh) · `×1` Sổ tay ghim giữa (1 Điểm danh + 1 Bảng điểm) · Kẹp hờ không ghim (Biên bản + Đề 1 + Đáp án Đề 1 + Đề 2 + Giáo án).
- **Cấu trúc gom thư mục đầu ra:**
  ```text
  HO_SO_<HK>_<NAM>/
  └── <STT>_<Ho_Ten_GV>/
      └── <MaLop>_<TenMon>/
          ├── 1_So_len_lop.xls
          ├── 2_Tong_hop_diem_danh.xlsx
          ├── 3_Bang_ghi_diem.xls
          └── 4_Danh_sach_du_thi.xls
  ```

---

## 3. Cấu trúc DOM & Mẹo Lưu `Sổ đầu bài` (Đã kiểm chứng thực tế)
- **Trang:** `https://ktktso2.phanmemdaotao.edu.vn/Pages/Sims/ScheduleChecking.aspx?pt=8`
- **Nút Chọn từng lớp/môn:** `input[name="ctl00$cphMain$uList$uClassSubject$rptClassSubject$ctl{NN}$btnItem"]` (1-based `ctl01..ctlNN`).
- **Link sửa từng buổi (`✏️`):** `#ctl00_cphMain_uList_rptList_ctl{NN}_lbtEdit` (0-based `ctl00..ctlNN`, gọi `__doPostBack`).
- **Modal `Cập nhật sổ đầu bài`:**
  - Số giờ **LT**: `#ctl00_cphMain_uList_uEdit_txtTheoryQuantity_text`
  - Số giờ **TH**: `#ctl00_cphMain_uList_uEdit_txtPracticeQuantity_text`
  - Số giờ **KT**: `#ctl00_cphMain_uList_uEdit_txtTestQuantity_text`
  - **Tóm tắt nội dung bài giảng, kiểm tra**: `#ctl00_cphMain_uList_uEdit_txtLearningContent`
  - **Yêu cầu cơ sở vật chất**: `#ctl00_cphMain_uList_uEdit_txtRequestContent`
  - **Ghi chú**: `#ctl00_cphMain_uList_uEdit_txtDescription`
  - Nút lưu (**Đồng ý**): `#ctl00_cphMain_uList_uEdit_btnSave`
- **MẸO BẮT BUỘC CHO 3 Ô SỐ GIỜ `LT / TH / KT` (Telerik `RadNumericTextBox`):**
  - 3 ô số giờ dùng control Telerik có trường ẩn `*_ClientState`.
  - Khi điền bằng Playwright, **BẮT BUỘC** thao tác đủ 3 bước trên từng ô `*_text`: `.click()` → `.fill(val)` → `.press("Tab")` để kích hoạt `onblur` (tự format `1` → `1.0` và đồng bộ JSON vào `*_ClientState`) **trước khi** bấm `#ctl00_cphMain_uList_uEdit_btnSave`. Nếu không blur/Tab, server sẽ bỏ qua giá trị mới!

---

## 4. Quy tắc 3 Lớp Khóa An Toàn (Chống ghi đè GV Cơ hữu)
Khi xây dựng hoặc chạy tính năng điền `Sổ đầu bài`, **BẮT BUỘC** áp dụng đủ 3 lớp bảo vệ:
1. **Lớp 1 — Tick chọn từng GV & chế độ chạy:** Mặc định mọi GV ở chế độ **`Chỉ tải 4 file`** (chỉ đọc 100%). Chỉ những GV được người dùng chủ động tick bật **`Điền Sổ đầu bài`** (thường là GV thỉnh giảng) mới được phép ghi.
2. **Lớp 2 — Luật cứng "Chỉ điền ô trống" (`skip_if_not_empty`):** Trước khi bấm `✏️`, đọc cột `Tóm tắt nội dung bài giảng, kiểm tra` của buổi đó. Nếu đã có chữ (dù chỉ 1 ký tự) → **TỰ ĐỘNG BỎ QUA**, tuyệt đối không ghi đè công sức của GV cơ hữu! Tuyệt đối không động vào `Ngày`, `Buổi`, `Điểm danh`.
3. **Lớp 3 — Xem trước (`Dry-run`) trước khi ghi thật:** Luôn cho chạy chế độ xem trước báo rõ từng buổi (`TRỐNG → sẽ điền Bài X` / `ĐÃ CÓ CHỮ → BỎ QUA` / `Lệch số buổi → CẢNH BÁO`) để người dùng kiểm tra rồi mới bấm **Ghi lên Web**.

---

## 5. Mẫu Chuẩn `Tin học` (`MC05` · `45G` = 11 buổi = `12 LT + 31 TH + 2 KT`)
Đã lấy mẫu chuẩn từ thực tế và kiểm chứng điền thành công 11/11 buổi (dùng làm mẫu khởi tạo cho `NoiDung_SoDauBai.xlsx`):

| Buổi | LT | TH | KT | Tóm tắt nội dung bài giảng, kiểm tra |
|---:|---:|---:|---:|---|
| 1 | 1 | 3 | 0 | Chương I: hiểu biết về CNTT cơ bản (1- Kiến thức cơ bản về máy tính: a. Thông tin, dữ liệu; b. Xử lý thông tin; 2- Phần cứng máy tính; 3- Phần mềm máy tính; 4- Biểu diễn thông tin trong máy tính) |
| 2 | 2 | 2 | 0 | Chương II: Sử dụng máy tính cơ bản (1- Hệ điều hành; 2- Quản lý thư mục, tập tin: a. Khái niệm; b. Các thao tác sao chép, di chuyển; 3- Phần mềm tiện ích; 4- Sử dụng tiếng Việt; 5- Sử dụng máy in) |
| 3 | 1 | 3 | 0 | Chương III: Xử lý văn bản cơ bản (1- Khái niệm; 2- Sử dụng MS Word: a. Giới thiệu) |
| 4 | 1 | 3 | 0 | b. Các thao tác với tập tin Word; 3- Định dạng văn bản: a. Định dạng văn bản (Text) |
| 5 | 1 | 3 | 0 | b. Định dạng đoạn văn bản; c. Định dạng Bullete & Numbering; d. Định dạng Khung, nền, tab |
| 6 | 1 | 3 | 0 | e. Định dạng tab (tt); 4- Chèn đối tượng văn bản: a. Bảng (table); b. Chèn hình ảnh, chữ nghệ thuật, ký tự đặc biệt, Shapes |
| 7 | 2 | 2 | 0 | Chương IV: Sử dụng bảng tính cơ bản (1- Kiến thức cơ bản; 2- Sử dụng MS Excel: a. Giới thiệu; b. Thao tác với tập tin Excel) |
| 8 | 0 | 4 | 0 | 3- Thao tác với ô; 4- Làm việc với worksheet; 5- Biểu diễn công thức và hàm |
| 9 | 1 | 2 | 1 | 6- Định dạng ô hay dãy ô; 7- Kết xuất và phân phối; Kiểm tra |
| 10 | 0 | 4 | 0 | Chương V: Sử dụng trình chiếu cơ bản (1- Kiến thức cơ bản; 2- Các thao tác tạo trình chiếu: a. Trên Slide; b. Chèn picture, shapes, art, textbox; c. Chèn table, chart, smartart; 3- Hiệu ứng đối tượng, chuyển slide) |
| 11 | 2 | 2 | 1 | Chương VI: Sử dụng Internet cơ bản (1- Tổng quan và dịch vụ internet; 2- An toàn và bảo mật thông tin mạng; Kiểm tra) |
