# Giới hạn đã biết

| #   | Giới hạn                                                                | Ảnh hưởng                                                         | Hướng xử lý                                           |
| --- | ----------------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------- |
| L01 | Android runtime/APK/E2E chưa chạy                                       | DEFERRED_BY_PROJECT_OWNER                                         | docs/ANDROID_SETUP_GUIDE.md                           |
| L02 | Chưa chạy trên iPhone thật (camera thật, ký ứng dụng)                   | NOT_VERIFIED                                                      | Cần thiết bị + Apple ID của PO                        |
| L03 | Camera chỉ kiểm thử nhánh "không khả dụng" trên Simulator               | Luồng chụp thật chưa có bằng chứng                                | Kiểm thử trên iPhone                                  |
| L04 | Đường dẫn Unicode làm CocoaPods lỗi → build qua bản sao ASCII           | Thêm bước rsync                                                   | Đặt dự án ở đường dẫn ASCII hoặc dùng script          |
| L05 | Maestro không có trên máy; cài đặt bị chặn trong phiên                  | E2E dùng XCUITest thay thế                                        | PO có thể cài Maestro sau; luồng XCUITest tương đương |
| L06 | Mobile không CRUD vùng/lô/trạm, không sửa ngưỡng/lịch, không so sánh lô | Theo phạm vi                                                      | Dùng Web App                                          |
| L07 | Không zoom/pan ảnh khi xác minh                                         | Khung rất nhỏ khó chạm trên màn hình nhỏ                          | Chọn khung qua danh sách "#n"                         |
| L08 | Sửa khung thủ công = vẽ lại (không kéo góc)                             | UX đơn giản                                                       | Đủ cho demo                                           |
| L09 | Không offline queue; khi mất mạng chỉ xem dữ liệu đã tải                | Theo yêu cầu                                                      | —                                                     |
| L10 | Không push notification                                                 | Theo phạm vi                                                      | —                                                     |
| L11 | URL ảnh ký dùng `PUBLIC_BASE_URL` backend (127.0.0.1)                   | Điện thoại thật không tải được ảnh nếu không đổi cấu hình backend | PO cấu hình backend                                   |
| L12 | Font hệ thống thay Be Vietnam Pro của Web                               | Khác nhẹ về nhận diện thương hiệu                                 | Có thể thêm font sau                                  |
| L13 | Mật khẩu demo phải nhập tay (không lưu)                                 | Theo yêu cầu bảo mật                                              | —                                                     |
| L14 | Phát hiện backend: ngưỡng DEMO_DEFAULT chưa được chuyên gia xác nhận    | Nhãn hiển thị rõ                                                  | Ngoài phạm vi Mobile                                  |
