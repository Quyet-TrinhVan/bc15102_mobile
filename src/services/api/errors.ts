/**
 * Lỗi API chuẩn hóa. Mọi lỗi mạng/HTTP đều thành ApiError có thông điệp tiếng Việt;
 * không bao giờ trả "thành công rỗng" thay cho lỗi.
 *
 * Định dạng lỗi backend (configs/responses.py, RESPONSE_STANDARD):
 *   { success:false, detail, errors?, error:{ code, message, details[], request_id }, meta:{ request_id, timestamp } }
 *   + header X-Request-ID.
 */
export type ApiErrorKind =
  | 'NETWORK'
  | 'TIMEOUT'
  | 'ABORTED'
  | 'VALIDATION'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'LENGTH_REQUIRED'
  | 'TOO_LARGE'
  | 'UNSUPPORTED_MEDIA'
  | 'RATE_LIMITED'
  | 'SERVER'
  | 'UNAVAILABLE'
  | 'INVALID_RESPONSE'
  | 'UNKNOWN';

export interface FieldError {
  field: string | null;
  code: string;
  message: string;
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number;
  /** Mã lỗi ổn định của backend (ví dụ TRAP_SESSION_NOT_FOUND, AI_DISABLED). */
  readonly code: string | undefined;
  readonly requestId: string | undefined;
  readonly fieldErrors: FieldError[];

  constructor(
    kind: ApiErrorKind,
    message: string,
    status = 0,
    extra: { code?: string; requestId?: string; fieldErrors?: FieldError[] } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.code = extra.code;
    this.requestId = extra.requestId;
    this.fieldErrors = extra.fieldErrors ?? [];
  }

  /** Thông điệp lỗi của một trường (so khớp tên trường cuối, ví dụ "capturedAt" hoặc "boxes[2]"). */
  fieldMessage(field: string): string | undefined {
    return this.fieldErrors.find((e) => e.field === field || e.field?.endsWith(`.${field}`))
      ?.message;
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

const STATUS_KIND: Record<number, ApiErrorKind> = {
  400: 'VALIDATION',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  411: 'LENGTH_REQUIRED',
  413: 'TOO_LARGE',
  415: 'UNSUPPORTED_MEDIA',
  422: 'VALIDATION',
  429: 'RATE_LIMITED',
  500: 'SERVER',
  502: 'UNAVAILABLE',
  503: 'UNAVAILABLE',
  504: 'TIMEOUT',
};

const FALLBACK_MESSAGE: Partial<Record<ApiErrorKind, string>> = {
  UNAUTHORIZED: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  NOT_FOUND: 'Không tìm thấy dữ liệu được yêu cầu.',
  VALIDATION: 'Dữ liệu gửi lên không hợp lệ.',
  CONFLICT: 'Yêu cầu xung đột với trạng thái hiện tại của dữ liệu.',
  LENGTH_REQUIRED: 'Yêu cầu tải lên thiếu thông tin kích thước.',
  TOO_LARGE: 'Tệp gửi lên vượt quá dung lượng cho phép.',
  UNSUPPORTED_MEDIA: 'Định dạng tệp không được hỗ trợ.',
  RATE_LIMITED: 'Thao tác quá nhiều lần. Vui lòng thử lại sau.',
  SERVER: 'Máy chủ gặp lỗi. Vui lòng thử lại sau.',
  UNAVAILABLE: 'Dịch vụ tạm thời không khả dụng. Vui lòng thử lại sau.',
  TIMEOUT: 'Máy chủ phản hồi quá thời gian cho phép.',
};

/** Thông điệp riêng cho mã lỗi backend cần hướng dẫn rõ hơn. */
const CODE_MESSAGE: Record<string, string> = {
  AI_DISABLED: 'Chức năng nhận diện AI đang tắt trên máy chủ.',
  MODEL_NOT_READY: 'Mô hình AI chưa sẵn sàng. Vui lòng thử lại sau ít phút.',
  STORAGE_UNAVAILABLE: 'Kho lưu trữ ảnh tạm thời không khả dụng.',
};

type RawErrorBody = {
  detail?: unknown;
  errors?: unknown;
  error?: { code?: unknown; message?: unknown; details?: unknown; request_id?: unknown };
};

function parseDetails(details: unknown): FieldError[] {
  if (!Array.isArray(details)) return [];
  const out: FieldError[] = [];
  for (const item of details) {
    if (!item || typeof item !== 'object') continue;
    const d = item as Record<string, unknown>;
    if (typeof d.message !== 'string') continue;
    out.push({
      field: typeof d.field === 'string' ? d.field : null,
      code: typeof d.code === 'string' ? d.code : 'INVALID',
      message: d.message,
    });
  }
  return out;
}

function parseErrorsObject(errors: unknown): FieldError[] {
  if (!errors || typeof errors !== 'object' || Array.isArray(errors)) return [];
  return Object.entries(errors as Record<string, unknown>)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    .map(([field, message]) => ({ field, code: 'INVALID', message }));
}

/** Chuẩn hóa một response lỗi của backend thành ApiError. */
export function toApiError(
  status: number,
  data: unknown,
  requestIdHeader?: string | null,
): ApiError {
  const kind: ApiErrorKind = STATUS_KIND[status] ?? (status >= 500 ? 'SERVER' : 'UNKNOWN');
  const body = (data && typeof data === 'object' ? data : {}) as RawErrorBody;
  const code = typeof body.error?.code === 'string' ? body.error.code : undefined;
  const detail =
    typeof body.detail === 'string' && body.detail.trim()
      ? body.detail
      : typeof body.error?.message === 'string' && body.error.message.trim()
        ? body.error.message
        : undefined;
  const message =
    (code && CODE_MESSAGE[code]) ??
    detail ??
    FALLBACK_MESSAGE[kind] ??
    `Yêu cầu thất bại (HTTP ${status}).`;
  const requestId =
    (typeof body.error?.request_id === 'string' ? body.error.request_id : undefined) ??
    requestIdHeader ??
    undefined;
  const details = parseDetails(body.error?.details);
  // `errors` là bản rút gọn của `error.details` (một thông điệp mỗi trường): chỉ dùng khi thiếu details.
  const fieldErrors = details.length ? details : parseErrorsObject(body.errors);
  return new ApiError(kind, message, status, { code, requestId, fieldErrors });
}

/** Thông điệp hiển thị cho người dùng từ một lỗi bất kỳ (không lộ stack trace). */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return 'Đã xảy ra lỗi không mong muốn. Vui lòng thử lại.';
}
