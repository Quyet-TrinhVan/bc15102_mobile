# BÁO CÁO NGHIỆM THU — AGRIGUARD AI MOBILE (iOS-first)

Người nhận: Project Owner. Ngày: 20/12/2026. Phạm vi: MB-00 → MB-09.

## 1. Tóm tắt điều hành

Ứng dụng di động AgriGuard AI (React Native + Expo SDK 58, TypeScript strict, **một codebase iOS/Android**) đã được xây dựng
hoàn chỉnh và chạy thật trên **iOS Simulator** (iPhone 17 Pro, iOS 26.5) với **backend FastAPI thật**, PostgreSQL, MinIO và
**YOLO26n thật**. Mọi chức năng bắt buộc (đăng nhập demo, dashboard, vùng/trạm, nhận diện bằng camera/thư viện/ảnh mẫu,
quan sát lịch sử, bounding box và xác minh, giám sát, cảnh báo, nhật ký/thay bẫy, bảo trì, báo cáo CSV + share sheet,
thông báo) đã triển khai và có bằng chứng runtime.

| Loại kiểm thử | Kết quả |
|---|---|
| Unit (Jest) | **62/62 PASS** |
| Component (RNTL) | **18/18 PASS** |
| Integration với backend thật (test stack, YOLO thật) | **24/24 PASS** |
| E2E iOS Simulator (XCUITest, backend thật) | **11/11 luồng PASS** với mã nguồn cuối — lượt đầy đủ cuối 9/11; test04, test07 (và test03 sau khi siết kiểm tra khung thủ công) PASS khi chạy lại riêng (xem §30) |
| Typecheck / ESLint / Prettier / expo-doctor | 0 lỗi / 0 lỗi, 0 cảnh báo / sạch / 20/20 |
| iOS native build | Debug + Release cho Simulator thành công |

Hai lỗi thật đã được UI test phát hiện và sửa: (1) upload ảnh thư viện qua `fetch`+FormData thất bại trên iOS → chuyển sang
upload multipart native; (2) vẽ khung thủ công bị ScrollView chiếm cử chỉ → khóa cuộn khi vẽ.

Chưa kiểm chứng: iPhone thật (camera chụp thật, ký ứng dụng) — NOT_VERIFIED; Android runtime — DEFERRED_BY_PROJECT_OWNER.

## 2. Trạng thái tổng thể

| Mức sẵn sàng | Trạng thái |
|---|---|
| Implementation complete | ĐẠT |
| Local integration ready | ĐẠT |
| iOS Simulator ready | ĐẠT |
| iPhone physical-device ready | CHƯA KIỂM CHỨNG |
| Android source/configuration ready | ĐẠT |
| Android runtime ready | DEFERRED_BY_PROJECT_OWNER |
| Public distribution ready | KHÔNG (ngoài phạm vi) |

## 3. Quyết định kiến trúc

docs/ADR.md (M-ADR-01…12): Expo SDK 58; StyleSheet + tokens; biểu đồ SVG tự viết; camera qua image picker; giờ VN = UTC+7
cố định; mặc định không gửi `capturedAt`; query key theo tài khoản + xóa cache khi đổi tài khoản; tải CSV bằng fetch có
header; **upload tệp bằng `File.upload` native**; build qua bản sao đường dẫn ASCII; E2E bằng XCUITest.

## 4. Audit hệ thống hiện có

OpenAPI live của dev (:8000) và test (:18000) giống hệt nhau (77 operation). Đã đọc router/service detection (analyze,
confirm, historical BE-10A.1, duplicate policy), alerts (vòng đời), journals (thay bẫy), monitoring (null vs 0), images
(token ký), accounts (ma trận quyền), HTTP client/constants/utils của Web. Phát hiện: test stack mặc định `AI_ENABLED=false`,
chưa seed → đã seed bằng lệnh insert-only được tài liệu hóa và tạo lại riêng container test với AI + chế độ lịch sử bật.

## 5. Phiên bản thực tế

Node 24.15, npm 11.12, Xcode 27.3 (27C47), CocoaPods 1.17, iOS Simulator runtime 26.5, Expo 58.1.4, React Native 0.88.2,
React 19.3.0, TypeScript 6.0, expo-router 58.1.1, TanStack Query 5.108, RHF 7.94, Zod 4.6, react-native-svg 15.16.

## 6. Dependency inventory

artifacts/mobile/dependency-inventory.md (cài bằng `npx expo install`, ghim package-lock.json). reanimated/worklets/
gesture-handler là phụ thuộc bắt buộc của expo-router 58 (không dùng trực tiếp).

## 7. Cấu trúc dự án

