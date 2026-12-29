# NÉORA Admin

React 19, TypeScript và Vite. Mở địa chỉ Vite và đăng nhập bằng tài khoản ADMIN
hiện có. Admin chỉ dùng API cửa hàng, không còn chế độ dữ liệu mẫu hoặc kho dữ
liệu giả trong trình duyệt. API trả rỗng/lỗi sẽ hiển thị trạng thái tương ứng.

Lần mở tiếp theo tự gỡ hai khóa mẫu cũ `velacart_admin_state_v1` và
`admin_data_mode`; giữ phiên đăng nhập và mã khôi phục biểu mẫu. Giao diện sáng/
tối cũ được chuyển sang `neora_admin_theme`. Dữ liệu fixture chỉ dùng trong test.

## Môi trường chạy

Dev/staging/production có cấu hình API theo Vite mode, mặc định `/api/v1`.
Build bằng `npm run build:staging` hoặc `npm run build:production`; triển khai
nondev cần HTTPS và reverse proxy/API thực tế. Token được tách theo mode.
Xem [URL API, file local và reverse proxy](docs/environments.md).

## CI

GitHub Actions chạy ESLint, TypeScript, Vitest và build staging/production trên
push/PR/manual. Dùng Node24 và lockfile; test mock API, không dùng phiên hay dữ
liệu cửa hàng. Xem [cách chạy và giới hạn](docs/ci.md). Workflow đã được push và nghiệm thu thành công trên GitHub Actions.
## Phiên đăng nhập

Admin tự rotate refresh token khi access gần hết hạn hoặc API trả401, giữ nguyên
form đang nhập. Refresh không còn hợp lệ thì khóa workspace và yêu cầu login;
cùng tài khoản/cùng quyền tiếp tục form, tài khoản khác bỏ nội dung cũ. Đăng
xuất đóng workspace ngay và gọi API thu hồi refresh; nếu offline có nút thử lại.
Token lưu theo tab, không lưu mật khẩu/body form. Access JWT cũ vẫn theo TTL
backend; logout không thu hồi access tức thời hoặc đăng xuất thiết bị khác.
Xem [hợp đồng phiên và kiểm chứng](docs/admin-session-lifecycle.md).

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
receipt thành viên có thể khôi phục sau đóng/mở hồ sơ. Logout/đổi tài khoản tháo dữ liệu riêng tư;401 thử refresh một lần,
reauth cùng actor/quyền giữ form trong tab, không lưu mật khẩu để tự login.

Chi tiết: [phạm vi API](docs/api-coverage.md), [đồng bộ với bản mẫu](docs/demo-parity.md),
[quản lý đổi trả](docs/returns-integration.md). Telemetry thiết bị/lượt truy cập,
funnel, giá vốn/lợi nhuận, cổng tiền/hãng vận chuyển và push điện thoại chưa nối.

## Phát triển và kiểm tra

Chạy npm install khi chuẩn bị môi trường, npm run dev để khởi chạy Vite.
Gateway /api/v1 đi qua cấu hình proxy trong vite.config.ts.

Các lệnh kiểm tra: npm test, npm run lint, npm run build.
Backend ở ../ecommerce_be; API workspace nằm trong Auth/Catalog/Order/Customer.
Auth V8 chỉ thêm bảng thành viên và lịch sử, không chuyển đổi dữ liệu khách cũ.

Đợt gỡ mock data: 144 ca React trong18 file, ESLint, TypeScript và build staging/
production qua runner CI local đều đạt, không skip/fail. Dữ liệu giả chỉ có ở
fixture kiểm thử và không được đóng gói vào ứng dụng. Kiểm thử dùng fetch mock
và storage jsdom riêng, không gọi API hay thay đổi dữ liệu cửa hàng.

Đợt kiểm tra dữ liệu thật: 150 kiểm thử frontend, 325 kiểm thử backend và 8 ca
React gọi HTTP thật đạt. Đã kiểm tra 12 màn hình và đủ 4 vai trò trên stack
database độc lập. Xem [kết quả, các lỗi đã sửa và giới hạn](docs/admin-real-data-audit.md).

Nghiệm thu trình duyệt QA sau dọn mock: [biên bản](docs/admin-browser-acceptance.md).
