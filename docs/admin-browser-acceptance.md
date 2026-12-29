# Nghiệm thu trình duyệt admin chỉ dùng API

Phạm vi: dọn nguồn dữ liệu mẫu và giữ phiên, theme, receipt hiện có. Không triển
khai bản build lên admin đang dùng. Nghiệm thu trên Chrome với user-data-dir riêng,
bốn origin loopback cho OWNER, SUPPORT, CUSTOMER và chưa đăng nhập. Backend gồm
7 JAR,5 database PostgreSQL, Redis/Kafka độc lập; không sao chép token hoặc dữ liệu
cửa hàng. Proxy browser chỉ cho đọc nghiệp vụ, chặn mọi mutation ngoài refresh/
logout. Các tài khoản và phân quyền fixture chỉ được seed trong database tạm.

## Các ca đã đạt

| Nhóm | Kết quả |
| --- | --- |
| Dữ liệu local cũ | Seed JSON prototype hỏng và admin_data_mode=demo. Hai key mẫu bị gỡ; bộ theo dõi getItem xác nhận không đọc/deserialize lại. Key không liên quan còn nguyên. |
| Theme/phiên/receipt | Theme dark chuyển sang neora_admin_theme, key theme cũ được gỡ. Session và receipt QA giữ nguyên sau migration và reload trong cùng tab. Kiểm tra bằng audit booleans, không lưu token vào tài liệu. |
| OWNER/API | Sản phẩm fixture có tên riêng từ PostgreSQL hiển thị trên UI. Các trang dashboard, báo cáo, đơn, đổi trả, danh mục, kho, CRM, voucher, nội dung, đánh giá và cài đặt được mở qua UI đọc API thật. Không bấm lưu nghiệp vụ hoặc thay quyền. |
| Rỗng/lỗi/phục hồi | Tìm từ khóa không khớp hiển thị rỗng. Proxy sản phẩm trả503 thì UI báo lỗi/nút thử lại, không fallback mock. Tắt fault và thử lại hiển thị sản phẩm API. Dashboard/COD/đơn/đổi trả không tự tạo số liệu hoặc chứng từ mẫu. |
| Phạm vi CRM/CSV | Mặc định BUSINESS loại khách được đánh dấu QA. ALL hiển thị2 khách, QA hiển thị1. CSV thực tải trong profile QA có2 dòng gồm business+QA và1 dòng chỉ QA, đúng bộ lọc; regression còn kiểm tra từng trang xuất. |
| Tìm kiếm nhanh | Tra cứu qua API tìm được sản phẩm fixture và khách business; không có danh sách mẫu trong palette. |
| Quyền | SUPPORT mở trang hỗ trợ/hồ sơ, không có menu sản phẩm/kho hoặc quản lý nhân viên. CUSTOMER nhận403 từ admin/access và UI báo thiếu quyền. Origin chưa login chỉ hiện form đăng nhập dù đã seed preference demo. |
| Điều hướng sau tạo nhanh | Trên snapshot cuối, từ Thông báo trong app chuyển được sang Banner; từ mã ưu đãi chuyển được sang Flash sale. Form tạo voucher được đóng không lưu. |

## Xác minh nguồn và giới hạn

- Snapshot cuối chạy lại đầy đủ ESLint, TypeScript,3 report guards, **150 React
  tests/21 files,0skip/fail**, build staging/production và development QA.
  136 file runtime/test/tool/config khớp hash với checkout trước publication.
- Các ca trang/rỗng/CSV/503 chạy trước khi có bổ sung gallery/quick navigation.
  Sau cập nhật snapshot đã chạy lại pipeline đầy đủ và native smoke OWNER,
  CUSTOMER/chưa login, hai lỗi quick-navigation và reload; không diễn đạt mọi
  thao tác trình duyệt là được lặp lại trên mỗi snapshot.
- Hệ thống browser DOM connector không khả dụng; thao tác qua Computer Use,
  quan sát accessibility/screenshot. Một lần cửa sổ QA đóng, các helper tạm dừng
  qua lượt chat; chỉ dựng lại QA và cấp phiên fixture mới. SessionStorage theo
  tab: giữ phiên được kiểm tra bằng reload cùng tab, không hứa giữ khi đóng tab.
- Audit SUPPORT đã được quan sát trước restart server QA; file raw giữ lại sau
  restart chứa OWNER/CUSTOMER/chưa login. Không coi thiếu raw của giai đoạn trước
  là lần chạy mới hoặc giả kết quả API. Các quan sát UI được ghi riêng trong bảng.
- Không kiểm thử production, nhà cung cấp bên ngoài, mọi browser/thiết bị hay
  toàn bộ thao tác ghi qua trình duyệt. Kiểm thử sâu API/jsdom của đợt khác xem
  [báo cáo riêng](admin-real-data-audit.md); không cộng số test hai đợt.

## Bảo toàn và dọn dẹp

Baseline chỉ đọc trước/sau xác nhận normal Android app/install/local files và
ví/xu giữ nguyên;68 bảng kinh doanh, Redis cart, tất cả phiên cũ, .env,7 JVM chính/
health và APK frontend không đổi ngoài refresh phiên hợp lệ. Không đăng xuất,
reset mật khẩu, clear storage hoặc reload tab admin thường. Profile QA không
truy cập profile người dùng. Cửa sổ QA đã đóng; server/container/JVM/port fixture
được dọn theo owner, không dùng prune hoặc dừng process chung.

Credential, browser profile, CSV fixture, log và private baseline thuộc runtime
Git-ignored, không được đưa vào commit. Biên bản này mô tả nghiệm thu đã làm;
workflow CI hiện tại chạy lint/types/unit/build, không tự chạy native browser.