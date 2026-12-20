# Tích hợp API

- Base URL: `EXPO_PUBLIC_API_BASE_URL` (mặc định `http://localhost:8000/api/v1`). Timeout thường 30 s, inference 120 s.
- `src/services/api/client.ts`: `http()` (JSON/204/raw array), `httpBinary()` (CSV), `buildUrl()` (bỏ rỗng/ALL, mảng → khóa lặp),
  `parseContentDisposition()` (ưu tiên `filename*`). Lỗi → `toApiError()` đọc `detail`, `error.code`, `error.details`, `request_id`/`X-Request-ID`.
- Lỗi mạng/timeout/hủy → `NETWORK`/`TIMEOUT`/`ABORTED` tiếng Việt. 401 có token → `onUnauthorized` (đăng xuất cục bộ).
- `endpoints.ts`: 56 thao tác SUPPORTED (xem API_INVENTORY). Multipart: `buildAnalyzeForm`, `appendFile`.

## Bằng chứng tích hợp thật

`npm run test:integration` → `artifacts/mobile/api-evidence/integration-*.json` (đã che token) và JUnit trong
`artifacts/mobile/test-results/`. Lần chạy cuối: 24/24 PASS trên test stack (YOLO26n v3, CPU).

## Ghi chú hợp đồng quan trọng

- Analyze bắt buộc `Content-Length` (411); fetch native của iOS (RN networking) tạo body multipart đầy đủ → có Content-Length
  (đã kiểm chứng qua XCUITest gallery upload).
- Ảnh trả về là URL ký có host = `PUBLIC_BASE_URL` của backend → điện thoại thật cần backend cấu hình URL truy cập được.
