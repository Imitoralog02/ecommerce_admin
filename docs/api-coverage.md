# Phạm vi API quản trị NÉORA

Chế độ **API thật** gọi Gateway `/api/v1` bằng phiên ADMIN hiện tại. Chế độ dữ
liệu mẫu vẫn phục vụ bản thiết kế riêng. Không dùng dữ liệu mẫu khi API lỗi.

| Màn hình | Đã nối API thật |
| --- | --- |
| Sản phẩm | Tạo nháp/sửa/mở bán, upload ảnh công khai có xác nhận, gallery 1–8 ảnh và thứ tự, lưu trữ/khôi phục. |
| Danh mục | CRUD độc lập, danh mục cha, thứ tự, hiển thị; backend chống vòng lặp và xóa nhóm còn được dùng. |
| Kho | Kho mặc định/kho bổ sung, khả dụng/đang giữ, nhập/giảm/chuyển kho có xác nhận và UUID phục hồi, nhật ký; biến thể/tổng tồn/cảnh báo giữ nguyên. |
| Voucher/flash sale | Tạo, bật/tắt, sửa nháp, lưu trữ; backend từ chối sửa mã đã gắn đơn hoặc sale đã cấp suất. |
| Đơn | Tạo đơn COD từ báo giá server, chọn khách/sản phẩm/size/màu, giữ nguyên cart khách; phân trang/chi tiết, timeline, COD, vận đơn/ETA và ghi chú. |
| Đổi trả | Chi tiết, ảnh riêng tư, lịch sử, bước xử lý và ghi nhận hoàn tiền/gửi đổi đã thực hiện. |
| Khách hàng | Danh bạ tài khoản đăng ký, gồm người chưa có đơn; tìm tên/email/phân trang; OWNER sửa hồ sơ/ghi chú, khóa/mở. |
| Nhân viên | OWNER cấp quyền cho tài khoản đăng ký sẵn; OWNER/OPERATIONS/CATALOG/SUPPORT, khóa/thu hồi về khách hàng; bảo vệ chủ quản trị. |
| Nội dung app | Banner có lịch/đích trong app, kho ảnh công khai, thông tin hỗ trợ; app Flutter đọc nội dung thật. |
| Thông báo trong app | Tạo nháp có nhóm nhận, xác nhận gửi vào inbox, chống gửi trùng, hủy nháp, đếm mục đã đọc. Chưa gửi push điện thoại. |
| Đánh giá | Đọc toàn bộ/lọc/trang, PUBLISHED/PENDING/HIDDEN với lý do, trả lời/gỡ trả lời; ảnh quản trị riêng tư. |
| Hỗ trợ | Danh sách ticket, hội thoại, trả lời UUID, trạng thái/ưu tiên, ảnh riêng tư; app có tạo/xem/nhắn ticket và gửi ảnh thật. |
| Báo cáo | Tổng quan dữ liệu; thêm report server theo ngày UTC cho biên nhận COD hợp lệ và hoàn tiền đã ghi nhận. |
| Cài đặt | Hồ sơ/hộp thư cá nhân, nhân viên, nhật ký tài khoản/catalog/hỗ trợ. |

Đặc tả backend: `ecommerce_be/docs/admin-platform-api.md`. Response JDBC giữ tên
snake_case; request camelCase; adapter `src/api/adminPlatform.ts` mô tả các DTO.

## Quy tắc quan trọng

- Ảnh catalog yêu cầu đồng ý công khai. Ảnh cá nhân/ticket/đổi trả không tự trở
  thành catalog. Backend chuẩn hóa JPEG; không công khai ảnh đã ẩn. Thư viện sản
  phẩm từ chối ID trùng và ảnh có cùng nội dung, ảnh đầu là cover.
- Danh mục đổi tên cập nhật nhóm sản phẩm/đích banner. Ẩn điều hướng không đồng
  nghĩa tắt bán toàn bộ sản phẩm. Tạo danh mục trước khi gắn sản phẩm mới.
- Lưu trữ sản phẩm/ưu đãi/sale giữ lịch sử. Sản phẩm khôi phục thành nháp; sale
  đã cấp suất và mã từng có đơn cần tạo bản mới nếu đổi điều kiện.
