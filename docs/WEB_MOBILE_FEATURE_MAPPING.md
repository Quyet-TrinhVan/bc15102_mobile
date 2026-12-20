# Ánh xạ tính năng Web ↔ Mobile

| Web App (route)          | Mobile                                                | Ghi chú                                                                       |
| ------------------------ | ----------------------------------------------------- | ----------------------------------------------------------------------------- |
| /login                   | (auth)/login                                          | Không có quên mật khẩu (Web cũng chỉ ở mock mode)                             |
| /dashboard               | Tab Tổng quan                                         | Thẻ số liệu, biểu đồ 14 ngày, trạm cần chú ý, cảnh báo, hoạt động             |
| /farms, /farms/:id       | Khác → Vùng trồng, chi tiết vùng, chi tiết lô         | Chỉ xem; CRUD vùng/lô ở Web                                                   |
| /stations, /stations/:id | Tab Trạm, chi tiết trạm, cấu hình, phiên bẫy, bảo trì | CRUD trạm ở Web; sửa cấu hình + start/close phiên trên Mobile (station:write) |
| /ai-detection            | Tab Nhận diện (giữa), kết quả, lịch sử                | Thêm camera native, HEIC→JPEG, vẽ box bằng chạm                               |
| /monitoring              | Khác → Giám sát dịch hại, chi tiết phiên              | So sánh lô (/monitoring/plots) để Web                                         |
| /alerts, /alerts/:id     | Tab Cảnh báo, chi tiết + xử lý                        | Đầy đủ vòng đời, ghi chú, đính kèm, giao việc                                 |
| /journals                | Khác → Nhật ký (danh sách, chi tiết, form)            | Gồm thay bẫy, đính kèm ảnh                                                    |
| /reports                 | Khác → Báo cáo (danh sách, tạo/xem trước, chi tiết)   | Tải CSV + share sheet native                                                  |
| Header thông báo         | Chuông ở Tổng quan → Thông báo                        | Đọc/đọc tất cả theo tài khoản                                                 |
| /settings                | Khác → Cài đặt                                        | Chỉ xem; sửa ngưỡng/lịch ở Web                                                |
| /profile                 | Khác → Tài khoản                                      | Hồ sơ, quyền, đăng xuất                                                       |
| Quản lý người dùng       | —                                                     | Backend không hỗ trợ (DEFERRED)                                               |
