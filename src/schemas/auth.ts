import { z } from 'zod';

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Vui lòng nhập email hoặc tên đăng nhập.').max(254),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.').max(256),
  remember: z.boolean(),
});
export type LoginForm = z.infer<typeof loginSchema>;
