/**
 * Query keys theo module, TÀI KHOẢN và bộ lọc. Tiền tố accountId bảo đảm dữ liệu của tài khoản
 * trước không bao giờ được dùng lại cho tài khoản sau (cache isolation), kể cả trước khi cache
 * được xóa khi đăng xuất.
 */
export type Filters = Record<string, unknown> | undefined;

export const MODULES = [
  'dashboard',
  'farms',
  'plots',
  'stations',
  'station-config',
  'trap-sessions',
  'station-images',
  'detections',
  'samples',
  'monitoring',
  'alerts',
  'journals',
  'maintenance',
  'reports',
  'settings',
  'notifications',
  'users',
  'activities',
] as const;
export type Module = (typeof MODULES)[number];

/** Bỏ khóa undefined/rỗng để hai bộ lọc tương đương có cùng key. */
export function normalizeFilters(filters: Filters): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!filters) return out;
  for (const key of Object.keys(filters).sort()) {
    const value = filters[key];
    if (value === undefined || value === null || value === '') continue;
    out[key] = value;
  }
  return out;
}

export function qk(accountId: string, module: Module, ...rest: unknown[]): readonly unknown[] {
  return [
    accountId,
    module,
    ...rest.map((r) =>
      r && typeof r === 'object' && !Array.isArray(r) ? normalizeFilters(r as Filters) : r,
    ),
  ];
}

/** Predicate làm mới mọi query của một module (mọi bộ lọc) cho tài khoản hiện tại. */
export function moduleKey(accountId: string, module: Module): readonly unknown[] {
  return [accountId, module];
}
