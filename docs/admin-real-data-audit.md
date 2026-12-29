# Kiểm tra admin với backend thật

Ngày kiểm tra: 30/12/2026 (UTC+7). Kết quả áp dụng cho mã nguồn và runtime
local tại thời điểm kiểm tra; không phải xác nhận đã triển khai production.

## Cách kiểm tra

- Rà soát toàn bộ route admin, adapter API, quyền, bộ lọc và nguồn dữ liệu.
  Không còn import `mockData`, `dataMode` hoặc số liệu ngẫu nhiên trong `src`.
- Kiểm thử backend/Checkstyle và đóng gói đủ 7 dịch vụ bằng CI riêng.
- Chạy 7 JAR vừa build trên cổng 18080–18086 với PostgreSQL/Redis/Kafka tạm,
  chỉ bind loopback. Tắt seed catalog, tồn kho, voucher và flash sale; tạo dữ
  liệu kiểm thử qua API và lưu thật vào PostgreSQL. Không dùng database/.env
  của cửa hàng, không thay response API bằng mock.
- Render `App` React thật trong jsdom, dùng `fetch` HTTP thật đến gateway thử
  nghiệm. Kiểm tra 12 màn hình, các tab, form sản phẩm, chi tiết đơn/đổi trả,
  tìm kiếm toàn cục, tạo nhanh và quyền OWNER/OPERATIONS/CATALOG/SUPPORT.
  Chỉ theo dõi request để bắt lỗi; không dựng response dữ liệu trong lượt này.
- Kiểm tra trực quan trên Chrome xác nhận phiên OWNER và danh sách sản phẩm
  từ runtime chính. Trình duyệt không có connector DOM; lượt tự động bao phủ
  toàn bộ màn hình là kiểm thử React/jsdom, không phải E2E trình duyệt đầy đủ.

## Kết quả theo màn hình

| Màn hình | Đã kiểm tra với API và database thật |
| --- | --- |
| Bảng điều khiển | Báo cáo workspace, KPI, biểu đồ, COD và hoàn tiền theo ngày; đối chiếu đơn COD 180.000đ và hoàn ghi nhận 90.000đ. |
| Báo cáo & phân tích | Tải báo cáo chuyên sâu, nguồn đơn, sản phẩm và các endpoint tài chính/hoàn tiền. |
| Đơn hàng | Báo giá có voucher, tạo COD từ admin, chống tạo trùng, giữ hàng/xác nhận tồn, processing → shipped → delivered, vận đơn, biên nhận COD và timeline. UI mở chi tiết và đọc lại chứng từ. |
| Sản phẩm & biến thể | Tạo danh mục/nháp, chặn mở bán thiếu điều kiện, tạo biến thể, upload ảnh thật, lưu gallery, mở bán; form React sửa rồi đọc lại giá trị đã lưu từ API. |
| Đổi trả & hoàn tiền | Khách tạo yêu cầu từ đơn đã giao; duyệt, đang hoàn, nhận hàng, ghi nhận hoàn đúng hạn mức; UI đọc chi tiết, lịch sử và mã tham chiếu. |
| Danh mục | API tạo danh mục và màn hình đọc lại danh mục đã lưu. Các trường/chuyển đổi form có kiểm thử frontend riêng. |
| Kho hàng | Tạo kho, nhập/điều chỉnh tồn, retry không cộng trùng, chuyển kho, đối chiếu khả dụng; UI cả ba chế độ phân bổ/đối soát/biến thể và lịch sử. |
| Khách hàng & CRM | Sửa hồ sơ/ghi chú, cộng điểm và hạng VIP có lịch sử; danh bạ, thống kê đơn/COD và quyền xem/sửa. CSV giữ phạm vi BUSINESS/QA/ALL qua mọi trang bằng kiểm thử hồi quy. |
| Voucher & flash sale | Tạo/bật voucher, áp dụng giá báo đơn; tạo flash sale với giá/quota, bật/tắt và đọc lại các tab. |
| Nội dung & thông báo | Lưu/public banner và cấu hình hỗ trợ; upload ảnh; tạo/gửi chiến dịch chỉ tới tài khoản kiểm thử, nhận inbox và đánh dấu đọc. UI đủ 4 tab. |
| Đánh giá & CSKH | Khách đã mua tạo review; admin kiểm duyệt/phản hồi. Tạo ticket, nhắn tin và đổi ưu tiên/trạng thái; đọc lại review và ticket trên UI. |
| Cài đặt & phân quyền | Lưu/đọc hồ sơ, cấu hình cửa hàng, COD/vận chuyển thủ công, nhân viên, audit và inbox. Kiểm tra menu/màn được phép cho đủ 4 scope; API từ chối CUSTOMER hoặc SUPPORT ghi sản phẩm/cấp quyền. |

