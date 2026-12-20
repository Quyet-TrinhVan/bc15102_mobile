import { analyzeFields, buildAnalyzeForm, appendFile } from '@/services/api/endpoints';
import { buildUrl, parseContentDisposition } from '@/services/api/client';
import { ApiError, errorMessage, toApiError } from '@/services/api/errors';

describe('buildUrl', () => {
  it('bỏ giá trị rỗng/null/ALL và lặp khóa mảng', () => {
    expect(
      buildUrl(
        '/monitoring/trend',
        { farmId: '1', stationIds: ['1', '2'], x: undefined, y: '', z: 'ALL' },
        'http://h/api/v1',
      ),
    ).toBe('http://h/api/v1/monitoring/trend?farmId=1&stationIds=1&stationIds=2');
  });
  it('mã hóa ký tự tiếng Việt', () => {
    expect(buildUrl('/farms', { search: 'Cao Phong' }, 'http://h/api/v1/')).toBe(
      'http://h/api/v1/farms?search=Cao%20Phong',
    );
  });
});

describe('toApiError', () => {
  const body = {
    success: false,
    detail: 'Dữ liệu gửi lên không hợp lệ.',
    errors: { note: 'too short' },
    error: {
      code: 'VALIDATION_ERROR',
      message: 'x',
      details: [{ field: 'note', code: 'STRING_TOO_SHORT', message: 'too short' }],
      request_id: 'req-1',
    },
  };
  it('đọc detail, mã lỗi, request id và lỗi trường (không trùng)', () => {
    const e = toApiError(422, body, 'hdr');
    expect(e.kind).toBe('VALIDATION');
    expect(e.message).toBe('Dữ liệu gửi lên không hợp lệ.');
    expect(e.code).toBe('VALIDATION_ERROR');
    expect(e.requestId).toBe('req-1');
    expect(e.fieldErrors).toHaveLength(1);
    expect(e.fieldMessage('note')).toBe('too short');
  });
  it('dùng request id từ header khi body không có', () => {
    expect(toApiError(500, null, 'hdr-2').requestId).toBe('hdr-2');
  });
  it.each([
    [401, 'UNAUTHORIZED'],
    [403, 'FORBIDDEN'],
    [404, 'NOT_FOUND'],
    [409, 'CONFLICT'],
    [413, 'TOO_LARGE'],
    [415, 'UNSUPPORTED_MEDIA'],
    [429, 'RATE_LIMITED'],
    [500, 'SERVER'],
    [503, 'UNAVAILABLE'],
  ])('HTTP %i → %s với thông điệp tiếng Việt', (status, kind) => {
    const e = toApiError(status, {});
    expect(e.kind).toBe(kind);
    expect(e.message.length).toBeGreaterThan(5);
  });
  it('AI_DISABLED có thông điệp riêng', () => {
    expect(toApiError(503, { error: { code: 'AI_DISABLED' } }).message).toMatch(/nhận diện AI/);
  });
  it('lỗi không phải ApiError không lộ chi tiết', () => {
    expect(errorMessage(new Error('stack secret'))).not.toMatch(/secret/);
    expect(errorMessage(new ApiError('NETWORK', 'Mất mạng'))).toBe('Mất mạng');
  });
});

describe('parseContentDisposition', () => {
  it('ưu tiên filename* UTF-8 (tên tiếng Việt)', () => {
    expect(
      parseContentDisposition(
        `attachment; filename="bao-cao.csv"; filename*=UTF-8''B%C3%A1o%20c%C3%A1o.csv`,
      ),
    ).toBe('Báo cáo.csv');
  });
  it('filename thường', () => {
    expect(parseContentDisposition('attachment; filename="r.csv"')).toBe('r.csv');
  });
  it('không có header', () => {
    expect(parseContentDisposition(null)).toBeNull();
  });
});

/** FormData ghi lại các part như FormData của React Native (Jest chạy trên Node). */
class RecordingFormData {
  _parts: [string, unknown][] = [];
  append(name: string, value: unknown) {
    this._parts.push([name, value]);
  }
}

describe('multipart', () => {
  const original = global.FormData;
  beforeAll(() => {
    global.FormData = RecordingFormData as unknown as typeof FormData;
  });
  afterAll(() => {
    global.FormData = original;
  });
  const entries = (fd: FormData) => (fd as unknown as RecordingFormData)._parts;
  it('analyze UPLOAD: stationId, capturedAt, source, file (uri/name/type) — không có sampleId', () => {
    const fd = buildAnalyzeForm({
      stationId: '1',
      capturedAt: '2026-12-01T01:00:00.000Z',
      source: 'UPLOAD',
      file: { uri: 'file:///a.jpg', name: 'a.jpg', mimeType: 'image/jpeg' },
    });
    const parts = entries(fd);
    expect(parts.map((p) => p[0])).toEqual(['stationId', 'capturedAt', 'source', 'file']);
    expect(parts[3]![1]).toEqual({ uri: 'file:///a.jpg', name: 'a.jpg', type: 'image/jpeg' });
  });
  it('analyze SAMPLE không gửi capturedAt khi bỏ trống, không gửi file', () => {
    const parts = entries(
      buildAnalyzeForm({ stationId: '2', source: 'SAMPLE', sampleId: 'smp-1' }),
    );
    expect(parts).toEqual([
      ['stationId', '2'],
      ['source', 'SAMPLE'],
      ['sampleId', 'smp-1'],
    ]);
  });
  it('appendFile dùng URI native, không base64', () => {
    const fd = new FormData();
    appendFile(fd, 'file', { uri: 'file:///x.png', name: 'x.png', mimeType: 'image/png' });
    expect(JSON.stringify(entries(fd))).not.toMatch(/base64/);
  });
});

describe('analyzeFields (upload multipart native)', () => {
  it('UPLOAD: chỉ trường văn bản, không có sampleId; tệp gửi riêng', () => {
    expect(
      analyzeFields({
        stationId: '1',
        capturedAt: '2026-12-01T00:00:00.000Z',
        source: 'UPLOAD',
        file: { uri: 'file:///a.jpg', name: 'a.jpg', mimeType: 'image/jpeg' },
      }),
    ).toEqual({ stationId: '1', capturedAt: '2026-12-01T00:00:00.000Z', source: 'UPLOAD' });
  });
  it('bỏ capturedAt khi dùng giờ máy chủ', () => {
    expect(analyzeFields({ stationId: '2', source: 'SAMPLE', sampleId: 's' })).toEqual({
      stationId: '2',
      source: 'SAMPLE',
      sampleId: 's',
    });
  });
});
