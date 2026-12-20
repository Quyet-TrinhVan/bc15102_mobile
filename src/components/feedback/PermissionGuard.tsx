import { Lock } from 'lucide-react-native';
import type { ReactNode } from 'react';

import { useAuth } from '@/features/auth/AuthProvider';
import type { Permission } from '@/types/api';

import { EmptyState } from './states';

/**
 * Ẩn/khóa chức năng theo quyền backend (role.permissions). Chỉ là trải nghiệm người dùng:
 * backend vẫn kiểm tra quyền cho mọi thao tác.
 */
export function PermissionGuard({
  permission,
  anyOf,
  children,
  fallback = null,
}: {
  permission?: Permission;
  anyOf?: Permission[];
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { can, canAny } = useAuth();
  const allowed = permission ? can(permission) : anyOf ? canAny(anyOf) : true;
  return <>{allowed ? children : fallback}</>;
}

export function NoPermission({ action }: { action: string }) {
  return (
    <EmptyState
      icon={Lock}
      title="Không có quyền"
      description={`Tài khoản của bạn không có quyền ${action}. Liên hệ quản trị viên nếu cần.`}
    />
  );
}
