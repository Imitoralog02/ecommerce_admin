# NÉORA Admin

React 19, TypeScript và Vite. Mở http://localhost:5173 và đăng nhập bằng tài
khoản ADMIN hiện có. Sau đăng nhập, **API thật** dùng dữ liệu cửa hàng; **Dữ liệu
mẫu** giữ bản thiết kế VelaCart riêng trong trình duyệt. Không dùng dữ liệu mẫu
để thay thế kết quả API lỗi.

## Không gian quản trị

- Tổng quan và phân tích: KPI, COD thực thu, so sánh kỳ trước, biểu đồ và báo cáo
  theo ngày UTC; nguồn đơn, sản phẩm/ngành hàng/khu vực và đơn gần đây.
- Đơn hàng: tìm/lọc toàn bộ dữ liệu trước phân trang, tab trạng thái, tạo COD
  từ báo giá server, chi tiết/timeline/ghi chú/biên nhận, xử lý nhiều đơn với
  thông tin riêng từng đơn, CSV và phiếu in nội bộ.
- Sản phẩm: bảng/lưới, ảnh thật, danh mục/giá/biến thể, tồn khả dụng và số đã
  giao; tìm/sắp xếp, mở bán/ẩn nhiều, lưu trữ/khôi phục và thư viện ảnh.
- Kho: bảng phân bổ sản phẩm theo các kho thực tế, tìm/lọc toàn dữ liệu,
  đối soát từng kho, nhập/giảm/chuyển kho có xác nhận, giữ hàng và nhật ký.
- CRM: danh bạ tài khoản đăng ký kể cả chưa mua, nhóm khách, hồ sơ/ghi chú/
  khóa, thống kê COD/lịch sử đơn; phân hạng và điểm tri ân quản trị có lịch sử.
- Danh mục, voucher/flash sale, banner và thông báo trong app, đánh giá/ticket,
  hồ sơ/cấu hình cửa hàng/nhân viên/audit đều có API thật và bố cục theo mẫu.
- Thanh công cụ có Ctrl+K tìm dữ liệu theo quyền, mở bản ghi và tạo nhanh;
  thông báo thật của tài khoản đang đăng nhập.

OWNER toàn quyền; OPERATIONS quản lý đơn/đổi trả/báo cáo; CATALOG quản lý sản
phẩm/kho/nội dung/flash sale; SUPPORT đọc đơn/khách và xử lý hỗ trợ/ưu đãi/thông
báo. Server tiếp tục kiểm tra quyền và hiệu lực phiên cho từng yêu cầu.

## Phạm vi và quy tắc

Giữ **COD, vận chuyển thủ công, thông báo trong app** theo lựa chọn người dùng.
Giao thành công yêu cầu số COD chính xác và mã biên nhận; trạng thái đã giao
không tự có nghĩa đã thu tiền. Phiếu in dùng đóng gói/giao nhận, không phải hóa
đơn điện tử. Điểm tri ân chưa có giá trị tiền hoặc tự đổi ưu đãi.

Chỉ tải nhiều trang khi người quản trị chủ động xuất CSV. Ảnh hỗ trợ/đổi trả
giữ riêng tư. Tạo đơn, điều chỉnh kho và ghi điểm dùng mã yêu cầu chống lặp;
receipt thành viên có thể khôi phục sau đóng/mở hồ sơ. Logout/401 tháo dữ liệu
riêng tư và quay về login; không tự đăng nhập lại bằng thông tin lưu sẵn.

Chi tiết: [phạm vi API](docs/api-coverage.md), [đồng bộ với bản mẫu](docs/demo-parity.md),
[quản lý đổi trả](docs/returns-integration.md). Telemetry thiết bị/lượt truy cập,
funnel, giá vốn/lợi nhuận, cổng tiền/hãng vận chuyển và push điện thoại chưa nối.

## Phát triển và kiểm tra

Chạy npm install khi chuẩn bị môi trường, npm run dev để khởi chạy Vite.
Gateway /api/v1 đi qua cấu hình proxy trong vite.config.ts.

Các lệnh kiểm tra: npm test, npm run lint, npm run build.
Backend ở ../ecommerce_be; API workspace nằm trong Auth/Catalog/Order/Customer.
Auth V8 chỉ thêm bảng thành viên và lịch sử, không chuyển đổi dữ liệu khách cũ.

Đợt nâng cấp này: 101 ca React và 32 ca PostgreSQL tích hợp trên database thử
nghiệm riêng. Kiểm tra ghi dữ liệu dùng fixture; không tạo đơn, nhập kho, cộng
điểm hoặc gửi thông báo vào dữ liệu chính để nghiệm thu.
