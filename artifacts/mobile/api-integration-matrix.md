# API integration matrix (bằng chứng thật)

Nguồn: `tests/integration/api.integration.test.mjs` (Node, backend test stack thật) + XCUITest (ứng dụng iOS thật gọi backend).
"Mobile E2E" = đã đi qua tầng networking của React Native trên iOS Simulator.

| Nhóm | Endpoint | Integration (Node) | Mobile E2E iOS |
|---|---|---|---|
| Auth | POST /auth/login, GET /auth/me, POST /auth/logout | PASS (đúng/sai mật khẩu, logout → 401) | PASS (test01, test11 khôi phục phiên, đổi tài khoản) |
| Master data | GET /farms, /farms/{id}, /plots, /stations, /stations/{id} | PASS | PASS (test02) |
| Cấu hình trạm | GET/PUT /stations/{id}/configuration | PASS (FARMER 403, TECHNICIAN 200) | Màn hình xem (test02 điều hướng) |
| Phiên bẫy | GET /stations/{id}/trap-sessions | PASS | PASS (test02) |
| Ảnh mẫu | GET /detections/samples | PASS (10 ảnh) | PASS (test03) |
| Ảnh ký | GET /images/{token} | PASS (200; token sửa → 403) | PASS (ảnh hiển thị trong mọi màn hình) |
| Analyze SAMPLE | POST /detections/analyze (multipart, sampleId) | PASS (YOLO26n thật, CPU) | PASS (test03, ngày quá khứ, Chế độ DEMO) |
| Analyze UPLOAD | POST /detections/analyze (multipart file) | PASS (giữ nguyên 970033 bytes) | PASS (test04 thư viện ảnh, giữ nguyên 886314 bytes) |
| Confirm | POST /detections/{id}/confirm | PASS (VERIFIED, ADJUSTED, REJECTED, mismatch 422, sửa box MODEL 422, confidence MANUAL 422, gửi lại → unchanged) | PASS (test03 ADJUSTED: loại box AI + vẽ box thủ công; test04 VERIFIED) |
| Discard | DELETE /detections/{id} | PASS (PENDING 204, VERIFIED 409) | Có nút, chưa chạy E2E |
| Lịch sử | GET /detections, GET /detections/{id} | PASS | Màn hình kết quả (test03/04) |
| Giám sát | GET /monitoring/summary, trend, records, stats | PASS (TEST-HIST-06/07) | PASS (test01 dashboard, test06) |
| Hoạt động | GET /activities | gián tiếp | PASS (dashboard) |
| Cảnh báo | GET /alerts, /alerts/counts, /alerts/{id}; POST acknowledge/assign/status/notes/attachments | PASS (đầy đủ vòng đời, RESOLVED cần note) | PASS (test07: xem, tiếp nhận/ghi chú/đổi trạng thái theo trạng thái hiện có) |
| Nhật ký | GET/POST/PUT /journals, POST attachments | PASS (gồm TRAP_REPLACEMENT, khóa trường) | PASS (test08 tạo nhật ký) |
| Bảo trì | GET/POST /stations/{id}/maintenance, DELETE /maintenance/{id} | PASS (FARMER 403) | PASS (test11 TECHNICIAN tạo) |
| Báo cáo | GET/POST /reports, POST /reports/preview, GET /reports/{id}, GET download | PASS (BOM, Content-Disposition, 401 không token) | PASS (test09 xem trước, tạo, tải CSV, share sheet) |
| Cài đặt | GET /settings | PASS (`demoHistoricalObservations`) | PASS (badge Chế độ DEMO, test03) |
| Thông báo | GET /notifications, unread-count, POST read, read-all | PASS (cô lập theo tài khoản) | PASS (test10) |
| Người dùng | GET /users | gián tiếp | Giao người phụ trách (alert:assign) |
