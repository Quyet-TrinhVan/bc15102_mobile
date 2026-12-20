# Luồng nhận diện AI trên Mobile

1. **Chọn trạm** (`/stations`) — hiển thị phiên bẫy hiện tại.
2. **Thời điểm quan sát**
   - "Lúc gửi ảnh" (mặc định): không gửi `capturedAt` → backend ghi giờ nhận (`UPLOAD_TIME`).
   - "Chọn ngày giờ": ngày/giờ theo giờ Việt Nam (picker `timeZoneName=Asia/Ho_Chi_Minh`), tối đa là hiện tại; gửi
     `toISOString()` (UTC). Nếu `GET /settings.demoHistoricalObservations` = true → badge **Chế độ DEMO**; thời điểm trước phiên
     hiện tại được backend ghi vào phiên `DEMO_HISTORICAL` (đóng, theo ngày). Nếu tắt → cảnh báo sẽ bị từ chối.
3. **Ảnh**: Camera (`launchCameraAsync`, xin quyền đúng lúc; Simulator → thông báo không có camera) · Thư viện
   (`launchImageLibraryAsync`, quality 1, không chỉnh sửa, biểu diễn gốc) · Ảnh mẫu (`GET /detections/samples`).
   Kiểm tra magic bytes; HEIC/HEIF → JPEG 0,95 (báo "Đã chuyển HEIC → JPEG"); giới hạn 10 MB / 8000 px.
4. **Phân tích** (`POST /detections/analyze` multipart): chống gửi trùng (ref + trạng thái mutation), overlay "AI đang phân tích ảnh"
   (không có % giả). Timeout → nút "Kiểm tra kết quả nháp trên máy chủ" (lịch sử lọc PENDING) — không retry mù.
5. **Kết quả** (`/detections/[id]`): ảnh gốc + khung tương tác (contain/letterbox theo width/height ảnh đã xoay EXIF) hoặc
   ảnh chú thích của máy chủ (không vẽ thêm khung). Số "AI đếm (chưa xác minh)" cho PENDING.
6. **Xác minh**: chạm chọn khung; MODEL → "Loại khung"/"Khôi phục"; MANUAL → kéo để vẽ, "Vẽ lại", "Xóa"; "Hoàn tác".
   Gửi `toBoxInputs` + `inferVerification` (VERIFIED/ADJUSTED) hoặc REJECTED ("Ảnh không hợp lệ"); "Bỏ bản nháp" (DELETE).
7. **Sau xác nhận**: hiển thị số và trạng thái **do backend trả về**, mức độ, cảnh báo được tạo/cập nhật (nếu có); làm mới
   dashboard, trạm, phiên, giám sát, cảnh báo, thông báo, lịch sử nhận diện, hoạt động.
