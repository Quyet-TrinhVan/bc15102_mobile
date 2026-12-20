# Hướng dẫn kiểm thử

| Tầng               | Lệnh                                    | Mạng                                  | Phạm vi                                                                                                                                                                                |
| ------------------ | --------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typecheck          | `npm run typecheck`                     | —                                     | TS strict + noUncheckedIndexedAccess                                                                                                                                                   |
| Lint/format        | `npm run lint` · `npm run format:check` | —                                     | eslint-config-expo, react-hooks (React Compiler), prettier                                                                                                                             |
| Unit               | `npx jest tests/unit`                   | không                                 | client/lỗi/multipart, giờ VN, tọa độ box + letterbox, MODEL/MANUAL, null≠0, vòng đời cảnh báo, quyền, query key, hết hạn phiên, magic bytes, nhật ký thay bẫy, link thông báo, CSV/BOM |
| Component          | `npx jest tests/component`              | fetch giả (CHỈ ở đây)                 | Login (validation/lỗi/thành công), khôi phục phiên (/auth/me, 401, hết hạn, mất mạng), PermissionGuard, cô lập cache khi đổi tài khoản, badges, trạng thái lỗi, biểu đồ null           |
| Integration (thật) | `npm run test:integration`              | backend test stack :18000 + YOLO thật | 24 kịch bản: auth, master data, ảnh ký, TEST-HIST-01..08, ADJUSTED/REJECTED/discard, cảnh báo, nhật ký, thay bẫy, bảo trì, báo cáo CSV, thông báo, lỗi                                 |
| E2E iOS (thật)     | `scripts/ios-uitest.sh <UDID>`          | Simulator + backend thật              | 11 luồng XCUITest, ảnh chụp tự động                                                                                                                                                    |
| Expo doctor        | `npm run doctor`                        | npm registry                          | 20/20 checks                                                                                                                                                                           |

## Test stack backend

`agriguard-test` (compose project, `bc15102_be/.env.test`): PostgreSQL :25432, MinIO :29000, backend :18000. Dữ liệu demo
seed bằng lệnh được backend tài liệu hóa: `uv run --env-file .env.test python -m scripts.seed_demo` (insert-only).
Để chạy YOLO + quan sát lịch sử trên test stack, container backend được tạo lại với:

```bash
cd bc15102_be
AI_ENABLED=true DEMO_HISTORICAL_OBSERVATIONS_ENABLED=true \
  docker compose -p agriguard-test --env-file .env.test up -d --no-deps --no-build backend
```

(không đổi mã nguồn, volume hay dữ liệu dev). Mật khẩu demo đọc từ `.env.test` khi chạy, không in ra.

## Nguyên tắc

- Mock mạng chỉ trong unit/component test — không dùng làm bằng chứng tích hợp.
- Integration test từ chối chạy trên :8000 (dev) trừ khi `AGRIGUARD_ALLOW_DEV=1` (cần PO cho phép).
- Không hardcode số rầy kỳ vọng: test dùng số mô hình trả về.
- Bằng chứng: `artifacts/mobile/test-results` (JUnit, log), `api-evidence` (JSON đã che token), `database-evidence`,
  `screenshots/ios`.
