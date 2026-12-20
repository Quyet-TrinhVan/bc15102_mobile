/**
 * Tải CSV báo cáo bằng request CÓ XÁC THỰC (GET /reports/{id}/download, Bearer token trong header —
 * không đưa token vào URL), giữ nguyên bytes (UTF-8 BOM cho Excel), lưu tệp tạm rồi mở share sheet
 * native. Không tải báo cáo lên dịch vụ bên thứ ba.
 */
import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { reportApi } from '@/services/api/endpoints';

import { tempDir } from './tempFiles';

/** Tên tệp an toàn cho hệ thống tệp (giữ chữ tiếng Việt), luôn kết thúc .csv. */
export function safeCsvName(name: string | null | undefined, fallback: string): string {
  const base = (name ?? '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  const withExt = base || fallback;
  return /\.csv$/i.test(withExt) ? withExt : `${withExt}.csv`;
}

export const hasUtf8Bom = (bytes: Uint8Array) =>
  bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;

export interface DownloadedReport {
  uri: string;
  fileName: string;
  sizeBytes: number;
  bom: boolean;
}

export async function downloadReportCsv(
  reportId: string,
  fallbackName: string,
): Promise<DownloadedReport> {
  const res = await reportApi.download(reportId);
  const fileName = safeCsvName(res.fileName, fallbackName);
  const file = new File(tempDir('agriguard-reports'), fileName);
  if (file.exists) file.delete();
  file.create();
  await file.write(res.bytes);
  return { uri: file.uri, fileName, sizeBytes: res.bytes.byteLength, bom: hasUtf8Bom(res.bytes) };
}

export async function shareFile(uri: string, title: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Thiết bị không hỗ trợ chia sẻ tệp.');
  await Sharing.shareAsync(
    uri,
    Platform.select({
      android: { mimeType: 'text/csv', dialogTitle: title },
      default: { dialogTitle: title },
    }),
  );
}
