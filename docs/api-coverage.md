# Phạm vi API quản trị NÉORA

Admin chỉ gọi Gateway `/api/v1` bằng phiên ADMIN hiện tại. Chế độ mẫu và nguồn
mock data đã được gỡ khỏi ứng dụng; API lỗi/rỗng hiển thị đúng trạng thái đó.
localStorage mẫu cũ tự được gỡ khi mở ứng dụng; session và receipt được giữ lại.

Đã kiểm tra 12 màn hình, các tab và 4 scope với backend/database độc lập:
[báo cáo kiểm tra dữ liệu thật](admin-real-data-audit.md).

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
- 401 thử refresh một lần với cùng body/key; form không remount khi rotate.
  Refresh invalid khóa/ẩn workspace để reauth; cùng actor/scope giữ form, khác
  tài khoản/quyền bỏ nội dung cũ. Logout/đổi tài khoản hủy request và thu hồi
  blob URL. Logout gọi server revoke refresh mới nhất; offline có retry queue.
  Access JWT cũ vẫn có TTL, không revoke tức thời toàn thiết bị. Chi tiết ở
  [hợp đồng phiên](admin-session-lifecycle.md). API ảnh riêng tiếp tục Bearer.
- Khoản COD/hoàn được đọc ở hai dịch vụ riêng. Khoản chênh lệch trong kỳ không
  phải lợi nhuận, số đối soát ngân hàng hoặc bằng chứng chuyển tiền tự động.

## Chưa triển khai

- Push FCM/APNs và hẹn giờ gửi; người dùng chọn ưu tiên thông báo trong app.
- Tự tích/đổi điểm, phân hạng theo chi tiêu, dự báo rời bỏ và editor outfit. Hạng/điểm quản trị thủ công đã có.
- Telemetry truy cập/funnel, giá vốn, lợi nhuận, đối soát ngân hàng.
- Cổng thanh toán/webhook, hãng vận chuyển, tự hoàn tiền/restock/tạo đơn đổi.
- Chat thời gian thực/AI stylist và SLA hỗ trợ. Ticket hiện tải lại để đọc mới.

## Phạm vi dữ liệu báo cáo

Dashboard, đơn, khách hàng và đổi trả có bộ chọn Kinh doanh/QA/Tất cả tương ứng
dataScope=BUSINESS|QA|ALL, mặc định giao diện BUSINESS. COD/refund, thống kê,
lịch sử khách hàng, phân trang và CSV dùng cùng scope. Backend report/order/
customer-directory mặc định BUSINESS; returns giữ ALL cho client cũ, giao diện
mới gửi rõ scope. Đánh dấu QA theo ID tài khoản chuyên biệt, không theo tên.
Chi tiết/chứng từ/audit vẫn truy xuất được khi đủ quyền, không xóa tiền/đơn QA.
Xem backend docs/p1-fixes.md và docs/admin-workspace-api.md.

## Kiểm chứng và runtime hiện tại

Đợt gỡ mock data mới nhất chỉ sửa frontend: 144 ca React/18 file, ESLint,
TypeScript và build staging/production đạt qua runner CI local, không skip/fail.
Xác nhận bỏ công tắc mẫu, các màn hình/dữ liệu mẫu, số liệu tự sinh trong biểu
đồ. Kiểm thử cleanup chứng minh giữ phiên đăng nhập, receipt, tùy chọn giao diện
và các khóa không liên quan. Không sửa/gọi backend hoặc khởi động lại dịch vụ
trong đợt này. Các bằng chứng backend/runtime dưới đây thuộc các đợt trước.

Đợt phiên mới:131 React/workflow tests, TypeScript/ESLint/build đạt;37 Auth tests
PostgreSQL cô lập không skip. Smoke main QA CUSTOMER login/refresh/logout và
quyền403 đạt, không thay tài khoản/đơn/kho. Đợt P1 trước đó chạy
Auth36+Order65+Customer62=163 tests, không skip, gồm PostgreSQL thật cô lập cho
reset/rollback/concurrency và phân tách QA. Các đợt catalog/kho/banner trước đó
có bằng chứng riêng; không coi163 là tổng số mọi module backend.

Auth8081/Order8084/Customer8086 đã cập nhật JAR P1 sau backup5 DB restore/verify;
Gateway8080/Catalog8082/Cart8083/Notification8085 giữ tiến trình cũ. Bảy dịch vụ
UP, proxy admin5173 khớp Gateway. Schema Auth9/Catalog11/Order8/Customer9/
Notification5. Hai tài khoản QA chuyên biệt được phân loại ở cả3 DB; dữ liệu
nghiệp vụ cũ nguyên vẹn. Chọn QA/ALL để xem các bản ghi kiểm thử đã giữ lại.

Bốn nhóm quyền nhân viên/chuyển kho/ưu đãi/banner-cấu hình đã nghiệm thu main
trong đợt trước (backend docs/admin-acceptance.md). P1 có controller/React tests,
SQL main aggregate và HTTP anonymous401/CUSTOMER403, không trích phiên OWNER
để kiểm tra lại giao diện report có quyền. Không thực hiện giao dịch thật mới.
Xem [phạm vi đồng bộ với mẫu](demo-parity.md) cho những nguồn số liệu chưa có.
