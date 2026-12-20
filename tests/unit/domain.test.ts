import { segments, niceMax } from '@/components/charts/LineChart';
import { hasPermission, hasAnyPermission } from '@/services/permissions';
import { normalizeFilters, qk } from '@/services/queryKeys';
import { isExpired } from '@/services/session/tokenStorage';
import { hasUtf8Bom, safeCsvName } from '@/services/files/reportFiles';
import {
  allowedAlertTargets,
  detectionCountView,
  maxObserved,
  observedCount,
  requiresNote,
  stationCurrentCount,
  trendValues,
} from '@/utils/domain';
import { formatCount } from '@/utils/format';
import { sniffFormat, uploadError, uploadFileName } from '@/utils/image';
import { journalPerformedAt, trapReplacementTimeError } from '@/utils/journal';
import { mapLinkToRoute } from '@/utils/links';

describe('monitoring: null khác 0', () => {
  const trend = {
    points: [
      { key: 'a', label: '01/12', '1': 3, '2': null },
      { key: 'b', label: '02/12', '1': null, '2': 0 },
    ],
  };
  it('giữ null cho kỳ không quan sát, giữ 0 thật', () => {
    expect(trendValues(trend, '1')).toEqual([3, null]);
    expect(trendValues(trend, '2')).toEqual([null, 0]);
    expect(trendValues(trend, '9')).toEqual([null, null]);
  });
  it('max/đếm bỏ qua null', () => {
    expect(maxObserved([null, null])).toBeNull();
    expect(maxObserved([null, 0, 2])).toBe(2);
    expect(observedCount([null, 0, 2])).toBe(2);
  });
  it('đường biểu đồ bị ngắt tại kỳ trống', () => {
    expect(segments([1, 2, null, 4])).toEqual([
      [
        { index: 0, value: 1 },
        { index: 1, value: 2 },
      ],
      [{ index: 3, value: 4 }],
    ]);
    expect(segments([null, null])).toEqual([]);
    expect(niceMax(3)).toBe(5);
    expect(niceMax(13)).toBe(20);
  });
  it('trạm chưa có dữ liệu → null, không phải 0', () => {
    expect(stationCurrentCount({ hasCurrentData: false, latestCount: 0 })).toBeNull();
    expect(stationCurrentCount({ hasCurrentData: true, latestCount: 0 })).toBe(0);
    expect(formatCount(null)).toBe('Chưa có dữ liệu');
  });
});

describe('trạng thái nhận diện', () => {
  const base = { rawCount: 7, count: 7, verifiedCount: null };
  it('PENDING không hiển thị như đã xác minh', () => {
    expect(detectionCountView({ ...base, verification: 'PENDING' })).toEqual({
      kind: 'pending',
      modelCount: 7,
    });
  });
  it('REJECTED không phải 0 con', () => {
    expect(detectionCountView({ ...base, verification: 'REJECTED', count: 0 }).kind).toBe(
      'rejected',
    );
  });
  it('ADJUSTED dùng verifiedCount của backend', () => {
    expect(detectionCountView({ ...base, verification: 'ADJUSTED', verifiedCount: 5 })).toEqual({
      kind: 'verified',
      verifiedCount: 5,
      modelCount: 7,
    });
  });
});

describe('vòng đời cảnh báo (gợi ý UI cùng quy tắc backend)', () => {
  it('tiến được bỏ bước, không lùi; mở lại từ RESOLVED', () => {
    expect(allowedAlertTargets('NEW')).toEqual(['ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED']);
    expect(allowedAlertTargets('IN_PROGRESS')).toEqual(['RESOLVED']);
    expect(allowedAlertTargets('RESOLVED')).toEqual(['IN_PROGRESS']);
    expect(requiresNote('RESOLVED')).toBe(true);
    expect(requiresNote('ACKNOWLEDGED')).toBe(false);
  });
});

describe('quyền và cache', () => {
  it('quyền theo danh sách backend, không theo tên vai trò', () => {
    expect(hasPermission(['detection:run'], 'detection:run')).toBe(true);
    expect(hasPermission(undefined, 'detection:run')).toBe(false);
    expect(hasAnyPermission(['journal:write'], ['maintenance:write', 'journal:write'])).toBe(true);
  });
  it('query key có tiền tố tài khoản và chuẩn hóa bộ lọc', () => {
    expect(qk('usr_farmer', 'alerts', 'list', { status: undefined, level: 'WATCH' })).toEqual([
      'usr_farmer',
      'alerts',
      'list',
      { level: 'WATCH' },
    ]);
    expect(qk('usr_admin', 'alerts')).not.toEqual(qk('usr_farmer', 'alerts'));
    expect(normalizeFilters({ b: 1, a: '', c: null })).toEqual({ b: 1 });
    expect(qk('u', 'notifications', 'list')[0]).toBe('u');
  });
  it('phiên hết hạn theo expiresAt', () => {
    const now = new Date('2026-12-20T00:00:00Z');
    expect(isExpired({ expiresAt: '2026-12-19T23:59:59Z' }, now)).toBe(true);
    expect(isExpired({ expiresAt: '2026-12-21T00:00:00Z' }, now)).toBe(false);
    expect(isExpired({ expiresAt: 'xx' }, now)).toBe(true);
  });
});

