# AGENTS.md — Quy tắc bắt buộc cho coding agents (bc15102_mobile)

Đọc toàn bộ trước khi sửa mã. Nếu mâu thuẫn với tài liệu khác → dừng và báo Project Owner (PO).

## 1. Tổng quan

- **AgriGuard AI Mobile**: client di động (React Native + Expo, TypeScript strict) của hệ thống giám sát rầy chổng cánh
  trên bẫy dính vàng. **Một codebase** cho iOS và Android. Đợt hiện tại: nghiệm thu **iOS Simulator**; Android runtime
  `DEFERRED_BY_PROJECT_OWNER`.
- Dùng chung backend FastAPI (`bc15102_be`), PostgreSQL, MinIO, YOLO26n. **Không** backend/DB riêng; **không** kết nối
  trực tiếp PostgreSQL/MinIO; mọi nghiệp vụ đi qua REST API.
- Mục tiêu: demo/cuộc thi — chức năng thật > giao diện đẹp > dễ trình diễn > tích hợp ổn định > maintainability.

## 2. Công nghệ (phiên bản thực tế trong package-lock.json)

Expo SDK 58 · React Native 0.88 · React 19.3 · TypeScript 6 (strict + noUncheckedIndexedAccess) · Expo Router 58 ·
TanStack Query 5 · React Hook Form 7 + Zod 4 · StyleSheet + design tokens (`src/theme/tokens.ts`) · lucide-react-native ·
react-native-svg (bounding box, biểu đồ) · expo-image-picker (camera + thư viện) · expo-image-manipulator (HEIC→JPEG) ·
expo-secure-store · @react-native-community/datetimepicker · expo-file-system (API `File`/`Paths` mới) · expo-sharing ·
Jest (jest-expo) + React Native Testing Library 14 (render/fireEvent là **async**) · XCUITest (E2E iOS).

Cài dependency: `npx expo install <pkg>` (chọn phiên bản tương thích SDK). Không thêm dependency native nặng khi không cần.
Không dùng WebView cho UI/biểu đồ. Không Redux.

## 3. Cấu trúc & ranh giới

```
app/                 route Expo Router — file mỏng, chỉ re-export màn hình
src/features/<mod>/  màn hình + component nghiệp vụ theo module
src/components/      ui/ (primitives, forms, badges, SignedImage), layout/, charts/, feedback/
src/services/api/    client.ts (fetch, lỗi, multipart, binary), errors.ts, endpoints.ts (endpoint THẬT)
src/services/        queryClient, queryKeys (accountId-prefixed), permissions, session/, files/
src/hooks/queries.ts hook TanStack Query cho mọi module
src/utils/           hàm thuần có unit test: date (giờ VN), boxes (tọa độ), image, domain, journal, links
src/schemas/         zod schema của form
src/types/api.ts     kiểu theo OpenAPI thực tế
```

- Route component không chứa business logic. Shared logic không phụ thuộc API riêng iOS; khác biệt nền tảng dùng
  `Platform.select` trong adapter (ví dụ `AppDateTimeField`, `shareFile`).

## 4. Quy ước API

- Thành công: raw object/array; 204 không body. Lỗi → `ApiError` (tiếng Việt, `kind`, `code`, `requestId`, `fieldErrors`).
- Không fallback mock khi lỗi. Không tự retry mutation. Query chỉ retry 1 lần với lỗi mạng/5xx.
- Token chỉ trong header `Authorization: Bearer`; không đưa vào URL; không log token/Authorization.
- Multipart: `FormData.append('file', { uri, name, type })`; KHÔNG tự đặt `Content-Type`/boundary; không base64 JSON.
- Chỉ gọi endpoint có trong `docs/API_INVENTORY.md`.

## 5. Xác thực & phân quyền

