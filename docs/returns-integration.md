# Quản trị đổi trả và ghi nhận hoàn tiền

Mở **API thật → Đổi trả & Hoàn tiền**, đăng nhập bằng tài khoản ADMIN hiện có.
Đăng nhập tại mục Đơn hàng cũng dùng chung phiên với mục Đổi trả. Hết phiên thì
đăng nhập lại; dữ liệu và ảnh đang mở được gỡ khỏi giao diện khi đăng xuất.

Danh sách lấy từ `GET /admin/returns`, 20 yêu cầu/trang, mới nhất trước. Mở **Xem
yêu cầu** để lấy chi tiết, sản phẩm/phân loại/số lượng, lý do, ghi chú và lịch sử
thật từ `GET /admin/returns/{id}`. Có thể xem thông tin đơn gốc qua API quản trị
đơn. Lỗi có nút thử lại; dữ liệu mẫu không thay thế kết quả API lỗi hoặc rỗng.

Ảnh minh chứng gọi `GET /admin/returns/{id}/images/{imageId}` với Bearer ADMIN.
Giao diện tạo blob URL tạm, phóng to được và thu hồi URL khi đóng/làm mới/đăng
xuất. Không gắn token vào đường dẫn và không đổi quyền ảnh thành công khai.

Các bước được phép:

| Trạng thái hiện tại | Thao tác tiếp |
| --- | --- |
| Chờ duyệt | Duyệt hoặc từ chối, có nội dung xử lý |
| Đã duyệt | Xác nhận hàng đang gửi về |
| Đang gửi hàng về | Xác nhận đã nhận hàng trả |
| Đã nhận hàng trả, phương án đổi | Ghi nhận mã vận đơn hàng đổi |
| Đang giao hàng đổi | Hoàn tất đổi hàng |
| Đã nhận hàng trả, phương án hoàn tiền | Ghi nhận số tiền và mã giao dịch đã hoàn |
| Đã hủy/từ chối/hoàn tiền/hoàn tất | Chỉ xem lịch sử |

Mọi bước gửi `PATCH /admin/returns/{id}/status` sau khi xem lại nội dung trong hộp
xác nhận. Khi ghi nhận hoàn tiền, nhập số nguyên VND lớn hơn 0, không vượt giới
hạn tiền hàng sau ưu đãi do server trả, cùng mã giao dịch và xác nhận đã thực
hiện/đối soát. Phí giao hàng không nằm trong giới hạn này. **Nút ghi nhận không
thực hiện chuyển tiền**. Việc thu hồi/kiểm hàng/giao hàng đổi/điều chỉnh tồn kho
vẫn là nghiệp vụ thủ công, chưa được tích hợp tự động trong màn này.

Khi request lỗi tạm thời, có thể gửi lại cùng nội dung để backend xử lý idempotent.
Nếu server trả 409, phải tải trạng thái mới trước khi cập nhật tiếp. Trong lúc gửi,
chặn bấm lặp và đóng hộp xác nhận. Đổi trả dùng mã yêu cầu riêng; không chuyển đơn
gốc sang hủy hoặc tự đánh dấu thanh toán hoàn tiền.

Hợp đồng backend: `../ecommerce_be/docs/returns-api.md`. Các endpoint đã có trên
Customer/Gateway; lần tích hợp UI này không cần migration hoặc sửa dịch vụ backend.
`npm test`, `npm run lint`, `npm run build` là các kiểm tra của dự án. Các test
giao diện/API dùng fixture và không thay đổi hồ sơ của khách hàng thật.
