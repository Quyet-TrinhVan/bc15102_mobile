# Tiến độ triển khai — AgriGuard AI Mobile

Cập nhật: 2026-12-20. Dùng tệp này để tiếp tục khi phiên làm việc bị gián đoạn.

| Phase                                   | Trạng thái                   | Ghi chú                                                                                  |
| --------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------- |
| MB-00 Audit                             | DONE                         | OpenAPI thực tế (78 operation), code backend/Web, test stack; docs/API_INVENTORY.md      |
| MB-01 Khởi tạo                          | DONE                         | Expo SDK 58, TS strict, ESLint/Prettier, Jest, app.config.ts, eas.json, icon từ logo Web |
| MB-02 Design system & điều hướng        | DONE                         | tokens, components, 5 tab, Stack.Protected                                               |
| MB-03 Auth & API                        | DONE                         | SecureStore, 401/403, RBAC, query key theo tài khoản                                     |
| MB-04 Dashboard & master data           | DONE                         |                                                                                          |
| MB-05 Nhận diện AI                      | DONE                         | camera/thư viện/ảnh mẫu, lịch sử DEMO, BoxCanvas, xác minh                               |
| MB-06 Giám sát & cảnh báo               | DONE                         |                                                                                          |
| MB-07 Nhật ký/bảo trì/báo cáo/thông báo | DONE                         |                                                                                          |
| MB-08 Kiểm thử                          | DONE (xem acceptance-matrix) | Jest 78/78, integration thật 24/24, XCUITest trên Simulator                              |
| MB-09 Build & bàn giao                  | DONE                         | Release Simulator build, tài liệu, báo cáo                                               |

## Môi trường đã thiết lập

- Test stack backend `agriguard-test` (:18000) đã seed dữ liệu demo và chạy với `AI_ENABLED=true`,
  `DEMO_HISTORICAL_OBSERVATIONS_ENABLED=true` (docs/TESTING_GUIDE.md). Dev stack (:8000) chỉ đọc.
- `.env.local` của mobile trỏ test stack (`http://127.0.0.1:18000/api/v1`).
- Thư mục build native: `$TMPDIR/agriguard-mobile-ios` (scripts/ios-native.sh, scripts/ios-uitest.sh).
- Simulator: iPhone 17 Pro, iOS 26.5, UDID 9D0933D8-9BC1-44F5-A7F9-FFD179DF85EF.

## Việc tiếp theo (nếu tiếp tục)

1. Kiểm thử trên iPhone thật (camera, ký ứng dụng) — cần thiết bị/Apple ID của PO.
2. Android: theo docs/ANDROID_SETUP_GUIDE.md sau khi PO cài Android Studio.
3. (Tùy chọn) Maestro flows nếu PO cài Maestro.
