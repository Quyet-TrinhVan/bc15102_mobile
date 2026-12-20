/**
 * Cấu hình môi trường của Mobile App.
 *
 * EXPO_PUBLIC_* được Expo nhúng vào bundle lúc build: chỉ chứa địa chỉ backend và thời gian chờ,
 * không bao giờ chứa secret. Không có chế độ mock: ứng dụng luôn gọi backend FastAPI thật.
 */
const DEFAULT_API_BASE_URL = 'http://localhost:8000/api/v1';

function readNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function normalizeBaseUrl(value: string | undefined): string {
  const raw = (value ?? '').trim() || DEFAULT_API_BASE_URL;
  return raw.replace(/\/+$/, '');
}

export const env = {
  apiBaseUrl: normalizeBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL),
  requestTimeoutMs: readNumber(process.env.EXPO_PUBLIC_API_TIMEOUT_MS, 30_000),
  inferenceTimeoutMs: readNumber(process.env.EXPO_PUBLIC_INFERENCE_TIMEOUT_MS, 120_000),
  appName: 'AgriGuard AI',
  appVersion: '1.0.0',
} as const;

/** Gốc backend (không có /api/v1) — dùng để hiển thị cấu hình và kiểm tra kết nối. */
export function apiOrigin(baseUrl: string = env.apiBaseUrl): string {
  return baseUrl.replace(/\/api\/v\d+$/, '');
}