describe('ảnh', () => {
  it('nhận dạng theo magic bytes', () => {
    expect(sniffFormat(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpeg');
    expect(sniffFormat(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(
      'png',
    );
    const heic = new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63]);
    expect(sniffFormat(heic)).toBe('heic');
    expect(sniffFormat(new Uint8Array([1, 2, 3]))).toBe('unknown');
  });
  it('kiểm tra định dạng/dung lượng/kích thước', () => {
    expect(uploadError({ format: 'jpeg', sizeBytes: 1000, width: 1920, height: 2560 })).toBeNull();
    expect(uploadError({ format: 'heic', sizeBytes: 1000, width: 10, height: 10 })).toBeNull();
    expect(uploadError({ format: 'webp', sizeBytes: 1, width: 1, height: 1 })).toMatch(/JPEG/);
    expect(
      uploadError({ format: 'jpeg', sizeBytes: 11 * 1024 * 1024, width: 1, height: 1 }),
    ).toMatch(/MB/);
    expect(uploadError({ format: 'png', sizeBytes: 1, width: 9000, height: 1 })).toMatch(/8000/);
  });
  it('phần mở rộng khớp nội dung', () => {
    expect(uploadFileName('IMG_0001.HEIC', 'jpeg')).toBe('IMG_0001.jpg');
    expect(uploadFileName(null, 'png')).toMatch(/\.png$/);
  });
});

describe('nhật ký thay bẫy', () => {
  it('giữ "lúc lưu" chính xác tới mili giây; khóa giá trị đã lưu', () => {
    const now = new Date('2026-12-20T02:03:04.567Z');
    expect(journalPerformedAt({ chosen: new Date(0), useSubmitTime: true, now })).toBe(
      '2026-12-20T02:03:04.567Z',
    );
    expect(
      journalPerformedAt({ chosen: new Date(0), useSubmitTime: true, lockedPerformedAt: 'L', now }),
    ).toBe('L');
    expect(
      journalPerformedAt({ chosen: new Date('2026-12-01T00:00:00Z'), useSubmitTime: false }),
    ).toBe('2026-12-01T00:00:00.000Z');
  });
  it('phải sau phiên hiện tại và ảnh mới nhất', () => {
    const s = { id: '1', startedAt: '2026-12-10T00:00:00Z' };
    expect(trapReplacementTimeError('2026-12-09T00:00:00Z', s)).toMatch(/phiên/);
    expect(
      trapReplacementTimeError('2026-12-11T00:00:00Z', s, {
        trapSessionId: '1',
        capturedAt: '2026-12-12T00:00:00Z',
      }),
    ).toMatch(/ảnh/);
    expect(
      trapReplacementTimeError('2026-12-13T00:00:00Z', s, {
        trapSessionId: '1',
        capturedAt: '2026-12-12T00:00:00Z',
      }),
    ).toBeUndefined();
  });
});

describe('liên kết thông báo và CSV', () => {
  it('ánh xạ đường dẫn web sang route mobile', () => {
    expect(mapLinkToRoute('/alerts/12')).toBe('/alerts/12');
    expect(mapLinkToRoute('/journals?id=5')).toBe('/journals/5');
    expect(mapLinkToRoute('/stations/1?tab=detections')).toBe('/stations/1');
    expect(mapLinkToRoute('https://evil.example/x')).toBeNull();
    expect(mapLinkToRoute('/unknown')).toBeNull();
  });
  it('tên CSV an toàn và nhận biết BOM', () => {
    expect(safeCsvName('Báo cáo: 12/2026', 'x.csv')).toBe('Báo cáo- 12-2026.csv');
    expect(safeCsvName(null, 'bao-cao.csv')).toBe('bao-cao.csv');
    expect(hasUtf8Bom(new Uint8Array([0xef, 0xbb, 0xbf, 0x41]))).toBe(true);
    expect(hasUtf8Bom(new Uint8Array([0x41]))).toBe(false);
  });
});
