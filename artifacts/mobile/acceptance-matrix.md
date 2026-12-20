# Acceptance matrix (AC-01 – AC-113)

Tổng hợp: DEFERRED_BY_PROJECT_OWNER: 3, NOT_VERIFIED: 2, PARTIAL: 10, PASS: 98

| AC | Tiêu chí | Trạng thái | Bằng chứng |
|---|---|---|---|
| AC-01 | Audit backend/Web thực tế | PASS | OpenAPI live + mã nguồn + docs; docs/API_INVENTORY.md |
| AC-02 | API inventory đầy đủ | PASS | 77 operation, phân loại SUPPORTED 56 / ADAPTATION 1 / DEFERRED 14 / N/A 6 |
| AC-03 | Khởi tạo dự án | PASS | Expo SDK 58 |
| AC-04 | Một codebase cross-platform | PASS | Không có mã tách theo nền tảng ngoài Platform.select |
| AC-05 | TypeScript strict | PASS | tsc --noEmit 0 lỗi |
| AC-06 | Dependencies tương thích Expo | PASS | npx expo install; expo-doctor 20/20 |
| AC-07 | Cấu hình môi trường | PASS | EXPO_PUBLIC_API_BASE_URL; chạy với :18000 |
| AC-08 | AGENTS.md + tài liệu kiến trúc | PASS | AGENTS.md, docs/* |
| AC-09 | Design system thống nhất | PASS | src/theme/tokens.ts; ảnh chụp |
| AC-10 | Giao diện tiếng Việt | PASS | Ảnh chụp runtime |
| AC-11 | Bottom navigation | PASS | XCUITest dùng 5 tab |
| AC-12 | Protected routes | PASS | Stack.Protected; test component + E2E đăng xuất |
| AC-13 | Safe area & bàn phím | PASS | Ảnh chụp; form nhật ký/bảo trì nhập liệu E2E |
| AC-14 | Loading/error/empty | PASS | Component test; ảnh lỗi 409/mạng |
| AC-15 | Phù hợp điện thoại | PASS | iPhone 17 Pro runtime |
| AC-16 | Demo login | PASS | E2E test01/11; integration |
| AC-17 | Khôi phục phiên | PASS | E2E test11 (tắt/mở app); component test |
| AC-18 | SecureStore | PASS | tokenStorage + component test |
| AC-19 | Logout | PASS | E2E + integration (401 sau logout) |
| AC-20 | Phiên hết hạn | PASS | Component test: 401 /auth/me, hết hạn cục bộ |
| AC-21 | HTTP 401/403 | PASS | Component test; integration 403 không mất phiên |
| AC-22 | RBAC tương thích backend | PASS | role.permissions; E2E menu FARMER vs TECHNICIAN |
| AC-23 | Cô lập cache tài khoản | PASS | Component test + E2E đổi tài khoản (test11) |
| AC-24 | Dashboard API thật | PASS | E2E test01 + ảnh |
| AC-25 | Danh sách vùng trồng | PASS | E2E test02 |
| AC-26 | Chi tiết vùng trồng | PASS | E2E test02 |
| AC-27 | Chi tiết lô | PARTIAL | Màn hình có, API integration PASS; chưa có bước E2E riêng |
| AC-28 | Danh sách trạm | PASS | E2E test02 |
| AC-29 | Chi tiết trạm | PASS | E2E test02 |
| AC-30 | Cấu hình trạm theo quyền | PASS | Integration FARMER 403/TECHNICIAN 200; màn hình sửa theo station:write (E2E chỉ xem) |
| AC-31 | Lịch sử phiên bẫy | PASS | E2E test02 (phiên DEMO_HISTORICAL) |
| AC-32 | Không fake telemetry | PASS | Pin/tín hiệu 'Không có dữ liệu thiết bị'; integration kiểm tra null |
| AC-33 | Camera được triển khai | PASS | Đã triển khai; Simulator: quyền + mở + hủy (test05); chụp thật = AC-112 |
| AC-34 | Chọn ảnh thư viện | PASS | E2E test04 (Photo Picker iOS 26) |
| AC-35 | Chọn ảnh mẫu | PASS | E2E test03 |
| AC-36 | Xem trước ảnh | PASS | E2E test03/04 |
| AC-37 | Kiểm tra ảnh | PASS | Magic bytes/kích thước (unit); backend kiểm tra lại |
| AC-38 | Multipart upload | PASS | E2E test04 (bytes giữ nguyên 886314) + integration |
| AC-39 | YOLO thật | PASS | YOLO26n v3 CPU ~1,5 s; E2E + integration |
| AC-40 | Chọn ngày lịch sử | PASS | E2E test03 (9 ngày trước, Chế độ DEMO) |
| AC-41 | Lịch sử + ảnh mẫu | PASS | E2E test03; TEST-HIST-02 |
| AC-42 | Lịch sử + upload | PARTIAL | TEST-HIST-03 (integration thật); E2E upload dùng 'Lúc gửi ảnh' |
| AC-43 | Chống gửi trùng | PASS | ref + trạng thái mutation; backend 200 duplicate/409 hiển thị đúng (E2E 409) |
| AC-44 | Quy đổi múi giờ | PASS | Unit test giờ VN; TEST-HIST-08 (+07:00) |
| AC-45 | Bounding box chính xác | PASS | Unit test contain/letterbox; ảnh runtime khớp vị trí rầy |
| AC-46 | Ảnh dọc/ngang | PARTIAL | Unit test cả hai hướng; dữ liệu thật chỉ có ảnh dọc 1920×2560 |
| AC-47 | Loại box MODEL | PASS | E2E test03 + integration |
| AC-48 | Tạo box MANUAL | PASS | E2E test03 (kéo vẽ, DB detection #26: 1 MANUAL confidence null) + integration |
| AC-49 | Serialize MODEL/MANUAL | PASS | Unit + integration (422 khi sai) |
| AC-50 | Xác nhận | PASS | E2E test03/04 |
| AC-51 | VERIFIED | PASS | E2E test04; integration |
| AC-52 | ADJUSTED | PASS | E2E test03; integration |
| AC-53 | REJECTED | PASS | Integration (không có record); nút trong app |
| AC-54 | Lịch sử nhận diện | PARTIAL | Màn hình + API PASS; chưa có bước E2E riêng |
| AC-55 | Persistence PostgreSQL | PASS | database-evidence/test-db-*.txt |
| AC-56 | Persistence MinIO | PASS | database-evidence/test-minio-objects.txt |
| AC-57 | Tổng quan giám sát | PASS | E2E test06 |
| AC-58 | Biểu đồ theo ngày quan sát | PASS | TEST-HIST-06; ảnh biểu đồ |
| AC-59 | Lọc khoảng ngày | PASS | E2E test06 (14 ngày) |
| AC-60 | Thiếu dữ liệu ≠ 0 | PASS | Unit + TEST-HIST-06 + ảnh (đường bị ngắt) |
| AC-61 | Không cộng dồn sai | PASS | Hiển thị giá trị backend; integration |
| AC-62 | Danh sách cảnh báo | PASS | E2E test07 |
| AC-63 | Chi tiết cảnh báo | PASS | E2E test07 |
| AC-64 | Hành động theo quyền | PASS | Integration (FARMER assign 403); E2E test07 |
| AC-65 | Vòng đời tương thích backend | PASS | Integration đầy đủ; gợi ý UI cùng quy tắc |
| AC-66 | Ghi chú & đính kèm | PARTIAL | Integration PASS; E2E ghi chú; đính kèm chưa E2E |
| AC-67 | Danh sách/chi tiết nhật ký | PASS | E2E test08 |
| AC-68 | Tạo nhật ký | PASS | E2E test08 |
| AC-69 | Sửa/xóa theo quyền | PARTIAL | Integration PASS; màn hình có, chưa E2E |
| AC-70 | Đính kèm nhật ký | PARTIAL | Integration PASS; chưa E2E |
| AC-71 | Thay bẫy | PASS | Integration (phiên mới, Chưa có dữ liệu, khóa trường); form có |
| AC-72 | Bảo trì | PASS | E2E test11 + integration |
| AC-73 | Xem trước báo cáo | PASS | E2E test09 |
| AC-74 | Tạo báo cáo | PASS | E2E test09 |
| AC-75 | Tải CSV | PASS | E2E test09 (UTF-8 BOM) |
| AC-76 | Share sheet iOS | PASS | E2E test09 ảnh share sheet |
| AC-77 | Danh sách thông báo | PASS | E2E test10 |
| AC-78 | Số chưa đọc | PASS | E2E test10 |
| AC-79 | Đánh dấu đã đọc | PASS | E2E test10 + integration |
| AC-80 | Cô lập trạng thái đọc | PASS | Integration (FARMER không ảnh hưởng ADMIN) |
| AC-81 | Mobile → Web | PARTIAL | Dữ liệu tạo từ Mobile nằm trong PostgreSQL/MinIO dùng chung và đọc lại qua cùng API mà Web dùng; chưa mở Web UI để kiểm tra trực quan |
| AC-82 | Web → Mobile | PARTIAL | Cùng backend/API; chưa thao tác Web UI trong đợt này |
| AC-83 | Tải ảnh ký | PASS | Runtime + integration |
| AC-84 | Phục hồi URL ký hết hạn | PARTIAL | Logic làm mới tối đa 2 lần (mã + component); chưa chờ hết TTL 15 phút trong E2E |
| AC-85 | Xử lý lỗi mạng | PASS | Component test; E2E hiển thị lỗi 409 và lỗi mạng |
| AC-86 | Unit tests PASS | PASS | 62 test |
| AC-87 | Component tests PASS | PASS | 18 test |
| AC-88 | Integration thật PASS | PASS | 24/24 |
| AC-89 | Workflow trên Simulator | PASS | XCUITest 11 luồng |
| AC-90 | E2E iOS trong phạm vi khả thi | PASS | XCUITest thay Maestro (không có sẵn) |
| AC-91 | Typecheck PASS | PASS |  |
| AC-92 | ESLint 0 lỗi | PASS | 0 lỗi, 0 cảnh báo |
| AC-93 | Expo doctor | PASS | 20/20 |
| AC-94 | Cấu hình iOS | PASS | app.config.ts, quyền tiếng Việt, không micro/vị trí |
| AC-95 | Build native Simulator | PASS | Debug + Release (xcodebuild) |
| AC-96 | Cấu hình Android | PASS | package, adaptive icon, quyền chặn, eas profile |
| AC-97 | Hướng dẫn Android | PASS | docs/ANDROID_SETUP_GUIDE.md |
| AC-98 | Ghi rõ giới hạn thiết bị thật | PASS | docs/KNOWN_LIMITATIONS.md |
| AC-99 | Không credential/token | PASS | security-evidence/security-scan.txt |
| AC-100 | Không bypass auth/RBAC | PASS |  |
| AC-101 | Không mock runtime | PASS | Mock chỉ trong jest |
| AC-102 | Model checksum không đổi | PASS | eb51ae3a…59c |
| AC-103 | Backend/Web bảo toàn | PASS | git status 0 thay đổi |
| AC-104 | Dữ liệu dev bảo toàn | PASS | Số dòng dev DB không đổi; không ghi :8000 |
| AC-105 | Local demo guide | PASS | docs/LOCAL_DEMO_GUIDE.md |
| AC-106 | iOS build guide | PASS | docs/IOS_BUILD_GUIDE.md |
| AC-107 | Báo cáo & bằng chứng | PASS | artifacts/mobile |
| AC-108 | Không commit/push/deploy | PASS | Repo git do scaffold tạo đã được gỡ; không commit |
| AC-109 | Android Emulator runtime | DEFERRED_BY_PROJECT_OWNER |  |
| AC-110 | Android APK | DEFERRED_BY_PROJECT_OWNER |  |
| AC-111 | Android E2E | DEFERRED_BY_PROJECT_OWNER |  |
| AC-112 | Camera iPhone thật | NOT_VERIFIED | Không có thiết bị trong đợt này |
| AC-113 | Cài đặt/ký iPhone thật | NOT_VERIFIED | Không có thiết bị/Apple ID |
