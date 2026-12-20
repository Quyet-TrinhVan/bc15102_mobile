/**
 * Tệp tạm của ứng dụng trong thư mục cache: ảnh chuyển đổi (HEIC → JPEG) và CSV đã tải.
 * Xóa khi đăng xuất/đổi tài khoản để không để lại dữ liệu nhạy cảm của tài khoản trước.
 */
import { Directory, Paths } from 'expo-file-system';

export const TEMP_DIRS = ['agriguard-images', 'agriguard-reports'] as const;
export type TempDirName = (typeof TEMP_DIRS)[number];

export function tempDir(name: TempDirName): Directory {
  const dir = new Directory(Paths.cache, name);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

export function cleanupTemporaryFiles(): void {
  for (const name of TEMP_DIRS) {
    try {
      const dir = new Directory(Paths.cache, name);
      if (dir.exists) dir.delete();
    } catch {
      // Dọn dẹp best-effort.
    }
  }
}
