import { z } from 'zod';

export const journalSchema = z
  .object({
    title: z.string().trim().min(1, 'Vui lòng nhập tiêu đề.').max(300, 'Tối đa 300 ký tự'),
    type: z.enum([
      'FIELD_INSPECTION',
      'PEST_INSPECTION',
      'TRAP_REPLACEMENT',
      'DEVICE_INSTALLATION',
      'DEVICE_MAINTENANCE',
      'PEST_CONTROL',
      'PESTICIDE_RECORD',
      'OTHER',
    ]),
    farmId: z.string().min(1, 'Vui lòng chọn vùng trồng.'),
    plotId: z.string().nullable(),
    stationId: z.string().nullable(),
    performedBy: z.string().trim().min(1, 'Vui lòng nhập người thực hiện.').max(200),
    content: z.string().max(10000, 'Tối đa 10.000 ký tự'),
    alertId: z.string().nullable(),
    outcome: z.enum(['COMPLETED', 'FOLLOW_UP', 'NOT_COMPLETED']),
    resultNote: z.string().max(10000, 'Tối đa 10.000 ký tự'),
  })
  .refine((v) => v.type !== 'TRAP_REPLACEMENT' || !!v.stationId, {
    message: 'Nhật ký thay bẫy cần chọn trạm giám sát.',
    path: ['stationId'],
  });
export type JournalForm = z.infer<typeof journalSchema>;
