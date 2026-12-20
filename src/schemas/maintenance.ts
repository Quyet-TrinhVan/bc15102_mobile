import { z } from 'zod';

export const maintenanceSchema = z.object({
  stationId: z.string().min(1, 'Vui lòng chọn trạm.'),
  type: z.enum(['INSTALLATION', 'CAMERA_CLEANING', 'BATTERY', 'FIRMWARE', 'REPAIR', 'INSPECTION']),
  title: z.string().trim().min(1, 'Vui lòng nhập tiêu đề.').max(300),
  description: z.string().max(5000),
  performedBy: z.string().trim().min(1, 'Vui lòng nhập người thực hiện.').max(200),
  result: z.enum(['OK', 'NEEDS_FOLLOW_UP']),
});
export type MaintenanceForm = z.infer<typeof maintenanceSchema>;
