# Sơ đồ điều hướng

```
(auth)/login                      ← khi chưa đăng nhập (Stack.Protected)
(tabs)                            ← khi đã đăng nhập
 ├─ index        Tổng quan        → /notifications, /detect, /monitoring, /stations/[id], /alerts/[id]
 ├─ stations     Trạm             → /stations/[id]
 ├─ detect       Nhận diện (giữa, nút tròn nổi) → /detections/[id], /detections
 ├─ alerts       Cảnh báo (badge số mở) → /alerts/[id]
 └─ more         Khác (theo quyền)
/farms → /farms/[id] → /plots/[id]
/stations/[id] → /stations/[id]/config · /stations/[id]/sessions → /monitoring/session/[id] · /stations/[id]/maintenance
/detections (lịch sử, ?stationId&verification=PENDING) → /detections/[id] (kết quả + xác minh)
/monitoring (?stationId&farmId) → /monitoring/session/[id]
/alerts/[id] → /journals/form?alertId · /detections/[id]
/journals → /journals/[id] → /journals/form?id
/maintenance (chọn trạm) · /maintenance/new
/reports → /reports/new · /reports/[id]
/notifications (link backend → route mobile qua utils/links.ts)
/settings · /settings/account
```

- Mọi route ngoài tabs khai báo trong `Stack.Protected guard={signedIn}` (app/_layout.tsx).
- Vuốt quay lại iOS và nút Back Android do native-stack xử lý. Bàn phím: `KeyboardAvoidingView` trong form.
- Menu "Khác": mục xem cho mọi tài khoản; "Ghi nhật ký mới" (journal:write), "Ghi nhận bảo trì" (maintenance:write),
  "Tạo báo cáo CSV" (report:export) hiển thị theo quyền backend.
- Màn hình (32 yêu cầu → 31 route + sheet/modal): chi tiết trong `artifacts/mobile/screen-inventory.md`.