`app/` (31 route mỏng + 2 layout) · `src/features/*` (màn hình theo module) · `src/components` · `src/services` ·
`src/hooks` · `src/utils` · `src/schemas` · `src/types` · `tests/{unit,component,integration}` · `e2e/ios` · `scripts` ·
`docs` · `artifacts/mobile`. Khoảng 12.600 dòng TypeScript trong `src/` + `app/`.

## 8–10. Design system, điều hướng, màn hình

docs/DESIGN_SYSTEM.md (màu thương hiệu Web, severity luôn có nhãn + icon, touch ≥ 44pt), docs/NAVIGATION_MAP.md (5 tab,
tab Nhận diện ở giữa nổi bật, menu "Khác" theo quyền), artifacts/mobile/screen-inventory.md (32/32 màn hình yêu cầu được đáp
ứng bằng 31 route + sheet/modal). Icon/splash dựng từ logo sẵn có của Web.

## 11–12. Xác thực & RBAC

Demo auth backend; token trong SecureStore (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`); khôi phục phiên bằng `/auth/me`; 401 → xóa
phiên + cache + tệp tạm, quay về Đăng nhập kèm thông báo; 403 không đăng xuất; quyền lấy từ `role.permissions`.
E2E: FARMER không thấy "Ghi nhận bảo trì", TECHNICIAN thấy; tắt/mở app khôi phục phiên; đổi sang ADMIN không lộ dữ liệu cũ.

## 13. API client

`src/services/api/client.ts`: JSON/204/raw array, timeout + AbortSignal, query lặp khóa, lỗi chuẩn hóa tiếng Việt + request
ID, tải nhị phân, **`httpUpload` multipart native**. Không retry mutation, không log token, token không trong URL.

## 14–15. Dashboard, vùng/trạm

Số liệu từ `/monitoring/summary`, biểu đồ 14 ngày `/monitoring/trend`, trạm cần chú ý, cảnh báo, hoạt động. Không cộng dồn
phía client; "Rầy trên bẫy hiện tại" chỉ hiển thị khi có trạm có dữ liệu. Trạm: không giả lập ONLINE/pin/tín hiệu.
Cấu hình trạm phân biệt "mong muốn" và "thiết bị chưa đồng bộ".

## 16–18. Camera/thư viện, ảnh mẫu, quan sát lịch sử

- Thư viện: quality 1, không chỉnh sửa, biểu diễn gốc; magic bytes; HEIC→JPEG có thông báo. Bằng chứng: ảnh 886.314 bytes
  trên máy → `size_bytes = 886314` trong PostgreSQL (detection #12).
- Camera: xin quyền đúng lúc; Simulator: hộp thoại quyền → giao diện chụp hệ thống → hủy an toàn (test05). Chụp thật cần iPhone.
- Ảnh mẫu: 10 ảnh từ backend, ghi chú "Ảnh mẫu phục vụ kiểm thử và trình diễn".
- Lịch sử: chọn ngày/giờ theo giờ VN, badge "Chế độ DEMO", cảnh báo khi trước phiên hiện tại; backend tạo phiên
  `DEMO_HISTORICAL` (E2E test03: 9 ngày trước).

## 19–20. Suy luận AI & xác minh bounding box

YOLO26n (v3) CPU, ~1,3–1,6 s/ảnh. Box chuẩn hóa 0..1 ánh xạ contain/letterbox theo kích thước ảnh đã xoay EXIF; khung
khớp đúng vị trí rầy trên ảnh runtime. MODEL: chỉ loại/khôi phục; MANUAL: kéo vẽ, vẽ lại, xóa; serialize `source` tường
minh. E2E test03: loại 1 khung AI + vẽ 1 khung thủ công → ADJUSTED, số do backend trả về.

## 21–22. Giám sát & cảnh báo

Biểu đồ SVG theo ngày quan sát, đường bị ngắt ở ngày không có quan sát (ảnh chụp), ngưỡng DEMO_DEFAULT có ghi chú; thống kê
(đã sửa nhãn `sessionTotal`). Cảnh báo: danh sách/lọc, chi tiết (ảnh, quan sát kích hoạt, lịch sử), tiếp nhận/giao/đổi
trạng thái (RESOLVED bắt buộc ghi chú)/ghi chú/đính kèm theo quyền.

## 23–24. Nhật ký/bảo trì, báo cáo/thông báo

Nhật ký (8 loại, gồm thay bẫy — khóa trường sau khi lưu, phiên mới "Chưa có dữ liệu"), đính kèm sau khi lưu không tạo trùng.
Bảo trì theo trạm. Báo cáo: xem trước → tạo → tải CSV (UTF-8 BOM, `Content-Disposition`) → share sheet iOS (ảnh chụp).
Thông báo: theo tài khoản, đọc/đọc tất cả, điều hướng theo `link` backend.

## 25. Nhất quán đa client

Mobile và Web dùng chung API/DB/MinIO; dữ liệu tạo từ Mobile (detection, cảnh báo, nhật ký, báo cáo) nằm trong PostgreSQL
test và đọc lại được qua cùng endpoint Web sử dụng. **Chưa** mở Web UI để đối chiếu trực quan trong đợt này (PARTIAL).

## 26–27. Môi trường & runtime iOS Simulator

iPhone 17 Pro (UDID 9D0933D8-9BC1-44F5-A7F9-FFD179DF85EF), iOS 26.5; app Release (JS nhúng) trỏ
`http://127.0.0.1:18000/api/v1` (test stack). Ảnh chụp runtime: `artifacts/mobile/screenshots/ios/final/`.

## 28. Unit/component

80/80 PASS (`npx jest`). Nội dung: docs/TESTING_GUIDE.md.

## 29. Integration với API thật

24/24 PASS — `artifacts/mobile/api-evidence/integration-*.json`, `test-results/integration-*.xml`. Gồm TEST-HIST-01…08:
ngày hiện tại; quá khứ (phiên DEMO_HISTORICAL đúng ngày); trước phiên hiện tại + upload JPEG thật (bytes giữ nguyên);
dùng lại ảnh cho ngày khác (201) / cùng thời điểm (200 duplicate với PENDING, 409 khi đã xác nhận); biểu đồ theo ngày quan sát,
ngày trống = null; phiên hiện tại không đổi, ảnh đến muộn không sinh cảnh báo; tương lai/thiếu múi giờ/sai định dạng → 422,
`+07:00` được hiểu đúng.

## 30. E2E (XCUITest trên iOS Simulator, backend thật)

| Luồng | Kết quả | Ghi chú |
|---|---|---|
| test01 Đăng nhập (lỗi kiểm tra, sai mật khẩu), Dashboard | PASS | |
| test02 Vùng trồng, trạm, chi tiết, phiên bẫy | PASS | |
| test03 Ảnh mẫu + ngày quá khứ + YOLO + loại box AI + vẽ box thủ công + ADJUSTED | PASS | Kiểm tra số khung tăng đúng 1; DB detection #26: 1 MANUAL (confidence null), 1 bị loại, verified 13 = 13 − 1 + 1 |
| test04 Thư viện ảnh → upload → YOLO → VERIFIED | PASS khi chạy lại | Lượt đầy đủ cuối: 409 `IMAGE_ALREADY_PROCESSED` vì cùng ảnh đã xác nhận trong phiên (đúng quy tắc backend); script nay xoay vòng ảnh |
| test05 Camera: quyền → mở → hủy | PASS | Không chụp được trên Simulator |
| test06 Giám sát (biểu đồ, lịch sử) | PASS | |
| test07 Cảnh báo (xem, tiếp nhận, ghi chú, đổi trạng thái) | PASS khi chạy lại | Lượt đầy đủ cuối fail do phụ thuộc trạng thái cảnh báo (đã RESOLVED); test sửa để chọn trạng thái hợp lệ app gợi ý → PASS |
| test08 Nhật ký (danh sách, tạo) | PASS | |
| test09 Báo cáo (xem trước, tạo, tải CSV, share sheet) | PASS | |
| test10 Thông báo, đọc tất cả, menu FARMER, tài khoản | PASS | |
| test11 TECHNICIAN bảo trì, khôi phục phiên, đổi tài khoản ADMIN | PASS | |

Maestro không có sẵn trên máy và việc cài đặt bị chặn trong phiên làm việc; XCUITest (đi kèm Xcode) được dùng thay thế.

## 31. Bằng chứng PostgreSQL/MinIO

`artifacts/mobile/database-evidence/`: bảng detection (VERIFIED/ADJUSTED/REJECTED, `DEMO_OBSERVATION`, phiên DEMO),
đếm bảng liên quan, kiểm tra tồn tại object MinIO cho từng ảnh (tất cả OK); bản nháp đã bỏ không còn.

## 32. Quét bảo mật

`artifacts/mobile/security-evidence/security-scan.txt`: không có mật khẩu/secret backend nào trong repo mobile, không token,
không `console.log`, chỉ 3 biến `EXPO_PUBLIC_*` (URL/timeout), không tắt ATS. `npm audit`: 24 moderate (tooling, css-what qua
react-native-svg), 0 high/critical.

Lưu ý độ tin cậy: một lượt trước đó test03 PASS dù thao tác kéo không tạo được khung (kéo rơi vào header); đã phát hiện
khi đối chiếu DB, sửa test để kiểm tra số khung tăng đúng 1 và xác minh lại bằng DB.

## 33. Toàn vẹn hệ thống hiện có

`security-evidence/existing-system-integrity.txt`: `bc15102_be`, `bc15102_fe` git 0 thay đổi; checksum model
`eb51ae3a…59c` không đổi; 10 ảnh mẫu không đổi; số dòng dev DB không đổi (không ghi vào :8000); volume Docker còn nguyên.
Thay đổi duy nhất ngoài repo mobile: dữ liệu demo + dữ liệu kiểm thử trong **test stack** và container test backend được tạo lại
với `AI_ENABLED=true`, `DEMO_HISTORICAL_OBSERVATIONS_ENABLED=true` (vẫn để nguyên để PO chạy lại test). Trả test stack về
cấu hình mặc định: `cd bc15102_be && docker compose -p agriguard-test --env-file .env.test up -d --no-deps --no-build backend`.

Phát hiện về hợp đồng backend (không sửa backend): cùng một ảnh không dùng lại được trong cùng một ngày lịch sử đã có phiên
DEMO (409), dù khác giờ — chỉ dùng lại được ở ngày khác.

## 34. iOS native build

`scripts/ios-native.sh debug|release <UDID>` (prebuild + pod install + xcodebuild) thành công; log `build-evidence/`.
Artifact: `.app` cho Simulator (không phải `.ipa`). UI test build Release + target `AgriGuardAIUITests`.

## 35–36. Android

Cấu hình sẵn (package, versionCode, adaptive icon, quyền chặn, eas profile APK); hướng dẫn docs/ANDROID_SETUP_GUIDE.md.
Runtime/APK/E2E: DEFERRED_BY_PROJECT_OWNER.

## 37–38. Ma trận

`acceptance-matrix.md`: PASS 98 · PARTIAL 10 · NOT_VERIFIED 2 · DEFERRED_BY_PROJECT_OWNER 3. `gate-matrix.md`.

## 39–40. Vấn đề còn lại & blocker

`known-issues.md`. Không có blocker nghiệp vụ cho demo trên Simulator. PARTIAL chủ yếu: chưa có bước E2E riêng cho đính
kèm/sửa-xóa nhật ký/lịch sử nhận diện/chi tiết lô, chưa đối chiếu Web UI, chưa chờ hết TTL URL ký.

## 41. Quyết định tự đưa ra (không có chỉ dẫn PO)

1. Expo SDK 58 (stable mới nhất). 2. Gỡ `.git` + commit "Initial commit" do `create-expo-app` tự tạo (để tuân thủ "không commit").
3. Seed test stack + tạo lại container test với AI/historical bật. 4. Build qua bản sao ASCII. 5. XCUITest thay Maestro.
6. Mặc định "Lúc gửi ảnh" không gửi `capturedAt`. 7. Mobile chỉ xem cài đặt, không CRUD vùng/lô/trạm.
8. Upload tệp qua `expo-file-system` (sau khi phát hiện lỗi fetch+FormData). 9. Không chạy `npm audit fix --force`.

## 42. Hướng dẫn PO kiểm tra

1. `cd bc15102_mobile && npm ci && npm test && npm run test:integration` (cần test stack như TESTING_GUIDE).
2. `echo 'EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api/v1' > .env.local && scripts/ios-native.sh release <UDID>`
   (dev backend cần `AI_ENABLED=true`, `DEMO_HISTORICAL_OBSERVATIONS_ENABLED=true`).
3. Theo docs/LOCAL_DEMO_GUIDE.md. Xem ảnh `artifacts/mobile/screenshots/ios/final/`.

## 43. Lệnh khởi động demo

```bash
cd bc15102_be && docker compose up -d                 # dev stack (PO)
cd ../bc15102_mobile && npm ci
echo 'EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api/v1' > .env.local
xcrun simctl boot <UDID> && open -a "$(xcode-select -p)/Applications/Simulator.app"
scripts/ios-native.sh release <UDID>
```

## 44. Bước tiếp theo đề xuất

1. Chạy trên iPhone thật (camera chụp thật, ký bằng Apple ID của PO, backend truy cập qua LAN/HTTPS, `PUBLIC_BASE_URL`).
2. Cài Android Studio → chạy checklist Android.
3. Bổ sung E2E cho đính kèm, sửa/xóa nhật ký, lịch sử nhận diện; đối chiếu Web UI.
4. (Tùy chọn) Maestro flows; font Be Vietnam Pro; zoom/pan ảnh khi xác minh.

## Số liệu thực tế

Màn hình: 32 yêu cầu → 31 route + sheet/modal · Endpoint tích hợp: 56 SUPPORTED (+1 adaptation) · Unit: 62 · Component: 18 ·
Integration: 24 · E2E: 11 luồng XCUITest · Ảnh chụp runtime: xem `screenshots/ios/final/` · Build artifact: `.app` Simulator
(Debug, Release).
