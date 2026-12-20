# Quyết định kiến trúc (Mobile)

| #        | Quyết định                                                                 | Lý do                                                                                    | Trạng thái                       |
| -------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------- |
| M-ADR-01 | Expo SDK 58 (stable mới nhất), RN 0.88, React 19.3                         | Phiên bản ổn định hiện hành (`npm view expo dist-tags`: latest 58.1.4)                   | ACCEPTED                         |
| M-ADR-02 | StyleSheet + design tokens thay NativeWind                                 | Ít phụ thuộc build (Babel/Tailwind), ổn định cho demo                                    | ACCEPTED                         |
| M-ADR-03 | Biểu đồ SVG tự viết (react-native-svg)                                     | Không WebView, không native dep nặng; ngắt đường tại null                                | ACCEPTED                         |
| M-ADR-04 | Camera qua `expo-image-picker` (không expo-camera)                         | Đủ UX chụp/chụp lại; ít quyền, ít native code                                            | ACCEPTED                         |
| M-ADR-05 | Giờ VN = UTC+7 cố định trong `utils/date.ts`; picker dùng `timeZoneName`   | Xác định, kiểm thử được, không phụ thuộc Intl/múi giờ máy                                | ACCEPTED                         |
| M-ADR-06 | Mặc định không gửi `capturedAt` ("Lúc gửi ảnh")                            | Tránh timestamp cũ khi màn hình mở lâu; giữ ngữ nghĩa UPLOAD_TIME, retry an toàn         | ACCEPTED                         |
| M-ADR-07 | Query key tiền tố accountId + `queryClient.clear()` khi đổi tài khoản      | Cô lập cache hai lớp                                                                     | ACCEPTED                         |
| M-ADR-08 | Tải CSV bằng `fetch` + header Bearer, ghi bytes bằng `File.write`          | Kiểm soát status/Content-Disposition/BOM; token không vào URL                            | ACCEPTED                         |
| M-ADR-09 | Build native qua bản sao đường dẫn ASCII (`scripts/ios-native.sh`)         | CocoaPods/Ruby lỗi encoding với đường dẫn "Đối tác"; không sửa node_modules              | ACCEPTED (workaround môi trường) |
| M-ADR-10 | E2E iOS bằng XCUITest (target thêm vào project sinh ra bằng gem xcodeproj) | Maestro không có sẵn và việc cài đặt bị chặn trong phiên làm việc; XCUITest đi kèm Xcode | ACCEPTED                         |
| M-ADR-11 | Vẽ/chọn box bằng responder props của View, không PanResponder/reanimated   | Đơn giản, đúng quy tắc React Compiler (ref chỉ trong event handler)                      | ACCEPTED                         |
| M-ADR-12 | Mobile không CRUD vùng/lô/trạm và không sửa ngưỡng                         | Theo yêu cầu: quản trị master data phức tạp dùng Web                                     | ACCEPTED                         |
