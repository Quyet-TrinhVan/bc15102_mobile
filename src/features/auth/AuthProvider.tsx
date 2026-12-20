/**
 * Phiên đăng nhập demo (backend: token opaque, session trong bộ nhớ backend).
 *
 * - Khôi phục: đọc SecureStore → kiểm tra hạn → xác minh bằng GET /auth/me (token tồn tại KHÔNG
 *   chứng minh đã đăng nhập; backend khởi động lại làm mất mọi phiên).
 * - 401 trên request có token: xóa phiên + cache của tài khoản, quay về Đăng nhập kèm thông báo.
 * - 403: KHÔNG đăng xuất (màn hình hiển thị "không có quyền").
 * - Đăng xuất / đổi tài khoản: gọi /auth/logout (nếu được), xóa token, xóa TOÀN BỘ query cache,
 *   xóa tệp tạm (ảnh đã chọn, CSV đã tải).
 */
import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { setTokenProvider } from '@/services/api/client';
import { authApi } from '@/services/api/endpoints';
import { ApiError } from '@/services/api/errors';
import { hasAnyPermission, hasPermission } from '@/services/permissions';
import { isExpired, tokenStorage, type StoredSession } from '@/services/session/tokenStorage';
import { cleanupTemporaryFiles } from '@/services/files/tempFiles';
import type { LoginRequest, Permission, Role, User } from '@/types/api';

export type AuthStatus = 'restoring' | 'signedOut' | 'signedIn' | 'unreachable';

export interface AuthState {
  status: AuthStatus;
  user: User | null;
  role: Role | null;
  expiresAt: string | null;
  /** Thông báo hiển thị ở màn hình đăng nhập (ví dụ phiên hết hạn). */
  notice: string | null;
  login(payload: LoginRequest): Promise<void>;
  logout(): Promise<void>;
  retryRestore(): Promise<void>;
  clearNotice(): void;
  can(p: Permission): boolean;
  canAny(ps: readonly Permission[]): boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export const SESSION_EXPIRED_NOTICE =
  'Phiên đăng nhập đã hết hạn hoặc máy chủ đã khởi động lại. Vui lòng đăng nhập lại.';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const tokenRef = useRef<string | null>(null);
  const [status, setStatus] = useState<AuthStatus>('restoring');
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const resetLocal = useCallback(async () => {
    tokenRef.current = null;
    setUser(null);
    setRole(null);
    setExpiresAt(null);
    await queryClient.cancelQueries();
    queryClient.clear();
    await tokenStorage.clear();
    cleanupTemporaryFiles();
  }, [queryClient]);

  const handleUnauthorized = useCallback(() => {
    if (!tokenRef.current) return;
    void resetLocal().then(() => {
      setNotice(SESSION_EXPIRED_NOTICE);
      setStatus('signedOut');
    });
  }, [resetLocal]);

  useEffect(() => {
    setTokenProvider({ getToken: () => tokenRef.current, onUnauthorized: handleUnauthorized });
  }, [handleUnauthorized]);

  const validate = useCallback(
    async (stored: StoredSession) => {
      tokenRef.current = stored.accessToken;
      try {
        const me = await authApi.me();
        setUser(me.user);
        setRole(me.role);
        setExpiresAt(me.expiresAt);
        setStatus('signedIn');
      } catch (e) {
        if (e instanceof ApiError && e.kind === 'UNAUTHORIZED') {
          await resetLocal();
          setNotice(SESSION_EXPIRED_NOTICE);
          setStatus('signedOut');
          return;
        }
        // Mạng/máy chủ lỗi: không thể xác minh phiên — không coi là đã đăng nhập.
        setStatus('unreachable');
      }
    },
    [resetLocal],
  );

  const handleStored = useCallback(
    async (stored: StoredSession | null) => {
      if (!stored) {
        setStatus('signedOut');
        return;
      }
      if (isExpired(stored)) {
        await resetLocal();
        setNotice(SESSION_EXPIRED_NOTICE);
        setStatus('signedOut');
        return;
      }
      await validate(stored);
    },
    [resetLocal, validate],
  );

  const restore = useCallback(async () => handleStored(await tokenStorage.load()), [handleStored]);

  // Khôi phục phiên khi khởi động: đọc SecureStore (hệ thống ngoài) rồi cập nhật state trong callback.
  useEffect(() => {
    let cancelled = false;
    void tokenStorage.load().then((stored) => {
      if (!cancelled) void handleStored(stored);
    });
    return () => {
      cancelled = true;
    };
  }, [handleStored]);

  const login = useCallback(
    async (payload: LoginRequest) => {
      // Đổi tài khoản: không để lại bất kỳ dữ liệu nào của tài khoản trước.
      await resetLocal();
      const session = await authApi.login(payload);
      tokenRef.current = session.accessToken;
      await tokenStorage.save({
        accessToken: session.accessToken,
        expiresAt: session.expiresAt,
        remember: session.remember,
      });
      setUser(session.user);
      setRole(session.role);
      setExpiresAt(session.expiresAt);
      setNotice(null);
      setStatus('signedIn');
    },
    [resetLocal],
  );

  const logout = useCallback(async () => {
    if (tokenRef.current) {
      try {
        await authApi.logout();
      } catch {
        // Luôn xóa phiên cục bộ kể cả khi máy chủ không phản hồi.
      }
    }
    await resetLocal();
    setNotice(null);
    setStatus('signedOut');
  }, [resetLocal]);

  const value = useMemo<AuthState>(
    () => ({
      status,
      user,
      role,
      expiresAt,
      notice,
      login,
      logout,
      retryRestore: async () => {
        setStatus('restoring');
        await restore();
      },
      clearNotice: () => setNotice(null),
      can: (p) => hasPermission(role?.permissions, p),
      canAny: (ps) => hasAnyPermission(role?.permissions, ps),
    }),
    [status, user, role, expiresAt, notice, login, logout, restore],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** Id tài khoản hiện tại cho query key (cache isolation). */
export function useAccountId(): string {
  return useAuth().user?.id ?? 'anonymous';
}

export function usePermissions() {
  const { role, can, canAny } = useAuth();
  return { permissions: role?.permissions ?? [], can, canAny };
}
