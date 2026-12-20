# Hướng dẫn build iOS

Môi trường đã kiểm chứng: macOS (Apple Silicon M1 Pro), Xcode 27.3 (27C47), CocoaPods 1.17, Node 24.15,
Simulator iPhone 17 Pro — iOS 26.5 (UDID ví dụ `9D0933D8-9BC1-44F5-A7F9-FFD179DF85EF`).

## Simulator — Debug (dev client) ✅

```bash
scripts/ios-native.sh debug <UDID>      # prebuild + pod install + xcodebuild Debug + cài + mở
npx expo start --dev-client             # Metro (từ thư mục dự án gốc)
```

## Simulator — Release (JS nhúng) ✅

```bash
echo 'EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api/v1' > .env.local
scripts/ios-native.sh release <UDID>
```

Artifact: `$TMPDIR/agriguard-mobile-ios/ios/build/Build/Products/Release-iphonesimulator/AgriGuardAI.app`
(**chỉ** là `.app` cho Simulator — không phải `.ipa`, không chạy trên thiết bị thật).

## UI test (XCUITest) ✅

```bash
scripts/ios-uitest.sh <UDID>
```

Build Release + test target `AgriGuardAIUITests` (thêm bằng `e2e/ios/add_uitest_target.rb`), chạy với backend thật,
xuất ảnh chụp vào `artifacts/mobile/screenshots/ios/uitest-*`.

## Cấu hình ứng dụng

Tên "AgriGuard AI", bundle id `com.agriguardai.mobile` (tạm, chưa đăng ký), version 1.0.0 (build 1), portrait,
icon/splash từ logo hiện có, Info.plist: `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription` (tiếng Việt),
không có quyền micro/vị trí. Không tắt ATS toàn cục (Expo chỉ bật `NSAllowsLocalNetworking`).

## EAS (không chạy từ xa)

`eas.json`: `development`, `ios-simulator`, `preview`, `production`. Không chạy `eas build` cloud (phát sinh upload/chi phí)
khi chưa có phê duyệt. Signing credentials không nằm trong repository.

## iPhone thật 👤 (NOT_VERIFIED)

Mở `$TMPDIR/agriguard-mobile-ios/ios/AgriGuardAI.xcworkspace` → target AgriGuardAI → Signing: chọn Team (Apple ID của PO)
→ đổi bundle id nếu bị trùng → chọn iPhone → Run. Backend phải truy cập được qua LAN/HTTPS (xem README §6).