- Nhóm nhận thông báo snapshot khi tạo nháp, được kiểm tra lại trước gửi. Cùng
  campaign gửi nhiều lần chỉ tạo một mục mỗi khách. Đã gửi không thu hồi. Số đã
  đọc là inbox read, không phải push delivered/open.
- Chủ quản trị cấp quyền tài khoản đã đăng ký; không tạo mật khẩu hoặc gửi lời
  mời ngoài app. Thay quyền/khóa tăng phiên và thu hồi refresh. Downstream gọi
  Auth kiểm tra hiệu lực, lỗi Auth trả 503. Menu và nút thao tác được lọc theo scope; server tiếp tục kiểm tra quyền và phiên.
- Modal/form khóa gửi trong lúc lưu. Tạo product/category/banner/voucher/sale,
  kho/chuyển/điều chỉnh kho và đơn quản trị dùng UUID bền theo actor/form. Sau
  mất mạng/tải lại form kiểm tra receipt trước; retry đúng mã/body không tạo trùng.
  Không lưu body/PII/token trong receipt. Backend trả409 nếu đổi body cùng mã.
  Có nút kiểm tra kết quả, không tự tạo mã mới sau mất phản hồi.
- 401 chỉ gỡ phiên khớp request. Đăng xuất/đổi tài khoản tháo cây dữ liệu riêng
  tư, hủy request và thu hồi blob URL. API ảnh ticket/review quản trị dùng Bearer.
- Khoản COD/hoàn được đọc ở hai dịch vụ riêng. Khoản chênh lệch trong kỳ không
  phải lợi nhuận, số đối soát ngân hàng hoặc bằng chứng chuyển tiền tự động.

## Chưa triển khai

- Push FCM/APNs và hẹn giờ gửi; người dùng chọn ưu tiên thông báo trong app.
- Loyalty/hội viên và editor nội dung outfit.
- Telemetry truy cập/funnel, giá vốn, lợi nhuận, đối soát ngân hàng.
- Cổng thanh toán/webhook, hãng vận chuyển, tự hoàn tiền/restock/tạo đơn đổi.
- Chat thời gian thực/AI stylist và SLA hỗ trợ. Ticket hiện tải lại để đọc mới.

## Kiểm chứng và đăng nhập hiện tại

83 kiểm thử React/API/workflow, TypeScript/lint/build đạt sau khi thêm trang
login NÉORA riêng. Khi chưa đăng nhập, App không mount sidebar/workspace, kể cả
khi trình duyệt từng lưu chế độ mẫu. Đăng nhập thành công chọn API thật và trang
tổng quan phù hợp quyền; logout/401 quay về login. Form có hiện/ẩn mật khẩu,
trạng thái chờ/lỗi, gợi ý Caps Lock; bố cục desktop/mobile và sáng/tối. Quên mật
khẩu tiếp tục gọi Auth request/confirm, không lưu secret hoặc tự đăng nhập.

Người dùng đã tự đặt lại mật khẩu OWNER và đăng nhập. Main Android API35 đã đạt
luồng checkout/COD/review/đổi trả/ghi nhận hoàn tiền/hỗ trợ/inbox; OWNER xem ảnh
ticket riêng tư, tạo danh mục ẩn và voucher/flash sale nháp. Đơn COD QA do admin
tạo đã hủy, COD VOID, trả giữ hàng đúng. Dữ liệu cũ được đối chiếu backup và kiểm
tra toàn vẹn, QA đã ẩn. Xem MAIN_ACCEPTANCE_REPORT.md ở dự án Flutter để biết
chi tiết và những thao tác quản trị main còn chưa chạy.

Runtime đang dùng bootRun main8080–8086, admin http://localhost:5173. Catalog
V10/V11, Order V7 đã triển khai trước đó; không migration mới cho trang login.
216 backend/417 Flutter là kết quả suite lịch sử; không chạy lại vì thay đổi
chỉ ở React. SMTP phát triển dùng Mailpit localhost:8025, chưa gửi Gmail thật.
20 ca Auth/OWNER/reset trên DB disposable và11 ca báo cáo Order/Customer đã đạt
ở đợt trước;8 nhóm HTTP E2E môi trường riêng vẫn là bằng chứng riêng.
