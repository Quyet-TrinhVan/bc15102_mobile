# Known issues

| # | Mức | Mô tả | Trạng thái |
|---|---|---|---|
| KI-01 | Đã sửa | `fetch` + FormData với URI tệp của image picker thất bại trên iOS (RN 0.88) → "Không kết nối được máy chủ". Phát hiện qua XCUITest; sửa bằng upload multipart native (`File.upload` của expo-file-system) cho analyze/đính kèm. | FIXED, xác minh test04 |
| KI-02 | Đã sửa | Vẽ khung thủ công bị ScrollView chiếm cử chỉ kéo. Sửa: khóa cuộn khi ở chế độ vẽ. | FIXED, xác minh test03 |
| KI-03 | Đã sửa | Nhãn "Số phiên bẫy" hiển thị `sessionTotal` (thực chất là tổng số rầy cao nhất mỗi phiên). | FIXED |
| KI-04 | Thấp | Đính kèm ảnh cảnh báo/nhật ký dùng đường upload native mới — đã kiểm thử qua integration (Node) nhưng chưa có bước E2E iOS riêng cho đính kèm. | NOT_VERIFIED (E2E) |
| KI-05 | Thấp | Chụp ảnh thật bằng camera chưa kiểm chứng (Simulator không có khung hình camera). | NOT_VERIFIED |
| KI-06 | Thấp | 24 cảnh báo `npm audit` mức moderate ở tooling (jest/glob/minimatch) và `css-what` (qua react-native-svg); không có high/critical; không áp dụng `--force` vì phá căn chỉnh SDK. | ACCEPTED |
| KI-07 | Thấp | Bộ XCUITest phụ thuộc trạng thái dữ liệu (cảnh báo đã xử lý, ảnh trùng 409) và chạm khi chuyển cảnh; đã thêm chờ/thử lại, xoay vòng ảnh, chọn trạng thái hợp lệ. Test07 chậm (~40 phút) do vòng chờ nhập liệu. Lượt đầy đủ cuối 9/11, 2 luồng PASS khi chạy lại. | OPEN (độ ổn định test) |
| KI-10 | Thông tin | Backend: cùng ảnh không dùng lại được trong cùng ngày lịch sử đã có phiên DEMO (409) dù khác giờ. Mobile hiển thị lỗi backend đúng. | INFO (hợp đồng backend) |
| KI-08 | Môi trường | Đường dẫn Unicode làm CocoaPods lỗi; build qua bản sao ASCII. | WORKAROUND |
| KI-09 | Backend (không sửa) | Test stack mặc định `AI_ENABLED=false`; đã tạo lại container test với AI bật để kiểm thử (không đổi mã/volume). | INFO |
