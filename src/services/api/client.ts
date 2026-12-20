/**
 * HTTP client cho backend FastAPI của AgriGuard AI (dùng chung với Web App).
 *
 * Quy ước backend (ADR-030):
 *  - Thành công trả trực tiếp object hoặc JSON array (không có wrapper `data`).
 *  - DELETE / logout / read-all → 204 không body.
 *  - Lỗi: { detail, errors?, error:{ code, message, details, request_id } } + header X-Request-ID.
 *
 * Client KHÔNG có fallback mock, KHÔNG tự retry mutation, KHÔNG log token/Authorization,
 * KHÔNG đưa token vào query string. Multipart: không tự đặt Content-Type — fetch native tự
 * thêm boundary và Content-Length (backend bắt buộc Content-Length cho upload).
 */
import { File, UploadType } from 'expo-file-system';

import { env } from '@/config/env';

import { ApiError, toApiError } from './errors';

export type QueryValue = string | number | boolean | undefined | null | readonly string[];
export type Query = Record<string, QueryValue>;

export interface RequestOptions {
  query?: Query;
  /** JSON (object) hoặc FormData (multipart). */
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Không gắn Authorization (đăng nhập). */
  anonymous?: boolean;
}

/** Nguồn token do lớp phiên cung cấp (SecureStore + bộ nhớ). */
export interface TokenProvider {
  getToken(): string | null;
  /** Gọi khi một request CÓ token nhận 401 (phiên hết hạn / backend khởi động lại). */
  onUnauthorized(): void;
}

let tokenProvider: TokenProvider = { getToken: () => null, onUnauthorized: () => undefined };

export function setTokenProvider(provider: TokenProvider): void {
  tokenProvider = provider;
}