- Demo auth của backend. Token trong SecureStore (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`); hồ sơ luôn lấy từ `/auth/me`.
- 401 (request có token) → xóa phiên + toàn bộ query cache + tệp tạm → màn Đăng nhập kèm thông báo.
  403 → hiển thị "không có quyền", KHÔNG đăng xuất.
- Quyền = `role.permissions` từ backend (`can()`, `PermissionGuard`); không suy từ tên vai trò. Ẩn UI không thay authz backend.
- Query key luôn bắt đầu bằng `accountId` (`qk()`); đăng xuất/đổi tài khoản gọi `queryClient.clear()`.
- Không hardcode mật khẩu. Không đăng ký/quên mật khẩu/OAuth/refresh token.

## 6. Nghiệp vụ bắt buộc

- **Ảnh**: chỉ gửi khi người dùng bấm "Phân tích bằng AI". JPEG/PNG giữ nguyên bytes (quality 1, không resize).
  HEIC → JPEG (0,95) và báo rõ. Định dạng xác định theo magic bytes.
- **Thời điểm quan sát**: mặc định không gửi `capturedAt` (giờ máy chủ). Người dùng chọn → gửi ISO 8601 UTC. Hiển thị theo
  Asia/Ho_Chi_Minh (UTC+7 cố định, `src/utils/date.ts`), không phụ thuộc múi giờ thiết bị. Không lấy thời điểm từ tên tệp/EXIF.
  Không tạo phiên bẫy ở client — backend tự tạo phiên `DEMO_HISTORICAL` khi bật chế độ lịch sử.
- **Bounding box**: chuẩn hóa 0..1 (x,y,w,h) theo ảnh đã xoay EXIF; dùng `width/height` của `CaptureImage`; ánh xạ contain
  có letterbox (`containLayout`). Không vẽ khung lên ảnh annotated. MODEL: gửi `id` + `source:'MODEL'` + tọa độ nguyên vẹn,
  chỉ đổi `rejected`. MANUAL: không id, `confidence:null`. Số chính thức = `verifiedCount` backend trả về.
- **Giám sát**: null ≠ 0 ("Chưa có dữ liệu"); không cộng dồn ảnh của cùng bẫy hay giữa phiên; biểu đồ theo ngày quan sát.
  "Quan sát cuối" ≠ "lớn nhất quan sát được".
- PENDING không hiển thị như đã xác minh; REJECTED không phải 0 con. Không tự tạo cảnh báo/mức độ. Không chỉ dẫn thuốc BVTV.

## 7. Bảo mật

Không secrets trong `EXPO_PUBLIC_*` (chỉ URL backend/timeout). Không tắt TLS/ATS toàn cục. Không analytics bên thứ ba.
Không lưu URL ký lâu dài. Không commit `.env*`, signing credentials.

## 8. Kiểm thử & Definition of Done

```
npm run typecheck && npm run lint && npm run format:check && npm test
scripts/run-integration.sh                     # backend thật (test stack :18000, YOLO thật)
scripts/ios-uitest.sh <SIMULATOR_UDID>         # XCUITest trên iOS Simulator
npx expo-doctor
```

Xong = typecheck/lint/test PASS, không `any`, không eslint-disable rộng, tài liệu cập nhật, có bằng chứng runtime thật
cho tính năng runtime. Không đánh dấu PASS chỉ dựa trên đọc mã.

## 9. Cấm

Sửa `bc15102_be`/`bc15102_fe`; đổi schema DB/business rule; reset DB / xóa Docker volume / xóa dữ liệu MinIO; chạy test ghi
dữ liệu trên dev backend (:8000); commit/push; build EAS từ xa; upload App Store/TestFlight/Play; cài Android toolchain.

## 10. Lưu ý môi trường

Đường dẫn dự án chứa ký tự Unicode (`Đối tác`) làm CocoaPods lỗi encoding → build native qua `scripts/ios-native.sh`
(đồng bộ sang thư mục ASCII). Xem docs/TROUBLESHOOTING.md.
