# Gate matrix

| Gate | Nội dung | Trạng thái | Ghi chú |
|---|---|---|---|
| 01 | Requirements & API audit | PASS | docs/API_INVENTORY.md, MOBILE_REQUIREMENTS.md |
| 02 | Project initialization | PASS | Expo SDK 58, TS strict |
| 03 | Design system | PASS | tokens + components |
| 04 | Navigation | PASS | 5 tab, Stack.Protected, E2E |
| 05 | Authentication | PASS | E2E + component + integration |
| 06 | Authorization | PASS | role.permissions; E2E menu theo vai trò; integration 403 |
| 07 | Dashboard | PASS | E2E test01 |
| 08 | Farm/station integration | PASS | E2E test02 |
| 09 | Image input modes | PASS (Simulator) | Ảnh mẫu, thư viện: E2E; camera: quyền/mở/hủy trên Simulator, chụp thật NOT_VERIFIED |
| 10 | Real AI inference | PASS | YOLO26n v3 thật (CPU), E2E + integration |
| 11 | Historical observations | PASS | E2E test03 + TEST-HIST-01..08 |
| 12 | Bounding box verification | PASS | E2E test03 (ADJUSTED) + unit + integration |
| 13 | Monitoring | PASS | E2E test06 + TEST-HIST-06 |
| 14 | Alerts | PASS | E2E test07 + integration vòng đời đầy đủ |
| 15 | Journals/trap sessions | PASS | E2E test08 + integration TRAP_REPLACEMENT |
| 16 | Maintenance | PASS | E2E test11 + integration |
| 17 | Reports | PASS | E2E test09 (CSV + share sheet) |
| 18 | Notifications | PASS | E2E test10 + integration |
| 19 | Cross-client consistency | PARTIAL | Cùng backend/DB/MinIO, kiểm chứng qua DB + API; chưa thao tác Web UI |
| 20 | Unit/component tests | PASS | 80/80 |
| 21 | Real API integration | PASS | 24/24 |
| 22 | iOS Simulator runtime | PASS | XCUITest 11 luồng (xem MOBILE_FINAL_REPORT §30) |
| 23 | iOS native build | PASS | Debug + Release Simulator |
| 24 | Security | PASS | security-evidence |
| 25 | Existing system integrity | PASS | git 0 thay đổi, checksum, dev DB |
| 26 | Android source/config readiness | PASS | cấu hình + hướng dẫn (runtime chưa chạy) |
| 27 | Documentation | PASS | 19 tài liệu |
| 28 | iOS demo readiness | PASS | LOCAL_DEMO_GUIDE (Simulator) |
| 29 | Android runtime | DEFERRED_BY_PROJECT_OWNER | |
| 30 | Physical iPhone | NOT_VERIFIED | Không có thiết bị/ký |
