import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { AuthProvider } from '@/features/auth/AuthProvider';
import { createQueryClient } from '@/services/queryClient';

export async function renderWithProviders(ui: ReactElement) {
  const client = createQueryClient();
  const utils = await render(
    <QueryClientProvider client={client}>
      <AuthProvider>{ui}</AuthProvider>
    </QueryClientProvider>,
  );
  return { ...utils, client };
}

type Route = { method?: string; path: string; status?: number; body?: unknown };

/** fetch giả CHỈ cho unit/component test — không bao giờ dùng làm bằng chứng tích hợp. */
export function mockFetch(routes: Route[]) {
  const calls: { method: string; url: string; headers: Record<string, string>; body: unknown }[] =
    [];
  const fn = jest.fn(async (url: string, init: RequestInit = {}) => {
    const method = (init.method ?? 'GET').toUpperCase();
    calls.push({
      method,
      url,
      headers: (init.headers ?? {}) as Record<string, string>,
      body: init.body,
    });
    const r = routes.find((x) => (x.method ?? 'GET') === method && url.includes(x.path));
    const status = r?.status ?? 404;
    const text = r?.body === undefined ? '' : JSON.stringify(r.body);
    return {
      ok: status >= 200 && status < 300,
      status,
      headers: { get: (h: string) => (h.toLowerCase() === 'x-request-id' ? 'req-test' : null) },
      json: async () => (text ? JSON.parse(text) : null),
      text: async () => text,
    } as unknown as Response;
  });
  global.fetch = fn as unknown as typeof fetch;
  return { fn, calls };
}

export const role = (code: 'ADMIN' | 'FARMER' | 'TECHNICIAN', permissions: string[]) => ({
  id: `role_${code.toLowerCase()}`,
  code,
  name: code,
  description: '',
  permissions,
});

export const user = (id: string, fullName: string) => ({
  id,
  email: `${id}@agriguard.demo`,
  username: id,
  fullName,
  phone: '',
  roleCode: 'FARMER',
  organization: '',
  title: '',
  status: 'ACTIVE',
  avatarColor: '#1D633D',
  farmIds: [],
  createdAt: '2026-12-19T00:00:00Z',
  lastLoginAt: null,
});
