/**
 * Lưu phiên đăng nhập demo trong Expo SecureStore (Keychain iOS / Keystore Android).
 * Chỉ lưu access token + hạn dùng + cờ "ghi nhớ"; hồ sơ người dùng luôn lấy lại từ /auth/me.
 * Không dùng AsyncStorage/localStorage cho dữ liệu nhạy cảm.
 */
import * as SecureStore from 'expo-secure-store';

const KEY = 'agriguard.session.v1';

export interface StoredSession {
  accessToken: string;
  expiresAt: string;
  remember: boolean;
}

function isStoredSession(value: unknown): value is StoredSession {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.accessToken === 'string' &&
    v.accessToken.length > 0 &&
    typeof v.expiresAt === 'string' &&
    typeof v.remember === 'boolean'
  );
}

/** Phiên đã hết hạn theo expiresAt của backend (cho phép lệch đồng hồ nhỏ). */
export function isExpired(
  session: Pick<StoredSession, 'expiresAt'>,
  now: Date = new Date(),
): boolean {
  const at = Date.parse(session.expiresAt);
  return !Number.isFinite(at) || at <= now.getTime();
}

export const tokenStorage = {
  async load(): Promise<StoredSession | null> {
    try {
      const raw = await SecureStore.getItemAsync(KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      return isStoredSession(parsed) ? parsed : null;
    } catch {
      return null;
    }
  },
  async save(session: StoredSession): Promise<void> {
    await SecureStore.setItemAsync(KEY, JSON.stringify(session), {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  },
  async clear(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(KEY);
    } catch {
      // Không có gì để xóa.
    }
  },
};
