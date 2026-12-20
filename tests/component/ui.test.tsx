import './setup-securestore';

import { render, screen, fireEvent } from '@testing-library/react-native';

import { LineChart } from '@/components/charts/LineChart';
import { EmptyState, ErrorState } from '@/components/feedback/states';
import { SeverityBadge, VerificationBadge } from '@/components/ui/badges';
import { ApiError } from '@/services/api/errors';

describe('Badges luôn có nhãn chữ (không chỉ màu)', () => {
  it.each([
    ['NORMAL', 'Bình thường'],
    ['WATCH', 'Cần theo dõi'],
    ['WARNING', 'Cảnh báo'],
    ['CRITICAL', 'Cảnh báo cao'],
  ] as const)('%s → %s', async (level, label) => {
    await render(<SeverityBadge level={level} />);
    expect(screen.getByText(label)).toBeTruthy();
  });
  it('PENDING là "Chờ xác minh"', async () => {
    await render(<VerificationBadge status="PENDING" />);
    expect(screen.getByText('Chờ xác minh')).toBeTruthy();
  });
});

describe('Trạng thái lỗi/rỗng', () => {
  it('403 hiển thị không có quyền, không có nút thử lại', async () => {
    await render(
      <ErrorState
        error={new ApiError('FORBIDDEN', 'Bạn không có quyền.', 403)}
        onRetry={jest.fn()}
      />,
    );
    expect(screen.getByText('Không có quyền truy cập')).toBeTruthy();
    expect(screen.queryByText('Thử lại')).toBeNull();
  });
  it('lỗi mạng có thử lại và mã yêu cầu', async () => {
    const retry = jest.fn();
    await render(
      <ErrorState
        error={new ApiError('SERVER', 'Máy chủ lỗi', 500, { requestId: 'abc' })}
        onRetry={retry}
      />,
    );
    expect(screen.getByText('Mã yêu cầu: abc')).toBeTruthy();
    await fireEvent.press(screen.getByText('Thử lại'));
    expect(retry).toHaveBeenCalled();
  });
  it('EmptyState', async () => {
    await render(<EmptyState title="Chưa có dữ liệu" description="x" />);
    expect(screen.getByTestId('empty-state')).toBeTruthy();
  });
});

describe('LineChart', () => {
  it('chạm vào kỳ trống hiển thị "Không có quan sát" (không phải 0)', async () => {
    await render(
      <LineChart
        testID="c"
        labels={['01/12', '02/12']}
        series={[{ id: '1', name: 'CP-01', color: '#000', values: [4, null] }]}
      />,
    );
    await fireEvent(screen.getByTestId('c').children[0] as never, 'layout', {
      nativeEvent: { layout: { width: 300, height: 220 } },
    });
    await fireEvent.press(screen.getByLabelText('Kỳ 02/12'));
    expect(screen.getByText('Không có quan sát')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Kỳ 01/12'));
    expect(screen.getByText('4 con/bẫy')).toBeTruthy();
  });
});
