import {
  addDaysKey,
  daysAgo,
  formatDate,
  formatDateTime,
  fromVnParts,
  lastNDays,
  normalizeObservation,
  observationError,
  toApiInstant,
  todayVN,
  vnParts,
} from '@/utils/date';

describe('giờ Việt Nam (UTC+7) độc lập múi giờ thiết bị', () => {
  it('17:30 UTC = 00:30 ngày hôm sau giờ VN', () => {
    expect(formatDateTime('2026-12-19T17:30:00Z')).toBe('00:30 20/12/2026');
    expect(todayVN(new Date('2026-12-19T17:30:00Z'))).toBe('2026-12-20');
  });
  it('fromVnParts ↔ vnParts', () => {
    const d = fromVnParts({ year: 2026, month: 12, day: 1, hour: 8, minute: 15 });
    expect(d.toISOString()).toBe('2026-12-01T01:15:00.000Z');
    expect(vnParts(d)).toMatchObject({ year: 2026, month: 12, day: 1, hour: 8, minute: 15 });
  });
  it('gửi backend ISO 8601 UTC có Z', () => {
    expect(toApiInstant(fromVnParts({ year: 2026, month: 12, day: 1, hour: 7 }))).toBe(
      '2026-12-01T00:00:00.000Z',
    );
  });
  it('ngày YYYY-MM-DD hiển thị nguyên trạng', () => {
    expect(formatDate('2026-12-05')).toBe('05/12/2026');
  });
  it('khoảng N ngày gồm cả hai đầu, theo lịch VN', () => {
    expect(lastNDays(7, new Date('2026-12-19T18:00:00Z'))).toEqual({
      from: '2026-12-14',
      to: '2026-12-20',
    });
    expect(addDaysKey('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('null/không hợp lệ → —', () => {
    expect(formatDateTime(null)).toBe('—');
    expect(formatDateTime('abc')).toBe('—');
  });
});

describe('thời điểm quan sát lịch sử', () => {
  const now = new Date('2026-12-20T03:00:00Z');
  it('cho phép quá khứ, chặn tương lai', () => {
    expect(observationError(new Date('2026-11-01T00:00:00Z'), now)).toBeNull();
    expect(observationError(new Date('2026-12-20T03:10:00Z'), now)).toMatch(/tương lai/);
    expect(observationError(null, now)).toMatch(/chọn/);
  });
  it('làm tròn xuống phút, không đổi ngày', () => {
    expect(normalizeObservation(new Date('2026-12-01T01:15:42.900Z')).toISOString()).toBe(
      '2026-12-01T01:15:00.000Z',
    );
  });
  it('đếm số ngày trước theo lịch VN', () => {
    expect(daysAgo(new Date('2026-12-17T20:00:00Z'), now)).toBe(2); // 18/12 VN
  });
});
