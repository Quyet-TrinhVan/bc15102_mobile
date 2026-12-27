# Design System

Nguồn: tokens Web (`bc15102_fe/src/index.css`, `constants.ts`) + bảng màu PO. Mã: `src/theme/tokens.ts`, `src/constants/meta.ts`.

| Token                                          | Giá trị                                                                                                                                                                                                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| primaryDark / primary / primaryMid / secondary | #194C34 / #1D633D (logo Web) / #21653E / #398654                                                                                                                                                                          |
| background / surface                           | #F5F7F4 / #FFFFFF                                                                                                                                                                                                         |
| text / textSecondary / border                  | #22372B / #66756C / #E0E6DF                                                                                                                                                                                               |
| accent (vàng)                                  | #E5BC45                                                                                                                                                                                                                   |
| Severity                                       | NORMAL #16A34A "Bình thường" (ShieldCheck) · WATCH #CA8A04 "Cần theo dõi" (Eye) · CRITICAL #DC2626 "Cảnh báo cao" (Siren). 3 mức từ 27/12/2026; WARNING #EA580C "Cảnh báo" (TriangleAlert) chỉ còn để hiển thị dữ liệu cũ |
| Box                                            | MODEL vàng #F4C542 · MANUAL xanh #38BDF8 · đã loại đỏ nét đứt                                                                                                                                                             |
| Spacing                                        | 2/4/8/12/16/20/24/32                                                                                                                                                                                                      |
| Radius                                         | 8/12/16/20/pill                                                                                                                                                                                                           |
| Touch target                                   | 44pt iOS / 48dp Android (`touch.min`)                                                                                                                                                                                     |
| Font                                           | System (SF Pro/Roboto — hỗ trợ đầy đủ tiếng Việt)                                                                                                                                                                         |

Severity không bao giờ chỉ bằng màu: luôn kèm nhãn và icon (`SeverityBadge`).

## Thành phần (`src/components`)

AppScreen, TabHeader, AppText, AppButton, AppIconButton (badge), AppCard, Badge, SeverityBadge, VerificationBadge,
AlertStatusBadge, DeviceStatusBadge, SectionHeader, InfoRow, Row, Divider, AppTextInput, SearchBar, FilterChips,
AppSelect (bottom sheet), BottomSheet, AppDateTimeField (ngày/giờ VN, dùng cho chọn ngày và DateRange), SignedImage,
LineChart (SVG, tooltip, ngưỡng), LoadingState, ErrorState, EmptyState, InlineError, Skeleton, OfflineBanner,
StaleNotice, PermissionGuard/NoPermission, BrandSplash, UnreachableScreen, RouteError (error boundary).
"ConfirmDialog" dùng `Alert.alert` native (đúng chuẩn iOS/Android). StatCard nằm trong Dashboard/Monitoring.

Icon và splash tạo từ logo sẵn có của Web (`bc15102_fe/public/favicon.svg`) — không tạo thương hiệu mới.
