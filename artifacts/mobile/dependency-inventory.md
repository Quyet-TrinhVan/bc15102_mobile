# Dependency inventory

Cài bằng `npx expo install` (phiên bản tương thích Expo SDK 58), ghim bằng `package-lock.json`.

| Package | Khai báo | Đã cài | Loại |
|---|---|---|---|
| @hookform/resolvers | ^7.0.24 | 7.0.24 | runtime |
| @react-native-community/datetimepicker | 9.2.1 | 9.2.1 | runtime |
| @react-native-community/netinfo | 12.0.1 | 12.0.1 | runtime |
| @tanstack/react-query | ^5.108.9 | 5.108.9 | runtime |
| expo | ~58.1.4 | 58.1.4 | runtime |
| expo-constants | ~58.0.16 | 58.0.16 | runtime |
| expo-dev-client | ~58.0.23 | 58.0.23 | runtime |
| expo-file-system | ~58.0.18 | 58.0.18 | runtime |
| expo-font | ~58.0.12 | 58.0.12 | runtime |
| expo-haptics | ~58.0.8 | 58.0.8 | runtime |
| expo-image | ~58.0.19 | 58.0.19 | runtime |
| expo-image-manipulator | ~58.0.16 | 58.0.16 | runtime |
| expo-image-picker | ~58.0.10 | 58.0.10 | runtime |
| expo-linking | ~58.0.17 | 58.0.17 | runtime |
| expo-router | ~58.1.1 | 58.1.1 | runtime |
| expo-secure-store | ~58.0.4 | 58.0.4 | runtime |
| expo-sharing | ~58.0.24 | 58.0.24 | runtime |
| expo-splash-screen | ~58.0.15 | 58.0.15 | runtime |
| expo-status-bar | ~58.0.6 | 58.0.6 | runtime |
| expo-system-ui | ~58.0.7 | 58.0.7 | runtime |
| lucide-react-native | ^1.94.0 | 1.94.0 | runtime |
| react | 19.3.0 | 19.3.0 | runtime |
| react-dom | 19.3.0 | 19.3.0 | runtime |
| react-hook-form | ^7.94.0 | 7.94.0 | runtime |
| react-native | 0.88.2 | 0.88.2 | runtime |
| react-native-safe-area-context | ~5.11.1 | 5.11.1 | runtime |
| react-native-screens | ~4.31.0 | 4.31.0 | runtime |
| react-native-svg | 15.16.0 | 15.16.0 | runtime |
| zod | ^4.6.7 | 4.6.7 | runtime |
| @testing-library/react-native | ^14.1.1 | 14.1.1 | dev |
| @types/jest | ^30.0.0 | 30.0.0 | dev |
| @types/react | ~19.3.0 | 19.3.4 | dev |
| eslint | ^9.39.5 | 9.39.5 | dev |
| eslint-config-expo | ^58.0.4 | 58.0.4 | dev |
| eslint-config-prettier | ^10.2.0 | 10.2.0 | dev |
| eslint-plugin-prettier | ^5.5.7 | 5.5.7 | dev |
| jest | ^30.5.2 | 30.5.2 | dev |
| jest-expo | ^58.0.17 | 58.0.17 | dev |
| prettier | ^3.10.3 | 3.10.3 | dev |
| typescript | ~6.0.3 | 6.0.3 | dev |

## Native dependency gián tiếp

| Package | Khai báo | Đã cài | Ghi chú |
|---|---|---|---|
| react-native-reanimated | (transitive của expo-router 58) | 4.7.1 | runtime (tự động link) |
| react-native-worklets | (transitive của expo-router 58) | 0.13.3 | runtime (tự động link) |
| react-native-gesture-handler | (transitive của expo-router 58) | 3.3.0 | runtime (tự động link) |

Không dùng: Redux, Zustand (không cần global client state), WebView, NativeWind, expo-camera (camera qua image picker), Victory (biểu đồ SVG tự viết).
Tooling ngoài npm đã dùng: Xcode 27.3, CocoaPods 1.17 (sẵn có), gem `xcodeproj` đi kèm CocoaPods (thêm UI test target).
