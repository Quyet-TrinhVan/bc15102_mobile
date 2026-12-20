# Hướng dẫn Android (giai đoạn sau) — DEFERRED_BY_PROJECT_OWNER

Mã nguồn hiện tại là một codebase dùng chung; **không** cần viết lại hay tách mã cho Android. Mọi bước dưới đây
**chưa được chạy** trong đợt này (Android Studio chưa cài theo quyết định D02).

## 1. Cài đặt trên macOS Apple Silicon 👤

1. Android Studio (bản ổn định mới nhất cho Apple Silicon) → SDK Manager:
   - Android SDK Platform theo `compileSdkVersion` của Expo SDK 58 (xem `node_modules/expo-modules-autolinking` /
     `android/build.gradle` sau `npx expo prebuild --platform android`; Expo SDK 58 yêu cầu API level mới nhất mà RN 0.88 hỗ trợ).
   - Android SDK Build-Tools, Platform-Tools, Emulator, Command-line Tools.
   - System image **ARM64-v8a** (Google APIs/Play) cho emulator.
2. JDK 17 (Zulu hoặc JBR đi kèm Android Studio). Không thay Java 8 hệ thống — chỉ đặt `JAVA_HOME` cho shell build.
3. Biến môi trường (`~/.zshrc`):
   ```bash
   export ANDROID_HOME=$HOME/Library/Android/sdk
   export PATH=$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools
   export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
   ```
4. Tạo AVD (Device Manager) → khởi động → `adb devices` phải liệt kê emulator.

## 2. Mạng backend

Emulator truy cập máy Mac qua `10.0.2.2`: `.env.local` → `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000/api/v1`.
URL ảnh ký dùng `PUBLIC_BASE_URL` của backend (hiện `http://127.0.0.1:8000`) — trên emulator 127.0.0.1 là chính emulator,
nên PO cần đặt `PUBLIC_BASE_URL=http://10.0.2.2:8000` (môi trường dev) hoặc dùng `adb reverse tcp:8000 tcp:8000`
và giữ `127.0.0.1`. HTTP cleartext chỉ được phép trong bản debug (manifest debug của template Expo).

## 3. Chạy

```bash
npx expo run:android            # debug, cần đường dẫn ASCII hoặc tương tự scripts/ios-native.sh
eas build -p android --profile preview --local   # APK cục bộ (profile đã có trong eas.json)
```

Lưu ý đường dẫn Unicode: Gradle thường xử lý được, nếu lỗi hãy đồng bộ sang thư mục ASCII như `scripts/ios-native.sh sync`.

## 4. Đã chuẩn bị

`android.package = com.agriguardai.mobile`, `versionCode 1`, adaptive icon (foreground/monochrome từ logo, nền #1D633D),
chặn quyền không dùng (RECORD_AUDIO, vị trí, SYSTEM_ALERT_WINDOW), quyền camera/ảnh qua plugin `expo-image-picker`,
`DateTimePickerAndroid` (dialog native), `shareFile` dùng `mimeType: text/csv`, FlatList/safe-area/back hardware qua native-stack.

## 5. Checklist hồi quy Android

Đăng nhập/khôi phục phiên · 5 tab + nút Back phần cứng · chọn ảnh thư viện (Photo Picker Android 13+) · camera thật ·
multipart analyze (Content-Length) · chọn ngày/giờ (dialog) giờ VN · vẽ khung thủ công · biểu đồ SVG · tải CSV + share
intent · bàn phím che form · thông báo/badge · đổi tài khoản không lộ cache · `npm run test:integration` không đổi.
Không tuyên bố Android PASS khi chưa chạy checklist trên emulator/thiết bị.
