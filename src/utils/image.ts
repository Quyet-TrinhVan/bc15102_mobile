/**
 * Kiểm tra ảnh trước khi gửi (backend vẫn kiểm tra lại theo NỘI DUNG và là nơi quyết định).
 * Giới hạn phản chiếu cấu hình mặc định của backend: MAX_UPLOAD_SIZE_MB=10, MAX_IMAGE_WIDTH/HEIGHT=8000.
 */
export type SniffedFormat = 'jpeg' | 'png' | 'heic' | 'webp' | 'gif' | 'unknown';

export const UPLOAD_LIMITS = {
  maxBytes: 10 * 1024 * 1024,
  maxDimension: 8000,
} as const;

/** Nhận dạng định dạng theo magic bytes (không dựa vào phần mở rộng tệp). */
export function sniffFormat(bytes: Uint8Array): SniffedFormat {
  const b = (i: number) => bytes[i] ?? -1;
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return 'jpeg';
  if (
    b(0) === 0x89 &&
    b(1) === 0x50 &&
    b(2) === 0x4e &&
    b(3) === 0x47 &&
    b(4) === 0x0d &&
    b(5) === 0x0a &&
    b(6) === 0x1a &&
    b(7) === 0x0a
  ) {
    return 'png';
  }
  if (b(0) === 0x47 && b(1) === 0x49 && b(2) === 0x46) return 'gif';
  if (
    b(0) === 0x52 &&
    b(1) === 0x49 &&
    b(2) === 0x46 &&
    b(3) === 0x46 &&
    b(8) === 0x57 &&
    b(9) === 0x45
  ) {
    return 'webp';
  }
  // ISO BMFF: "....ftyp<brand>" — heic, heix, hevc, mif1, msf1, heim, heis, avif…
  if (b(4) === 0x66 && b(5) === 0x74 && b(6) === 0x79 && b(7) === 0x70) {
    const brand = String.fromCharCode(b(8), b(9), b(10), b(11));
    if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'heim', 'heis'].includes(brand))
      return 'heic';
  }
  return 'unknown';
}

export const MIME_BY_FORMAT: Partial<Record<SniffedFormat, 'image/jpeg' | 'image/png'>> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
};

export interface ImageFacts {
  format: SniffedFormat;
  sizeBytes: number | null;
  width: number | null;
  height: number | null;
}

/** Lỗi chặn gửi (null = hợp lệ để gửi). HEIC không chặn: được chuyển sang JPEG trước. */
export function uploadError(facts: ImageFacts): string | null {
  if (facts.format !== 'jpeg' && facts.format !== 'png' && facts.format !== 'heic') {
    return 'Chỉ hỗ trợ ảnh JPEG hoặc PNG (ảnh HEIC của iPhone được tự chuyển sang JPEG).';
  }
  if (facts.sizeBytes != null && facts.sizeBytes > UPLOAD_LIMITS.maxBytes) {
    return `Ảnh vượt quá ${UPLOAD_LIMITS.maxBytes / 1024 / 1024} MB.`;
  }
  if (
    (facts.width != null && facts.width > UPLOAD_LIMITS.maxDimension) ||
    (facts.height != null && facts.height > UPLOAD_LIMITS.maxDimension)
  ) {
    return `Kích thước ảnh vượt quá ${UPLOAD_LIMITS.maxDimension} × ${UPLOAD_LIMITS.maxDimension} px.`;
  }
  return null;
}

/** Tên tệp an toàn, có phần mở rộng khớp NỘI DUNG thực tế. */
export function uploadFileName(
  original: string | null | undefined,
  format: 'jpeg' | 'png',
): string {
  const ext = format === 'png' ? 'png' : 'jpg';
  const base = (original ?? '')
    .replace(/\.[A-Za-z0-9]+$/, '')
    .replace(/[^\p{L}\p{N} _.-]/gu, '')
    .trim()
    .slice(0, 80);
  return `${base || `anh-bay-${Date.now()}`}.${ext}`;
}

export function formatBytes(n: number | null | undefined): string {
  if (n == null) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}
