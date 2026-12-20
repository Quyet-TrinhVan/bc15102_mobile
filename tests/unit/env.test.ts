import { hostFromMetro, resolveApiBaseUrl } from '@/config/env';

describe('địa chỉ backend', () => {
  it('ưu tiên EXPO_PUBLIC_API_BASE_URL khai báo', () => {
    expect(
      resolveApiBaseUrl({
        explicit: 'https://api.example.vn/api/v1/',
        isDev: true,
        metroHostUri: '10.0.0.5:8081',
      }),
    ).toEqual({
      url: 'https://api.example.vn/api/v1',
      source: 'env',
    });
  });
  it('development không khai báo → cùng máy chạy Metro, cổng 8000', () => {
    expect(resolveApiBaseUrl({ isDev: true, metroHostUri: '10.50.127.103:8081' })).toEqual({
      url: 'http://10.50.127.103:8000/api/v1',
      source: 'metro-host',
    });
    expect(
      resolveApiBaseUrl({ isDev: true, metroHostUri: 'exp://my-mac.local:8081', port: 18000 }).url,
    ).toBe('http://my-mac.local:18000/api/v1');
  });
  it('bản phát hành không bao giờ tự suy từ Metro', () => {
    expect(resolveApiBaseUrl({ isDev: false, metroHostUri: '10.0.0.5:8081' }).source).toBe(
      'default',
    );
  });
  it('phân tích host Metro', () => {
    expect(hostFromMetro('[::1]:8081')).toBe('[::1]');
    expect(hostFromMetro(null)).toBeNull();
    expect(hostFromMetro('')).toBeNull();
  });
});
