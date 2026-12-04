# KHGV & Tiến Độ Lớp — Khoa Công nghệ Thông tin

Ứng dụng web tĩnh (React + Vite + Tailwind) giúp Giáo vụ Khoa sắp xếp Kế hoạch Giảng dạy (KHGV), theo dõi Tiến độ lớp cho Trưởng khoa / Hiệu trưởng, tách riêng đợt nộp bổ sung / thay GV cho Phòng Đào tạo, và xuất Excel `.xlsx` chuẩn mẫu trình ký.

## Chạy thử trên máy tính
```bash
npm install
npm run dev
```
Mở trình duyệt tại địa chỉ hiển thị (mặc định `http://localhost:5173`).

## Build bản web tĩnh để up lên mạng (Vercel / Netlify / GitHub Pages)
```bash
npm run build
```
Thư mục `dist/` sau khi build là web tĩnh hoàn chỉnh:
- **Netlify Drop (nhanh nhất, 30 giây)**: vào https://app.netlify.com/drop và kéo thả thư mục `dist/` vào là có link web chạy ngay.
- **Vercel**: đẩy thư mục `khgv-web` lên GitHub → Import trên Vercel (Framework: Vite, Output: `dist`).

## Cập nhật nhanh bằng AI (ChatGPT / Gemini / Claude)
1. Bấm nút **AI Update / JSON** trên thanh công cụ.
2. Chọn mẫu yêu cầu (Đổi GV & tách đợt, Thêm GV mới, Sang HK2...) rồi bấm **Copy trọn bộ Prompt + Khuôn JSON**.
3. Dán vào AI và nhận lại đoạn JSON đã sửa.
4. Sang tab **2. Nạp JSON AI trả về** → dán vào → xem trước thay đổi → bấm **Áp dụng**.
