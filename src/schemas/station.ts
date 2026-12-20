import { z } from 'zod';

const time = /^([01]\d|2[0-3]):[0-5]\d$/;

export const stationConfigSchema = z.object({
  deviceCode: z.string().trim().max(64, 'Tối đa 64 ký tự'),
  firmwareVersion: z.string().trim().max(64, 'Tối đa 64 ký tự'),
  installPosition: z.string().trim().max(200, 'Tối đa 200 ký tự'),
  poleHeightM: z
    .string()
    .trim()
    .refine(
      (v) =>
        v === '' ||
        (!Number.isNaN(Number(v.replace(',', '.'))) && Number(v.replace(',', '.')) >= 0),
      'Chiều cao không hợp lệ',
    ),
  captureTimes: z
    .string()
    .trim()
    .refine(
      (v) =>
        v === '' ||
        v
          .split(/[,\s]+/)
          .filter(Boolean)
          .every((t) => time.test(t)),
      'Định dạng HH:mm, cách nhau bởi dấu phẩy',
    )
    .refine((v) => v.split(/[,\s]+/).filter(Boolean).length <= 24, 'Tối đa 24 mốc giờ'),
  captureFrequency: z.enum(['DAILY', 'TWICE_DAILY', 'EVERY_6H', 'EVERY_12H']),
  flashEnabled: z.boolean(),
  syncMethod: z.string().trim().max(200, 'Tối đa 200 ký tự'),
});
export type StationConfigForm = z.infer<typeof stationConfigSchema>;

export function parseCaptureTimes(v: string): string[] {
  return v
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);
}
