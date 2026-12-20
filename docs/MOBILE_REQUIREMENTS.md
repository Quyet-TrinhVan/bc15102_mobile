# Yêu cầu Mobile App — AgriGuard AI

Nguồn: Master Implementation Prompt (iOS-first) + quyết định PO D01–D08 + audit backend/Web thực tế (MB-00).

## Quyết định đã xác nhận

| Mã  | Nội dung                                                   | Áp dụng                                                  |
| --- | ---------------------------------------------------------- | -------------------------------------------------------- |
| D01 | React Native + Expo + TypeScript, một codebase iOS/Android | Expo SDK 58, một repo                                    |
| D02 | iOS-first; Android runtime hoãn                            | Kiểm thử iOS Simulator; Android chỉ cấu hình + hướng dẫn |
| D03 | BE-10A/10A.1 sẵn sàng; quan sát lịch sử bắt buộc           | Chọn ngày/giờ quá khứ, phiên DEMO do backend tạo         |
| D04 | Giữ demo authentication                                    | Token opaque + SecureStore; không OAuth/refresh          |
| D05 | Dùng chung hạ tầng                                         | Không backend/DB riêng                                   |
| D06 | Demo/cuộc thi                                              | Chức năng thật, giao diện đẹp, không over-engineering    |
| D07 | Không triển khai public/App Store                          | Chỉ build cục bộ                                         |
| D08 | Không train/benchmark model                                | Chỉ kiểm thử tích hợp inference thật                     |

## Yêu cầu chức năng (23 mục — trạng thái thực tế xem acceptance-matrix)

1 Đăng nhập demo · 2 Dashboard thật · 3 Vùng/lô · 4 Trạm · 5 Cấu hình trạm theo quyền · 6 Phiên bẫy · 7 Camera ·
8 Thư viện ảnh · 9 Ảnh mẫu · 10 Thời điểm quan sát quá khứ · 11 YOLO thật · 12 Bounding box · 13 Xác minh/hiệu chỉnh ·
14 Lưu PostgreSQL/MinIO qua backend · 15 Biểu đồ giám sát · 16 Cảnh báo · 17 Nhật ký · 18 Thay bẫy · 19 Bảo trì ·
20 Báo cáo CSV · 21 Native share sheet · 22 Thông báo · 23 Đồng bộ với Web qua backend dùng chung.

## Yêu cầu phi chức năng

Tiếng Việt toàn bộ; giờ Asia/Ho_Chi_Minh; touch target ≥ 44pt/48dp; severity luôn có nhãn + icon; loading/error/empty;
pull-to-refresh; FlatList cho danh sách; không mock runtime; không fake telemetry; bảo mật token (SecureStore, không log).

## Vai trò (backend `accounts.py`)

| Vai trò    | Quyền                                                                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| ADMIN      | tất cả 14 quyền                                                                                                                           |
| FARMER     | detection:run, detection:verify, alert:manage, journal:write, journal:delete, report:export                                               |
| TECHNICIAN | station:write, station:sync, maintenance:write, detection:run, detection:verify, alert:manage, alert:assign, journal:write, report:export |
