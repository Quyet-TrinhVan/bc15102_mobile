/**
 * Cấu hình môi trường của Mobile App.
 *
 * EXPO_PUBLIC_* được Expo nhúng vào bundle lúc build: chỉ chứa địa chỉ backend và thời gian chờ,
 * không bao giờ chứa secret. Không có chế độ mock: ứng dụng luôn gọi backend FastAPI thật.
 *
 * Địa chỉ backend (theo thứ tự ưu tiên):
 *  1. EXPO_PUBLIC_API_BASE_URL nếu khai báo (bắt buộc cho bản phát hành / backend HTTPS).
 *  2. Chỉ khi development (Expo Go / dev client chạy qua Metro): cùng máy đang chạy Metro,
 *     cổng EXPO_PUBLIC_API_PORT (mặc định 8000) — chạy được trên máy khác mà không sửa cấu hình.
 *  3. http://localhost:8000/api/v1 (iOS Simulator cùng máy).
 */
import Constants from 'expo-constants';

const DEFAULT_API_BASE_URL = 'http://localhost:8000/api/v1';
const API_PREFIX = '/api/v1';

function readNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** Tên máy/IP từ host Metro ("10.0.0.5:8081", "[::1]:8081" hoặc "exp://10.0.0.5:8081"). */
export function hostFromMetro(hostUri: string | null | undefined): string | null {
  if (!hostUri) return null;
  const withoutScheme = hostUri.replace(/^[a-z]+:\/\//i, '').split('/')[0] ?? '';
  const ipv6 = /^\[([^\]]+)\]/.exec(withoutScheme);
  if (ipv6?.[1]) return `[${ipv6[1]}]`;
  const host = withoutScheme.split(':')[0]?.trim();
  return host ? host : null;
}

export function resolveApiBaseUrl(opts: {
  explicit?: string;
  isDev: boolean;
  metroHostUri?: string | null;
  port?: number;
}): { url: string; source: 'env' | 'metro-host' | 'default' } {
  const explicit = (opts.explicit ?? '').trim();
  if (explicit) return { url: explicit.replace(/\/+$/, ''), source: 'env' };
  const host = opts.isDev ? hostFromMetro(opts.metroHostUri) : null;
  if (host)
    return { url: `http://${host}:${opts.port ?? 8000}${API_PREFIX}`, source: 'metro-host' };
  return { url: DEFAULT_API_BASE_URL, source: 'default' };
}

const metroHostUri =
  Constants.expoConfig?.hostUri ??
  (Constants.expoGoConfig as { debuggerHost?: string } | null)?.debuggerHost ??
  null;

const resolved = resolveApiBaseUrl({
  explicit: process.env.EXPO_PUBLIC_API_BASE_URL,
  isDev: typeof __DEV__ !== 'undefined' && __DEV__,
  metroHostUri,
  port: readNumber(process.env.EXPO_PUBLIC_API_PORT, 8000),
});

export const env = {
  apiBaseUrl: resolved.url,
  /** Nguồn của địa chỉ backend: khai báo, tự suy từ máy chạy Metro, hay mặc định. */
  apiBaseUrlSource: resolved.source,
  requestTimeoutMs: readNumber(process.env.EXPO_PUBLIC_API_TIMEOUT_MS, 30_000),
  inferenceTimeoutMs: readNumber(process.env.EXPO_PUBLIC_INFERENCE_TIMEOUT_MS, 120_000),
  appName: 'AgriGuard AI',
  appVersion: '1.0.0',
} as const;

/** Gốc backend (không có /api/v1) — dùng để hiển thị cấu hình và kiểm tra kết nối. */
export function apiOrigin(baseUrl: string = env.apiBaseUrl): string {
  return baseUrl.replace(/\/api\/v\d+$/, '');
}
