import type { ExpoConfig } from 'expo/config';

/**
 * AgriGuard AI — cấu hình Expo (một codebase cho iOS và Android).
 *
 * - Không có secret nào ở đây. EXPO_PUBLIC_API_BASE_URL được đọc trong mã ứng dụng
 *   (src/config/env.ts) và được Expo nhúng vào bundle — chỉ chứa địa chỉ backend.
 * - Không tắt App Transport Security toàn cục. HTTP chỉ dùng cho backend cục bộ
 *   (localhost / IP LAN) trong development; bản phân phối phải dùng HTTPS.
 */
const IS_DEV_VARIANT = process.env.APP_VARIANT !== 'production';

const config: ExpoConfig = {
  name: 'AgriGuard AI',
  slug: 'agriguard-ai-mobile',
  scheme: 'agriguard',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  backgroundColor: '#F5F7F4',
  ios: {
    bundleIdentifier: 'com.agriguardai.mobile',
    buildNumber: '1',
    supportsTablet: false,
    infoPlist: {
      CFBundleDevelopmentRegion: 'vi',
      CFBundleLocalizations: ['vi'],
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'com.agriguardai.mobile',
    versionCode: 1,
    adaptiveIcon: {
      backgroundColor: '#1D633D',
      foregroundImage: './assets/android-icon-foreground.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    // Không yêu cầu quyền không dùng tới (micro, vị trí, đọc bộ nhớ ngoài).
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.SYSTEM_ALERT_WINDOW',
    ],
    // HTTP (cleartext) chỉ có trong bản debug: template Expo đặt usesCleartextTraffic trong
    // android/app/src/debug/AndroidManifest.xml; bản release dùng HTTPS.
    predictiveBackGestureEnabled: false,
  },
  web: { favicon: './assets/favicon.png' },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 140,
        resizeMode: 'contain',
        backgroundColor: '#F5F7F4',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'AgriGuard AI cần truy cập thư viện ảnh để bạn chọn ảnh tấm bẫy dính gửi nhận diện rầy chổng cánh.',
        cameraPermission:
          'AgriGuard AI cần dùng camera để chụp ảnh tấm bẫy dính gửi nhận diện rầy chổng cánh.',
        microphonePermission: false,
      },
    ],
    ['expo-secure-store', { faceIDPermission: false }],
    'expo-status-bar',
    'expo-sharing',
    'expo-font',
    'expo-image',
    '@react-native-community/datetimepicker',
  ],
  experiments: { typedRoutes: false },
  extra: { appVariant: IS_DEV_VARIANT ? 'development' : 'production' },
};

export default config;
