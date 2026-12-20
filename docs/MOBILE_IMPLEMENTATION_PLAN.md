# Kế hoạch triển khai (MB-00 → MB-09)

| Phase | Nội dung                                                                                             | Kết quả                      |
| ----- | ---------------------------------------------------------------------------------------------------- | ---------------------------- |
| MB-00 | Audit backend/Web/OpenAPI, API inventory, test stack                                                 | Xong — docs/API_INVENTORY.md |
| MB-01 | Khởi tạo Expo SDK 58, TS strict, ESLint/Prettier, Jest, app.config.ts, eas.json, icon từ logo sẵn có | Xong                         |
| MB-02 | Design tokens, component UI, Expo Router (5 tab, tab Nhận diện ở giữa), route bảo vệ                 | Xong                         |
| MB-03 | API client, demo auth, SecureStore, 401/403, RBAC, query keys theo tài khoản                         | Xong                         |
| MB-04 | Dashboard, vùng/lô, trạm, cấu hình, phiên bẫy                                                        | Xong                         |
| MB-05 | Nhận diện: camera/thư viện/ảnh mẫu, thời điểm lịch sử, YOLO thật, bounding box, xác minh             | Xong                         |
| MB-06 | Giám sát (SVG chart), cảnh báo + vòng đời                                                            | Xong                         |
| MB-07 | Nhật ký, thay bẫy, bảo trì, báo cáo CSV + share, thông báo, tài khoản/cài đặt                        | Xong                         |
| MB-08 | Unit/component/integration (backend thật)/XCUITest trên Simulator                                    | Xong — xem TESTING_GUIDE     |
| MB-09 | Build Release Simulator, tài liệu, báo cáo nghiệm thu                                                | Xong — artifacts/mobile      |

Môi trường kiểm thử: isolated test stack của backend (`agriguard-test`, cổng 18000, DB/MinIO riêng, YOLO bật).
Dev stack (cổng 8000) chỉ được đọc (không ghi dữ liệu).