/** Ghép URL + query. Bỏ giá trị rỗng/null/undefined/"ALL"; mảng thành khóa lặp (?a=1&a=2). */
export function buildUrl(path: string, query?: Query, base: string = env.apiBaseUrl): string {
  const parts: string[] = [];
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value == null || value === '' || value === 'ALL') continue;
      const values = Array.isArray(value) ? value : [value];
      for (const item of values) {
        if (item == null || item === '') continue;
        parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(item))}`);
      }
    }
  }
  const url = base.replace(/\/+$/, '') + path;
  return parts.length ? `${url}?${parts.join('&')}` : url;
}

const isFormData = (body: unknown): body is FormData =>
  typeof FormData !== 'undefined' && body instanceof FormData;

interface RawResult {
  response: Response;
  requestId: string | null;
}

/** Thực hiện request với timeout + AbortSignal; ném ApiError cho lỗi mạng/HTTP. */
async function send(
  method: string,
  path: string,
  options: RequestOptions,
  accept: string,
): Promise<RawResult> {
  const token = options.anonymous ? null : tokenProvider.getToken();
  const headers: Record<string, string> = { Accept: accept };
  const form = isFormData(options.body);
  if (options.body !== undefined && !form) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs ?? env.requestTimeoutMs);
  const onExternalAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener('abort', onExternalAbort);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method,
      headers,
      body:
        options.body === undefined
          ? undefined
          : form
            ? (options.body as FormData)
            : JSON.stringify(options.body),
      signal: controller.signal,
      credentials: 'omit',
    });
  } catch {
    if (timedOut) {
      throw new ApiError('TIMEOUT', 'Máy chủ phản hồi quá thời gian cho phép. Vui lòng thử lại.');
    }
    if (controller.signal.aborted) throw new ApiError('ABORTED', 'Yêu cầu đã bị hủy.');
    throw new ApiError(
      'NETWORK',
      'Không kết nối được máy chủ AgriGuard. Kiểm tra kết nối mạng và địa chỉ máy chủ.',
    );
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', onExternalAbort);
  }

  const requestId = response.headers.get('X-Request-ID');
  if (!response.ok) {
    const data: unknown = await response.json().catch(() => null);
    const error = toApiError(response.status, data, requestId);
    if (response.status === 401 && token) tokenProvider.onUnauthorized();
    throw error;
  }
  return { response, requestId };
}

export async function http<T>(
  method: string,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { response, requestId } = await send(method, path, options, 'application/json');
  if (response.status === 204 || response.status === 205) return undefined as T;
  const text = await response.text();
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError(
      'INVALID_RESPONSE',
      'Máy chủ trả về dữ liệu không đọc được.',
      response.status,
      {
        requestId: requestId ?? undefined,
      },
    );
  }
}

export interface BinaryResponse {
  bytes: Uint8Array;
  contentType: string;
  fileName: string | null;
}

/** Tải nội dung nhị phân có xác thực (ví dụ CSV báo cáo) — giữ nguyên bytes (kể cả UTF-8 BOM). */
export async function httpBinary(
  path: string,
  options: RequestOptions = {},
): Promise<BinaryResponse> {
  const { response, requestId } = await send('GET', path, options, '*/*');
  const contentType = response.headers.get('Content-Type') ?? 'application/octet-stream';
  if (contentType.includes('application/json')) {
    // Endpoint tải tệp không bao giờ trả JSON khi thành công.
    const data: unknown = await response.json().catch(() => null);
    throw toApiError(500, data, requestId);
  }
  const buffer = await response.arrayBuffer();
  return {
    bytes: new Uint8Array(buffer),
    contentType,
    fileName: parseContentDisposition(response.headers.get('Content-Disposition')),
  };
}

/** Lấy tên tệp từ Content-Disposition (ưu tiên filename*=UTF-8''…, hỗ trợ tên tiếng Việt). */
export function parseContentDisposition(header: string | null): string | null {
  if (!header) return null;
  const star = /filename\*\s*=\s*([^']*)'[^']*'([^;]+)/i.exec(header);
  if (star?.[2]) {
    try {
      return decodeURIComponent(star[2].trim().replace(/^"|"$/g, ''));
    } catch {
      // rơi xuống filename=
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(header);
  return plain?.[1]?.trim() || null;
}

export interface MultipartFileUpload {
  uri: string;
  mimeType: string;
  /** Tên trường tệp (mặc định "file"). */
  fieldName?: string;
  /** Các trường văn bản khác của form. */
  parameters?: Record<string, string>;
  timeoutMs?: number;
}

/**
 * Upload multipart có TỆP bằng NSURLSession/OkHttp qua expo-file-system (`File.upload`): stream tệp từ
 * URI native, tự đặt boundary + Content-Length (backend bắt buộc Content-Length). Dùng thay `fetch` +
 * FormData vì đường đó thất bại với URI tệp của image picker trên iOS (phát hiện qua XCUITest).
 */
export async function httpUpload<T>(path: string, upload: MultipartFileUpload): Promise<T> {
  const token = tokenProvider.getToken();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () =>
        reject(
          new ApiError('TIMEOUT', 'Máy chủ phản hồi quá thời gian cho phép. Vui lòng thử lại.'),
        ),
      upload.timeoutMs ?? env.requestTimeoutMs,
    );
  });
  let result: { status: number; body: string; headers: Record<string, string> };
  try {
    result = await Promise.race([
      new File(upload.uri).upload(buildUrl(path), {
        httpMethod: 'POST',
        uploadType: UploadType.MULTIPART,
        fieldName: upload.fieldName ?? 'file',
        mimeType: upload.mimeType,
        parameters: upload.parameters,
        headers,
      }),
      timeout,
    ]);
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(
      'NETWORK',
      'Không kết nối được máy chủ AgriGuard hoặc không đọc được tệp ảnh. Kiểm tra kết nối và thử lại.',
    );
  } finally {
    clearTimeout(timer);
  }
  const header = (name: string) =>
    Object.entries(result.headers ?? {}).find(([k]) => k.toLowerCase() === name)?.[1] ?? null;
  let data: unknown = null;
  try {
    data = result.body ? JSON.parse(result.body) : null;
  } catch {
    data = null;
  }
  if (result.status < 200 || result.status >= 300) {
    if (result.status === 401 && token) tokenProvider.onUnauthorized();
    throw toApiError(result.status, data, header('x-request-id'));
  }
  if (data === null && result.body) {
    throw new ApiError('INVALID_RESPONSE', 'Máy chủ trả về dữ liệu không đọc được.', result.status);
  }
  return data as T;
}

type Opts = Omit<RequestOptions, 'body' | 'query'>;

export const api = {
  get: <T>(path: string, query?: Query, opts: Opts = {}) =>
    http<T>('GET', path, { ...opts, query }),
  post: <T>(path: string, body?: unknown, opts: Opts = {}) =>
    http<T>('POST', path, { ...opts, body }),
  put: <T>(path: string, body?: unknown, opts: Opts = {}) =>
    http<T>('PUT', path, { ...opts, body }),
  patch: <T>(path: string, body?: unknown, opts: Opts = {}) =>
    http<T>('PATCH', path, { ...opts, body }),
  del: <T = void>(path: string, opts: Opts = {}) => http<T>('DELETE', path, opts),
  binary: (path: string, opts: Opts = {}) => httpBinary(path, opts),
};
