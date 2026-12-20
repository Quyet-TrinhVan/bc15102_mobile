import { secureStore } from './setup-securestore';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Text } from 'react-native';

import LoginScreen from '../../app/(auth)/login';
import { PermissionGuard } from '@/components/feedback/PermissionGuard';
import { SESSION_EXPIRED_NOTICE, useAuth } from '@/features/auth/AuthProvider';
import { useAlerts } from '@/hooks/queries';

import { mockFetch, renderWithProviders, role, user } from './helpers';

const KEY = 'agriguard.session.v1';
const future = new Date(Date.now() + 3600_000).toISOString();

function Status() {
  const { status, user: u, notice } = useAuth();
  return (
    <Text testID="status">
      {status}|{u?.fullName ?? ''}|{notice ?? ''}
    </Text>
  );
}

beforeEach(() => secureStore.clear());

describe('Login', () => {
  it('kiểm tra dữ liệu bắt buộc bằng tiếng Việt', async () => {
    mockFetch([]);
    await renderWithProviders(<LoginScreen />);
    await fireEvent.press(await screen.findByTestId('login-submit'));
    expect(await screen.findByText('Vui lòng nhập email hoặc tên đăng nhập.')).toBeTruthy();
    expect(screen.getByText('Vui lòng nhập mật khẩu.')).toBeTruthy();
  });

  it('hiển thị lỗi backend khi sai mật khẩu và không lưu token', async () => {
    mockFetch([
      {
        method: 'POST',
        path: '/auth/login',
        status: 401,
        body: {
          detail: 'Email hoặc mật khẩu không đúng.',
          error: { code: 'INVALID_CREDENTIALS', request_id: 'r1' },
        },
      },
    ]);
    await renderWithProviders(<LoginScreen />);
    await fireEvent.changeText(
      await screen.findByTestId('login-identifier'),
      'farmer@agriguard.demo',
    );
    await fireEvent.changeText(screen.getByTestId('login-password'), 'wrong-password');
    await fireEvent.press(screen.getByTestId('login-submit'));
    expect(await screen.findByText('Email hoặc mật khẩu không đúng.')).toBeTruthy();
    expect(secureStore.has(KEY)).toBe(false);
  });

  it('đăng nhập thành công lưu token vào SecureStore', async () => {
    const { calls } = mockFetch([
      {
        method: 'POST',
        path: '/auth/login',
        status: 200,
        body: {
          accessToken: 'tok-1',
          expiresAt: future,
          remember: true,
          user: user('usr_farmer', 'Nông dân'),
          role: role('FARMER', ['detection:run']),
        },
      },
    ]);
    await renderWithProviders(
      <>
        <LoginScreen />
        <Status />
      </>,
    );
    await fireEvent.changeText(
      await screen.findByTestId('login-identifier'),
      'farmer@agriguard.demo',
    );
    await fireEvent.changeText(screen.getByTestId('login-password'), 'secret-pass');
    await fireEvent.press(screen.getByTestId('login-submit'));
    await waitFor(() =>
      expect(screen.getByTestId('status').props.children.join('')).toMatch(/^signedIn\|Nông dân/),
    );
    expect(JSON.parse(secureStore.get(KEY)!)).toMatchObject({
      accessToken: 'tok-1',
      remember: true,
    });
    const loginCall = calls.find((c) => c.url.endsWith('/auth/login'))!;
    expect(loginCall.headers.Authorization).toBeUndefined();
    expect(JSON.parse(loginCall.body as string)).toEqual({
      identifier: 'farmer@agriguard.demo',
      password: 'secret-pass',
      remember: true,
    });
  });
});

describe('Khôi phục phiên', () => {
  it('xác minh token đã lưu bằng /auth/me (Bearer trong header, không trong URL)', async () => {
    secureStore.set(
      KEY,
      JSON.stringify({ accessToken: 'tok-9', expiresAt: future, remember: true }),
    );
    const { calls } = mockFetch([
      {
        path: '/auth/me',
        status: 200,
        body: {
          expiresAt: future,
          remember: true,
          user: user('usr_admin', 'Quản trị'),
          role: role('ADMIN', ['farm:write']),
        },
      },
    ]);
    await renderWithProviders(<Status />);
    await waitFor(() =>
      expect(screen.getByTestId('status').props.children.join('')).toMatch(/^signedIn\|Quản trị/),
    );
    const me = calls.find((c) => c.url.includes('/auth/me'))!;
    expect(me.headers.Authorization).toBe('Bearer tok-9');
    expect(me.url).not.toMatch(/tok-9/);
  });

  it('401 từ /auth/me (backend khởi động lại) → xóa phiên, báo hết hạn', async () => {
    secureStore.set(
      KEY,
      JSON.stringify({ accessToken: 'stale', expiresAt: future, remember: false }),
    );
    mockFetch([{ path: '/auth/me', status: 401, body: { detail: 'unauthorized' } }]);
    await renderWithProviders(<Status />);
    await waitFor(() =>
      expect(screen.getByTestId('status').props.children.join('')).toBe(
        `signedOut||${SESSION_EXPIRED_NOTICE}`,
      ),
    );
    expect(secureStore.has(KEY)).toBe(false);
  });

  it('token quá hạn cục bộ → không gọi mạng, đăng xuất', async () => {
    secureStore.set(
      KEY,
      JSON.stringify({ accessToken: 'old', expiresAt: '2020-01-01T00:00:00Z', remember: false }),
    );
    const { fn } = mockFetch([]);
    await renderWithProviders(<Status />);
    await waitFor(() => expect(screen.getByTestId('status').props.children[0]).toBe('signedOut'));
    expect(fn).not.toHaveBeenCalled();
  });

  it('mất mạng khi khởi động → trạng thái unreachable (không coi là đã đăng nhập)', async () => {
    secureStore.set(KEY, JSON.stringify({ accessToken: 't', expiresAt: future, remember: false }));
    global.fetch = jest.fn(async () => {
      throw new TypeError('Network request failed');
    }) as unknown as typeof fetch;
    await renderWithProviders(<Status />);
    await waitFor(() => expect(screen.getByTestId('status').props.children[0]).toBe('unreachable'));
  });
});