Tìm kiếm toàn bộ dữ liệu được kiểm tra thêm bằng phân trang `size=1`: xác nhận
bản ghi không xuất hiện ở trang đầu, rồi tìm lại được trên trang đầu của kết
quả lọc. Áp dụng cho đơn hàng (vận đơn + trạng thái), tồn biến thể từng kho,
ma trận phân bổ sản phẩm và danh bạ khách hàng. Tổng số và summary được kiểm
tra theo kết quả lọc, không theo trang đang hiển thị.

## Lỗi đã sửa trong lượt kiểm tra

1. CSV khách hàng thiếu `dataScope`: nay giữ phạm vi đang chọn cho mọi trang xuất.
2. Ảnh sản phẩm bị giữ trạng thái lỗi sau khi đổi URL: nay thử tải lại ảnh mới.
3. Lưu thư viện ảnh chưa cập nhật ảnh chính ngoài danh sách: nay tải lại dữ liệu
   sản phẩm sau khi backend xác nhận lưu gallery thành công.
4. Sau điều hướng “Tạo nhanh”, tab Khuyến mãi/Nội dung app bị giữ ở đích cũ:
   nay bỏ đích tạm khi người dùng chủ động chuyển tab. Kiểm thử tái hiện cả hai
   trường hợp đã thất bại trước sửa và đạt sau sửa.

Kiểm thử hồi quy được lưu tại `tests/ReportScope.test.tsx`,
`tests/ProductImage.test.tsx`, `tests/CatalogGallery.test.tsx` và
`tests/QuickNavigation.test.tsx`.

## Phạm vi và giới hạn

- Giữ COD, vận chuyển thủ công và thông báo trong app theo lựa chọn của chủ
  cửa hàng. Hoàn tiền là **ghi nhận giao dịch đã thực hiện**, không chuyển tiền.
- Không tạo/sửa đơn, tồn kho, khách hàng, quyền hoặc gửi thông báo trên dữ liệu
  cửa hàng. Các thao tác ghi đều chạy trong stack tạm. Runtime chính được đọc
  health: cả 7 dịch vụ UP, PID các cổng 5173/8080–8086 giữ nguyên.
- Ảnh `assets/...` đóng gói riêng trong Flutter không tự có bản web trong admin;
  giao diện dùng ô ảnh dự phòng. Ảnh công khai từ catalog hoặc HTTP(S) được hỗ
  trợ; upload/gallery đã được kiểm tra. Không tự thay bằng ảnh mẫu khác.
- Chưa kiểm tra trên production, mọi trình duyệt/thiết bị hoặc nhà cung cấp
  thanh toán/vận chuyển bên ngoài. Không có tích hợp ngoài nào được bật thêm.

Log, cấu hình và bằng chứng kiểm thử tích hợp nằm trong thư mục bỏ qua Git
`.admin-audit.local`; các file chứa phiên fixture đã được xóa sau khi dừng stack.
Đã xác nhận không còn listener/container của lượt audit; không chia sẻ log riêng.
CI frontend tiêu chuẩn chạy bằng `node tools/ci.mjs`; backend chạy bằng
`node scripts/ci/backend.mjs` trong repository backend riêng.

Kết quả cuối: frontend **150 kiểm thử / 21 file**, ESLint, TypeScript, 3 guard
report và build staging/production đạt; backend **325 kiểm thử / 74 suite**,
Checkstyle và 7 JAR đạt. Cả hai bộ không skip/fail. Bộ React gọi HTTP thật riêng
**8/8 ca đạt**; kiểm tra tìm kiếm xuyên trang cho cả 4 danh sách cũng đạt.
