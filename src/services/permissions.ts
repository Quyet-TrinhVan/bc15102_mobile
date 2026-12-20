import type { Permission } from '@/types/api';

/** Quyền lấy từ backend (/auth/me → role.permissions) — nguồn sự thật duy nhất; không suy từ tên vai trò. */
export function hasPermission(granted: readonly Permission[] | undefined, p: Permission): boolean {
  return !!granted?.includes(p);
}

export function hasAnyPermission(
  granted: readonly Permission[] | undefined,
  required: readonly Permission[],
): boolean {
  return required.some((p) => hasPermission(granted, p));
}