describe('PermissionGuard theo quyền backend', () => {
  it('FARMER không thấy thao tác bảo trì; thấy nhận diện', async () => {
    secureStore.set(KEY, JSON.stringify({ accessToken: 't', expiresAt: future, remember: false }));
    mockFetch([
      {
        path: '/auth/me',
        status: 200,
        body: {
          expiresAt: future,
          remember: false,
          user: user('usr_farmer', 'F'),
          role: role('FARMER', ['detection:run']),
        },
      },
    ]);
    await renderWithProviders(
      <>
        <PermissionGuard permission="maintenance:write" fallback={<Text>khóa</Text>}>
          <Text>bảo trì</Text>
        </PermissionGuard>
        <PermissionGuard permission="detection:run">
          <Text>nhận diện</Text>
        </PermissionGuard>
      </>,
    );
    expect(await screen.findByText('nhận diện')).toBeTruthy();
    expect(screen.getByText('khóa')).toBeTruthy();
    expect(screen.queryByText('bảo trì')).toBeNull();
  });
});

describe('Cô lập cache giữa các tài khoản', () => {
  function AlertsProbe() {
    const q = useAlerts({});
    return <Text testID="alerts">{q.data ? q.data.map((a) => a.code).join(',') : 'none'}</Text>;
  }
  it('đăng xuất xóa cache; tài khoản sau không thấy dữ liệu tài khoản trước', async () => {
    secureStore.set(KEY, JSON.stringify({ accessToken: 'a', expiresAt: future, remember: false }));
    mockFetch([
      {
        path: '/auth/me',
        status: 200,
        body: {
          expiresAt: future,
          remember: false,
          user: user('usr_admin', 'A'),
          role: role('ADMIN', []),
        },
      },
      { path: '/alerts', status: 200, body: [{ code: 'CB-ADMIN' }] },
      { method: 'POST', path: '/auth/logout', status: 204 },
    ]);
    const holder: { auth: ReturnType<typeof useAuth> | null } = { auth: null };
    function Grab({ onAuth }: { onAuth: (a: ReturnType<typeof useAuth>) => void }) {
      const a = useAuth();
      useEffect(() => {
        onAuth(a);
      });
      return null;
    }
    const { client } = await renderWithProviders(
      <>
        <Grab onAuth={(a) => (holder.auth = a)} />
        <AlertsProbe />
      </>,
    );
    await waitFor(() => expect(screen.getByTestId('alerts').props.children).toBe('CB-ADMIN'));
    await act(async () => {
      await holder.auth!.logout();
    });
    const remaining = client.getQueryCache().getAll();
    expect(remaining.some((q) => q.queryKey[0] === 'usr_admin')).toBe(false);
    expect(remaining.every((q) => q.state.data === undefined)).toBe(true);
    expect(screen.getByTestId('alerts').props.children).toBe('none');
    expect(secureStore.has(KEY)).toBe(false);
    mockFetch([
      {
        method: 'POST',
        path: '/auth/login',
        status: 200,
        body: {
          accessToken: 'b',
          expiresAt: future,
          remember: false,
          user: user('usr_farmer', 'B'),
          role: role('FARMER', []),
        },
      },
      { path: '/alerts', status: 200, body: [{ code: 'CB-FARMER' }] },
    ]);
    await act(async () => {
      await holder.auth!.login({ identifier: 'farmer', password: 'p', remember: false });
    });
    await waitFor(() => expect(screen.getByTestId('alerts').props.children).toBe('CB-FARMER'));
    expect(
      client
        .getQueryCache()
        .getAll()
        .every((q) => q.queryKey[0] === 'usr_farmer'),
    ).toBe(true);
  });
});
