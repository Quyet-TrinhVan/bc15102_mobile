/**
 * Thời điểm thực hiện gửi lên POST/PUT /journals (performedAt bắt buộc theo hợp đồng backend).
 *  - Nhật ký thay bẫy đã lưu (khóa): gửi lại ĐÚNG giá trị đã lưu (backend so sánh chính xác).
 *  - Tạo nhật ký thay bẫy, người dùng giữ "lúc lưu": thời điểm bấm Lưu, chính xác tới mili giây — không
 *    làm tròn xuống phút (giá trị làm tròn có thể sớm hơn ảnh vừa chụp của phiên hiện tại → 422).
 *  - Còn lại: thời điểm người dùng chọn.
 */
export function journalPerformedAt(opts: {
  chosen: Date;
  useSubmitTime: boolean;
  lockedPerformedAt?: string;
  now?: Date;
}): string {
  if (opts.lockedPerformedAt) return opts.lockedPerformedAt;
  if (opts.useSubmitTime) return (opts.now ?? new Date()).toISOString();
  return opts.chosen.toISOString();
}

/** Kiểm tra phía client (backend quyết định): thay bẫy phải sau khi phiên hiện tại bắt đầu và sau ảnh mới nhất. */
export function trapReplacementTimeError(
  atIso: string,
  currentSession?: { id: string; startedAt: string } | null,
  latestImage?: { trapSessionId: string; capturedAt: string } | null,
): string | undefined {
  const at = Date.parse(atIso);
  if (!currentSession) return undefined;
  if (at <= Date.parse(currentSession.startedAt))
    return 'Phải sau thời điểm bắt đầu phiên bẫy hiện tại.';
  if (
    latestImage &&
    latestImage.trapSessionId === currentSession.id &&
    at <= Date.parse(latestImage.capturedAt)
  ) {
    return 'Phải sau ảnh mới nhất của phiên hiện tại.';
  }
  return undefined;
}
