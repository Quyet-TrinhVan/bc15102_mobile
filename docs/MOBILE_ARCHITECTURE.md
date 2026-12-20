# Kiến trúc Mobile App

```
┌────────────── app/ (Expo Router, file route mỏng) ──────────────┐
│ _layout: SafeArea → QueryClientProvider → AuthProvider → Stack   │
│   Stack.Protected(signedIn): (tabs), detections/*, stations/*…   │
│   Stack.Protected(!signedIn): (auth)/login                       │
└───────────────┬──────────────────────────────────────────────────┘
                │ màn hình
┌───────────────▼────────── src/features/<module> ─────────────────┐
│ DashboardScreen, DetectScreen, DetectionResultScreen, BoxCanvas… │
└───────┬───────────────────────────┬──────────────────────────────┘
        │ hooks/queries.ts (TanStack) │ components/ (ui, forms, charts, feedback)
┌───────▼──────────── src/services ───────────────────────────────┐
│ api/client.ts  fetch + timeout + AbortSignal + ApiError + binary │
│ api/endpoints.ts  endpoint thật, multipart builder              │
│ session/tokenStorage (SecureStore) · queryKeys (accountId)      │
│ files/tempFiles, reportFiles (expo-file-system, expo-sharing)   │
└───────┬─────────────────────────────────────────────────────────┘
        │ HTTPS/HTTP (dev) — Bearer token
   FastAPI backend (dùng chung Web) → PostgreSQL · MinIO · YOLO26n
```

- **Server state**: TanStack Query. Key = `[accountId, module, ...filters]`. Mutation → `useInvalidate(modules…)`.
  Foreground (AppState) và reconnect (NetInfo) làm mới. Không offline mutation queue; dữ liệu cũ hiển thị kèm cảnh báo.
- **Client state**: React state cục bộ; không Redux/Zustand (không cần global client state ngoài phiên).
- **Phiên**: `AuthProvider` giữ token trong bộ nhớ + SecureStore; `setTokenProvider` cho client; 401 → reset.
- **Platform adapters**: `AppDateTimeField` (iOS bottom sheet / Android dialog), `shareFile` (UTI vs mimeType),
  `imageInput.ts` (picker/camera, HEIC). Không có file `.ios.ts/.android.ts` riêng vì khác biệt nhỏ.
- **Hàm thuần** (`src/utils`) chứa toàn bộ quy tắc dễ sai (giờ VN, tọa độ, null-vs-0, vòng đời cảnh báo) và có unit test.
