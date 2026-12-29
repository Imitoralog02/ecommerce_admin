# Đồng bộ màn hình thật với thiết kế dữ liệu mẫu

Bản mẫu chỉ còn là tham chiếu thiết kế trong tài liệu này. Mã màn hình mẫu,
mockData và công tắc nguồn dữ liệu đã bị gỡ; admin hiện chỉ dùng API thật.

Mục tiêu: chuyển bố cục và các thao tác trong bản mẫu sang API thật, giữ NÉORA,
phân quyền hiện có và dữ liệu cửa hàng. Người dùng đã chọn tiếp tục COD, vận
chuyển thủ công và thông báo trong app; không tích hợp cổng tiền/nhà vận chuyển.

| Màn hình | Phần cần đồng bộ |
| --- | --- |
| Tổng quan | KPI có so sánh kỳ trước, biểu đồ, cơ cấu nguồn đơn, đơn gần đây, sản phẩm bán chạy, việc cần xử lý, khoảng ngày và xuất dữ liệu. |
| Đơn | Tab có số lượng, sản phẩm/thanh toán/vận chuyển trong từng dòng, chọn nhiều, cập nhật có xác nhận và kết quả từng đơn, CSV, phiếu in và chi tiết đầy đủ. |
| Sản phẩm | Ảnh thật, tồn và số biến thể thật, bảng/lưới, sắp xếp, lọc tồn/trạng thái, chọn nhiều và thay đổi xuất bản, CSV. |
| Danh mục | Cây/phân cấp, số sản phẩm, hiển thị, thứ tự và biểu mẫu chỉnh sửa. |
| Kho | Tổng tồn và từng kho động, bảng phân bổ theo sản phẩm, cảnh báo thấp/hết, nhật ký, nhập/giảm/chuyển với xác nhận, CSV. |
| Khách | Tìm kiếm/tab, thống kê đơn/chi tiêu, hồ sơ/liên hệ/lịch sử mua, ghi chú, khóa/mở; hạng và điểm quản trị được lưu có lịch sử. |
| Khuyến mãi | Tab voucher/flash sale, trạng thái, thống kê, tiến độ lượt dùng, tìm kiếm, biểu mẫu và xuất CSV. |
| Nội dung app | Danh sách banner có xem trước điện thoại, bật/tắt/thứ tự, soạn/xem trước thông báo, nhóm nhận, lịch sử gửi/đọc. |
| Đánh giá & CSKH | Thống kê/tab/bộ lọc, đánh giá có sao và ảnh, hội thoại dạng tin nhắn, biểu mẫu trả lời và cập nhật. |
| Phân tích | Khoảng ngày, so sánh, biểu đồ cơ cấu/nhóm hàng/khu vực từ dữ liệu có nguồn, xuất báo cáo. |
| Cài đặt | Các nhóm cấu hình, hồ sơ/cửa hàng/ngưỡng kho, nhân viên, hộp thư và audit; chỉ các cấu hình thực sự được backend dùng. |
| Thanh công cụ | Tìm kiếm Ctrl+K, điều hướng theo quyền, thông báo thật, thao tác nhanh và khoảng ngày báo cáo. |

Nguyên tắc dữ liệu: không đưa số mẫu sang live, không suy ra thanh toán từ đã
giao, không đặt tên “hóa đơn điện tử” cho phiếu nội bộ. CSV lấy đúng phạm vi đã
chọn; chỉ tải nhiều trang khi người quản trị chủ động xuất. Các dữ liệu thiết
bị/lượt truy cập chưa được thu thập phải thể hiện đúng tình trạng, không sinh
ngẫu nhiên. Điểm tri ân quản trị không tự mang giá trị tiền hoặc quyền giảm giá.

## Đã thực hiện

- Tổng quan/phân tích: API tổng hợp theo khoảng ngày UTC, kỳ trước cùng số ngày,
  chuỗi ngày có cả ngày không phát sinh, COD có biên nhận hợp lệ, đơn gần đây,
  nguồn khách tự đặt/quản trị tạo, top sản phẩm, ngành hàng và khu vực nhận hàng.
- Đơn: tab đếm từ server, lọc ngày/trạng thái/từ khóa, chọn nhiều, xử lý theo
  bước hợp lệ, thông tin giao/COD riêng từng dòng, kết quả riêng và retry dòng
  lỗi; xuất toàn bộ kết quả đã lọc, xem trước/in phiếu đóng gói và giao nhận.
- Sản phẩm/kho: bảng/lưới, ảnh có fallback, tồn/giữ/biến thể thật, số đã giao
  từ Order, sắp xếp, xuất CSV, mở bán/ẩn nhiều sản phẩm; bảng phân bổ theo các
  kho thực tế và tìm kiếm/lọc trước phân trang. Nghiệp vụ kho cũ được giữ lại.
- Khách: danh bạ độc lập với đơn, tìm tên/email/điện thoại/mã trên toàn dữ liệu,
  nhóm mới/VIP/hoạt động/khóa; thống kê đơn/tiền COD, lịch sử mua, hạng thủ công,
  tặng 200 điểm có audit/receipt khôi phục. OWNER được ghi thông tin thành viên.
- Danh mục: cây có thu/mở, tìm kiếm, chỉ số, CSV, drawer sửa và CRUD thật.
- Khuyến mãi: tab voucher/flash sale, KPI/trạng thái/lịch, tìm voucher, tiến độ
  lượt dùng, CSV, ảnh và hạn mức các sản phẩm sale, giữ các ràng buộc chỉnh sửa.
- Nội dung: banner xem trước điện thoại, bật/tắt riêng, đổi thứ tự nguyên tử và
  từ chối danh sách cũ; soạn thông báo có xem trước, chọn khách từ danh bạ và
  xác nhận lưu nháp/gửi. Tất cả thông báo khách tiếp tục vào hộp thư trong app.
- Đánh giá/hỗ trợ: KPI toàn bộ kết quả, lọc số sao/ưu tiên/trạng thái và từ khóa
  từ server, hiển thị sao, ảnh riêng tư, drawer kiểm duyệt và hội thoại tin nhắn.
- Cài đặt/thanh công cụ: nhóm hồ sơ/cửa hàng/COD-vận chuyển/nhân viên/hộp thư;
  Ctrl+K tìm theo quyền, mở bản ghi thật, tạo nhanh, chọn kỳ báo cáo và hộp thư.

## Khác biệt có chủ đích so với số liệu mẫu

Không có số lượt mở app, thiết bị/phiên bản app từng khách, tỷ lệ chuyển đổi,
đánh giá App Store, giá vốn/lợi nhuận hoặc số đối soát ngân hàng vì chưa thu thập
nguồn tương ứng. Hạng/điểm là phân loại quản trị, không có tự tích/đổi điểm hay
thuật toán dự báo rời bỏ. Khu vực là phần cuối địa chỉ nhập, chưa chuẩn hóa tỉnh.
Quota flash sale là hạn mức chương trình, không được gọi là lượng đã bán.
Người dùng đã chọn COD, vận chuyển thủ công và thông báo trong app nên các cổng
tiền/hãng giao hàng/FCM/APNs không được nối. Không thêm công tắc không có tác dụng.

CSV nhiều trang có kiểm tra biến động số lượng/trùng ID; không phải snapshot
kế toán nguyên tử giữa các dịch vụ. Báo cáo COD và hoàn tiền dùng các nguồn riêng.
