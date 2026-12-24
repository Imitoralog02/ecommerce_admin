# Phạm vi API quản trị NÉORA

Chế độ **API thật** gọi Gateway `/api/v1` bằng phiên ADMIN hiện tại. Chế độ dữ
liệu mẫu vẫn phục vụ bản thiết kế riêng. Không dùng dữ liệu mẫu khi API lỗi.

| Màn hình | Đã nối API thật |
| --- | --- |
| Sản phẩm | Bảng/lưới, tồn/biến thể/số đã giao thật, sắp xếp, xuất CSV, chọn nhiều mở bán/ẩn; tạo nháp/sửa/mở bán, upload ảnh công khai có xác nhận, gallery 1–8 ảnh và thứ tự, lưu trữ/khôi phục. |
| Danh mục | CRUD độc lập, danh mục cha, thứ tự, hiển thị; backend chống vòng lặp và xóa nhóm còn được dùng. |
| Kho | Bảng phân bổ sản phẩm theo các kho thực tế; tìm/lọc sắp hết/hết trên toàn dữ liệu, CSV. Tìm tên/mã hàng/size/màu trên toàn bộ biến thể của kho đang chọn; lọc có hàng giữ/hết khả dụng, phân trang và thống kê từ server; nhập/giảm/chuyển kho có xác nhận và UUID phục hồi, nhật ký. |
| Voucher/flash sale | Tạo, bật/tắt, sửa nháp, lưu trữ; backend từ chối sửa mã đã gắn đơn hoặc sale đã cấp suất. |
| Đơn | Tab đếm, ngày UTC, chọn nhiều xử lý có COD từng dòng, CSV toàn bộ kết quả và phiếu in nội bộ. Tìm mã đơn/người nhận/điện thoại/vận đơn và lọc trạng thái trên toàn bộ dữ liệu; phân trang/thống kê từ server; tạo COD từ báo giá, chi tiết, timeline, biên nhận, vận đơn/ETA và ghi chú. |
| Đổi trả | Chi tiết, ảnh riêng tư, lịch sử, bước xử lý và ghi nhận hoàn tiền/gửi đổi đã thực hiện. |
| Khách hàng | Danh bạ tài khoản đăng ký, gồm người chưa có đơn; tìm tên/email/điện thoại/mã, nhóm và phân trang từ server; thống kê COD/lịch sử đơn. OWNER sửa hồ sơ/ghi chú, khóa/mở, phân hạng và tặng điểm có audit/receipt khôi phục. |
| Nhân viên | OWNER cấp quyền cho tài khoản đăng ký sẵn; OWNER/OPERATIONS/CATALOG/SUPPORT, khóa/thu hồi về khách hàng; bảo vệ chủ quản trị. |
| Nội dung app | Banner có lịch/đích trong app, kho ảnh công khai, thông tin hỗ trợ; app Flutter đọc nội dung thật. |
| Thông báo trong app | Tạo nháp có nhóm nhận, xác nhận gửi vào inbox, chống gửi trùng, hủy nháp, đếm mục đã đọc. Chưa gửi push điện thoại. |
| Đánh giá | Đọc toàn bộ/lọc/trang, PUBLISHED/PENDING/HIDDEN với lý do, trả lời/gỡ trả lời; ảnh quản trị riêng tư. |
| Hỗ trợ | Danh sách ticket, hội thoại, trả lời UUID, trạng thái/ưu tiên, ảnh riêng tư; app có tạo/xem/nhắn ticket và gửi ảnh thật. |
| Báo cáo | API workspace theo khoảng ngày UTC, so sánh kỳ trước, biểu đồ ngày có zero-fill, COD có biên nhận hợp lệ, nguồn đơn, top sản phẩm/ngành hàng/khu vực. Hoàn tiền từ report riêng. |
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
- Tự tích/đổi điểm, phân hạng theo chi tiêu, dự báo rời bỏ và editor outfit. Hạng/điểm quản trị thủ công đã có.
- Telemetry truy cập/funnel, giá vốn, lợi nhuận, đối soát ngân hàng.
- Cổng thanh toán/webhook, hãng vận chuyển, tự hoàn tiền/restock/tạo đơn đổi.
- Chat thời gian thực/AI stylist và SLA hỗ trợ. Ticket hiện tải lại để đọc mới.

## Kiểm chứng và runtime hiện tại

101 ca React/workflow, TypeScript, ESLint và build sản xuất đạt. 32 ca PostgreSQL
đích trên database dùng một lần đạt, không skip: báo cáo/zero-fill/COD, bộ lọc
toàn dữ liệu, kho/giữ, banner/thứ tự, phạm vi quyền và retry điểm đồng thời.

Auth8081/Catalog8082/Order8084/Customer8086 dùng JAR đã kiểm tra; Gateway8080,
Cart8083 và Notification8085 giữ tiến trình cũ. Bảy dịch vụ UP; Auth V8 đã tạo
bảng thành viên sau bản sao lưu kiểm tra được. Quyền/enabled/security_version
các tài khoản được đối chiếu không đổi. Không seed hoặc ghi nghiệp vụ chính.

Admin http://localhost:5173 trả200; các API workspace từ chối truy cập ẩn danh.
Trình duyệt hiện ở màn đăng nhập nên chưa nghiệm thu lại các màn live bằng phiên
OWNER. Kiểm chứng ghi nghiệp vụ dựa vào fixture và database thử nghiệm riêng.
Xem [phạm vi đồng bộ với mẫu](demo-parity.md) để biết các nguồn số liệu chưa có.
