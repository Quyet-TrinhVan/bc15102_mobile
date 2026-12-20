# Screen inventory (yêu cầu 32 → triển khai)

| # | Màn hình yêu cầu | Route / thành phần | Trạng thái |
|---|---|---|---|
| 1 | Splash | Splash native (logo) + `BrandSplash` khi khôi phục phiên | Có |
| 2 | Login | `app/(auth)/login.tsx` | Có |
| 3 | Tổng quan | `(tabs)/index` → DashboardScreen | Có |
| 4 | Danh sách vùng trồng | `farms/index` | Có |
| 5 | Chi tiết vùng trồng | `farms/[id]` | Có |
| 6 | Chi tiết lô | `plots/[id]` | Có |
| 7 | Danh sách trạm | `(tabs)/stations` | Có |
| 8 | Chi tiết trạm | `stations/[id]/index` | Có |
| 9 | Cấu hình trạm | `stations/[id]/config` | Có (sửa theo station:write) |
| 10 | Lịch sử phiên bẫy | `stations/[id]/sessions` | Có |
| 11 | Lịch sử bảo trì | `stations/[id]/maintenance`, `maintenance/index` | Có |
| 12 | Chọn ảnh & thời điểm | `(tabs)/detect` | Có |
| 13 | Camera | Camera native của image picker (modal hệ thống) | Có (Simulator: không có camera) |
| 14 | Kết quả & xác minh | `detections/[id]` (+ BoxCanvas) | Có |
| 15 | Lịch sử nhận diện | `detections/index` | Có |
| 16 | Chi tiết kết quả | `detections/[id]` (chế độ chỉ xem khi đã xác minh) | Gộp với #14 |
| 17 | Tổng quan giám sát | `monitoring/index` | Có |
| 18 | Lịch sử quan sát | Khối trong `monitoring/index`, `stations/[id]` | Gộp |
| 19 | Chi tiết phiên bẫy | `monitoring/session/[id]` | Có |
| 20 | Danh sách cảnh báo | `(tabs)/alerts` | Có |
| 21 | Chi tiết cảnh báo | `alerts/[id]` | Có |
| 22 | Xử lý cảnh báo | Khối + bottom sheet trong `alerts/[id]` | Gộp |
| 23 | Danh sách nhật ký | `journals/index` | Có |
| 24 | Chi tiết nhật ký | `journals/[id]` | Có |
| 25 | Tạo/sửa nhật ký | `journals/form` | Có |
| 26 | Danh sách báo cáo | `reports/index` | Có |
| 27 | Tạo báo cáo | `reports/new` | Có |
| 28 | Xem trước báo cáo | `reports/new` (xem trước) + `reports/[id]` | Có |
| 29 | Thông báo | `notifications/index` | Có |
| 30 | Hồ sơ | `settings/account` | Có |
| 31 | Cài đặt | `settings/index` | Có |
| 32 | Menu chức năng | `(tabs)/more` | Có |

Số route file: 31 (+ 2 layout). Bottom sheet/modal: chọn ảnh mẫu, chọn ngày/giờ, đổi trạng thái cảnh báo, AppSelect, overlay phân tích.
