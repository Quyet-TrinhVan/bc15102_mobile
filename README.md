# AgriGuard AI — Mobile App (iOS-first, cross-platform)

Ứng dụng di động React Native + Expo (TypeScript) cho hệ thống giám sát rầy chổng cánh AgriGuard AI.
Một codebase cho iOS và Android; dùng chung backend FastAPI, PostgreSQL, MinIO, YOLO26n với Web App.

> Trạng thái lệnh: ✅ đã chạy và kiểm chứng trong đợt này · ⚠️ chưa kiểm chứng · 👤 Project Owner thực hiện.

## 1. Yêu cầu

| Thành phần    | Phiên bản đã dùng                             | Ghi chú                               |
| ------------- | --------------------------------------------- | ------------------------------------- |
| Node.js / npm | 24.15 / 11.12                                 | ✅                                    |
| Expo SDK      | 58 (expo 58.1.4, RN 0.88.2)                   | qua `npx expo` — không cần cài global |
| Xcode         | 27.3 (iOS Simulator 26.5, iPhone 17 Pro)      | ✅                                    |
| CocoaPods     | 1.17                                          | ✅                                    |
| Backend       | `bc15102_be` (BE-10A.1) với `AI_ENABLED=true` | 👤 khởi chạy                          |

## 2. Cài đặt

```bash
cd bc15102_mobile
npm ci                       # ✅ cài đúng phiên bản theo package-lock.json
cp .env.example .env.local   # chỉnh EXPO_PUBLIC_API_BASE_URL
```

`EXPO_PUBLIC_API_BASE_URL` (chỉ địa chỉ backend — không bao giờ đặt secret):

| Môi trường                                       | Giá trị                                        |
| ------------------------------------------------ | ---------------------------------------------- |
| iOS Simulator + backend dev                      | `http://localhost:8000/api/v1`                 |
| iOS Simulator + test stack (đã dùng để kiểm thử) | `http://127.0.0.1:18000/api/v1` ✅             |
| Android Emulator (sau này)                       | `http://10.0.2.2:8000/api/v1` ⚠️               |
| iPhone thật cùng LAN                             | `http://<HOST_LAN_IP>:8000/api/v1` ⚠️ (xem §6) |
| Demo công khai                                   | `https://<BACKEND_DOMAIN>/api/v1` ⚠️           |

## 3. Khởi chạy backend 👤

Xem `bc15102_be/README.md`. Dev stack: `docker compose up -d` (cổng 8000). Ứng dụng cần `AI_ENABLED=true`; chế độ quan sát
lịch sử cần `DEMO_HISTORICAL_OBSERVATIONS_ENABLED=true` (BE-10A.1). Mật khẩu demo do PO cung cấp (biến `DEMO_*_PASSWORD`).

## 4. Chạy trên iOS Simulator

Đường dẫn dự án chứa ký tự tiếng Việt khiến CocoaPods lỗi encoding, nên build native qua script (đồng bộ sang thư mục ASCII):

```bash
xcrun simctl list devices available            # chọn UDID iPhone
scripts/ios-native.sh debug <UDID>              # ✅ dev client (Debug)
npx expo start --dev-client                     # ✅ Metro; mở app trên Simulator
scripts/ios-native.sh release <UDID>            # ✅ Release cho Simulator (JS nhúng, không cần Metro)
```

Nếu dự án nằm ở đường dẫn ASCII: `npx expo run:ios` / `npx expo run:ios --configuration Release` ⚠️.

## 5. Kiểm thử

```bash
npm run typecheck        # ✅ tsc strict
npm run lint             # ✅ ESLint (eslint-config-expo + prettier), 0 cảnh báo
npm run format:check     # ✅ Prettier
npm test                 # ✅ Jest: unit + component (mock mạng CHỈ trong test này)
npm run test:integration # ✅ backend THẬT (test stack :18000, YOLO thật) — từ chối chạy trên :8000
scripts/ios-uitest.sh <UDID>   # ✅ XCUITest trên iOS Simulator với backend thật, xuất ảnh chụp
npm run doctor           # ✅ expo-doctor
```

## 6. Điện thoại thật qua Expo Go (cùng Wi-Fi)

1. Backend (mỗi máy một lần): thêm vào `bc15102_be/.env` dòng
   `LAN_PUBLIC_BASE_URL=http://<tên-máy>.local:8000` (tên máy: `scutil --get LocalHostName`), rồi
   `cd bc15102_be && docker compose -f compose.yaml -f compose.lan.yaml up -d --no-deps --no-build backend`.
   Thiếu biến này thì lệnh báo lỗi ngay. Trả về chỉ localhost: `docker compose up -d --no-deps --no-build backend`.
2. App: KHÔNG cần khai báo `EXPO_PUBLIC_API_BASE_URL` — khi chạy development, app tự gọi backend ở máy đang chạy Metro,
   cổng 8000 (xem Khác → Cài đặt → "Nguồn địa chỉ").
3. `npx expo start --go --lan --clear` → quét QR bằng Camera iPhone (cài Expo Go hỗ trợ SDK 58).
4. Kiểm tra: Safari trên iPhone mở `http://<tên-máy>.local:8000/health/ready`.

Lưu ý: chỉ mở backend ra LAN trên mạng tin cậy; mọi thiết bị cùng Wi-Fi đều gọi được API.

## 7. iPhone thật — bản build Xcode ⚠️👤

1. Backend phải lắng nghe được từ LAN (compose hiện bind `127.0.0.1` — PO đổi cấu hình cổng nếu cho phép) và
   `PUBLIC_BASE_URL` của backend phải là địa chỉ điện thoại truy cập được (URL ảnh ký dùng giá trị này).
2. `EXPO_PUBLIC_API_BASE_URL=http://<HOST_LAN_IP>:8000/api/v1` trong `.env.local`.
3. Ký ứng dụng bằng Apple ID của PO trong Xcode (`ios/AgriGuardAI.xcworkspace` trong thư mục build → Signing & Capabilities),
   chọn thiết bị, Run. Không cần tài khoản trả phí cho cài đặt cá nhân 7 ngày.
4. Demo công khai: dùng HTTPS; không mở ATS toàn cục.

## 8. Android (giai đoạn sau)

Xem `docs/ANDROID_SETUP_GUIDE.md`. Cấu hình package `com.agriguardai.mobile`, adaptive icon và profile EAS đã chuẩn bị;
runtime Android `DEFERRED_BY_PROJECT_OWNER`.

## 9. Tài liệu

`AGENTS.md` · `docs/` (kiến trúc, API, điều hướng, nhận diện, kiểm thử, demo, build iOS/Android, xử lý sự cố, giới hạn) ·
`artifacts/mobile/MOBILE_FINAL_REPORT.md` (báo cáo nghiệm thu).
