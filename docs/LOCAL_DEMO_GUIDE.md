# Kịch bản demo (5–10 phút) — iOS Simulator

Chuẩn bị 👤: backend dev (`AI_ENABLED=true`, `DEMO_HISTORICAL_OBSERVATIONS_ENABLED=true`), mật khẩu demo,
app Release đã cài (`scripts/ios-native.sh release <UDID>` với `EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api/v1`),
một ảnh tấm bẫy trong Photos của Simulator: `xcrun simctl addmedia <UDID> <ảnh.jpg>`.
Web App mở song song (`bc15102_fe`, `npm run dev`) để chứng minh dữ liệu dùng chung.

| #   | Thao tác                                                           | Điểm nhấn                                                                       |
| --- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| 1   | Mở AgriGuard AI                                                    | Splash thương hiệu, kiểm tra phiên                                              |
| 2   | Chạm "Chủ vườn" → nhập mật khẩu → Đăng nhập                        | Mật khẩu không có trong app                                                     |
| 3   | Tổng quan                                                          | Số liệu thật, biểu đồ 14 ngày (ngày trống để trống, không về 0), trạm cần chú ý |
| 4   | Tab Trạm → CP-01                                                   | Ảnh gần nhất, phiên bẫy hiện tại, lịch sử quan sát                              |
| 5   | "Nhận diện ảnh" → "Chọn ngày giờ" → lùi 3–7 ngày                   | Badge "Chế độ DEMO", cảnh báo trước phiên hiện tại                              |
| 6   | "Ảnh mẫu" → chọn ảnh                                               | Ghi chú "Ảnh mẫu phục vụ kiểm thử và trình diễn"                                |
| 7   | "Phân tích bằng AI"                                                | YOLO26n thật trên backend (~1–2 s CPU)                                          |
| 8   | Xem khung                                                          | Ảnh gốc + khung; đổi sang ảnh chú thích của máy chủ                             |
| 9   | Loại 1 khung sai, kéo vẽ 1 khung thủ công → Xác nhận               | ADJUSTED, số do backend trả về                                                  |
| 10  | "Xem giám sát"                                                     | Điểm dữ liệu nằm đúng NGÀY QUAN SÁT đã chọn                                     |
| 11  | Nhận diện → "Lúc gửi ảnh" → "Thư viện" → chọn ảnh                  | Giữ nguyên bytes JPEG; HEIC tự chuyển JPEG                                      |
| 12  | Phân tích → Xác nhận                                               | Quan sát hiện tại có thể tạo/nâng cảnh báo (nếu vượt ngưỡng thật)               |
| 13  | Tab Cảnh báo → mở cảnh báo                                         | Mức, số kích hoạt, ảnh, lịch sử                                                 |
| 14  | Tiếp nhận → ghi chú → Đổi trạng thái "Đã xử lý" (bắt buộc ghi chú) | Quy tắc vòng đời do backend kiểm tra                                            |
| 15  | Khác → Nhật ký → Ghi nhật ký mới (đính kèm ảnh)                    | Multipart sau khi lưu, không tạo trùng                                          |
| 16  | Khác → Báo cáo → Tạo báo cáo → Xem trước → Tạo → Tải CSV → Chia sẻ | Share sheet iOS, CSV UTF-8 BOM                                                  |
| 17  | Mở Web App, làm mới                                                | Cùng nhận diện/cảnh báo/nhật ký/báo cáo xuất hiện trên Web                      |

Không có kết quả inference hay cảnh báo nào được dựng sẵn: nếu quan sát không vượt ngưỡng thì không có cảnh báo mới.
