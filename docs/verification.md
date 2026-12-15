# Chứng minh không mất dữ liệu — Ex15

Ngày kiểm 15/12/2026, Node 22.18.0, SQLite local. Database demo được tạo bằng starter gốc trước khi triển khai, có 3 phòng và 3 lịch; không xóa/tạo lại DB khi nâng cấp.

## Bốn phép thử bắt buộc và kiểm bổ sung

| Phép thử | Trước | Sau | Đạt? |
|---|---|---|---|
| Đặt mới đúng ngày bảo trì đầu tiên | Phòng Sen bảo trì 14–16/12/2026; 3 lịch, IDs 1/2/3 | POST ngày 14/12 giờ 11–12 trả 409; vẫn 3 dòng, mọi trường bằng snapshot | Đạt — data-proof.json và HTTP test |
| Đổi giờ một lịch trong ngày bảo trì | ID 1 ngày 14/12, 09–10, cancelled_at=null | PATCH 11–12 trả 409; ID 1 vẫn 09–10, cancelled_at=null, không thêm dòng | Đạt — data-proof.json và HTTP test |
| Lịch đã có vẫn còn trong dữ liệu | before.json lưu đầy đủ 3 phòng/3 lịch gốc | after.json bằng toàn bộ before.json; IDs, owner, title, room, date, time, cancelled_at đều bằng nhau | Đạt — assertion deep equality |
| Tải lại trang | Đợt bảo trì và cảnh báo đã tạo | Browser reload lấy lại đợt/cảnh báo từ API; restart server cùng DB vẫn có đợt, lịch và tiếp tục trả 409 | Kiểm browser và restart — xem kết quả chạy bên dưới |
| Đặt ngày cuối và ngày giữa | Khoảng bao gồm 14–16/12 | Ngày 15/12, 16/12 đều 409; không ghi thêm lịch | Đạt — domain/HTTP, data-proof ngày cuối |
| Hủy đợt sau người dùng hủy lịch | Booking tự hủy có timestamp, đợt có hiệu lực | Đợt chỉ thêm cancelled_at; lịch hủy không phục hồi, đặt/đổi giờ mở lại nếu không trùng | Đạt — HTTP test |
| Nâng schema và restart | DB legacy 3 lịch active + 1 lịch hủy; thêm ca schema thiếu cancelled_at | Giữ mọi dòng cũ, không seed lại; restart không nhân đôi; cảnh báo và chặn còn hiệu lực | Đạt — 2 HTTP test riêng |
| Ngoài ngày/phòng khác | Phòng Sen bị khóa theo khoảng ngày | Ngày sát ngoài khoảng và phòng khác đặt được; đợt 1 ngày hợp lệ | Đạt — domain/HTTP |

## Bằng chứng máy đọc được

- [before.json](evidence/before.json): chụp trước khi viết tính năng.
- [after.json](evidence/after.json): chụp cùng file DB sau migration, tạo bảo trì, thử đặt/đổi bị chặn và restart.
- [data-proof.json](evidence/data-proof.json): status thực của API, số dòng 3→3, `everyOriginalFieldEqual=true`, trạng thái sau restart.

## Đối chiếu mọi tiêu chí spec

| Tiêu chí | Cách kiểm | Kết quả |
|---|---|---|
| AC01 — Migration cộng thêm, giữ dữ liệu | Full-row comparison DB demo và legacy có lịch hủy/schema thiếu cột | Pass |
| AC02 — Ngày/lý do/phòng/overlap | Unit + HTTP: ngày 30/02, thiếu/rỗng, đảo khoảng, phòng không tồn tại, overlap ngày biên | Pass: 400/404/409, không ghi thừa |
| AC03 — Chặn đặt ở server | HTTP trực tiếp ngày đầu/giữa/cuối; form trình duyệt mở trước khi tạo đợt | HTTP pass; browser xem kết quả bên dưới |
| AC04 — Chặn đổi trước sửa dữ liệu | PATCH lịch ID1, snapshot trước/sau | Pass 409, không hủy ID1/không thêm dòng |
| AC05 — Giữ lịch và cảnh báo | So DB, GET bookings maintenance lý do/ngày; thẻ lịch có cảnh báo | Dữ liệu/API pass; browser xem bên dưới |
| AC06 — Thẻ phòng và quản lý đợt | Tạo bằng form, số lịch ảnh hưởng, thẻ đợt/phòng, xác nhận hủy | Xem kết quả browser bên dưới |
| AC07 — Hủy mềm không hồi sinh | HTTP hủy đợt lặp 409, ID không có 404, giữ booking hủy, đặt/đổi được mở | Pass |
| AC08 — Persistence/reload | Restart cùng DB, deep equality, browser reload | Restart pass; browser xem bên dưới |
| AC09 — Chức năng cũ và lỗi mạng | HTTP đặt/đổi/hủy; browser Giữ lại/Xác nhận, giả lập lỗi mạng, nút khóa | HTTP pass; browser xem bên dưới |

## Duyệt và sửa

Spec/plan v1 thiếu biên ngày và bằng chứng full-row/restart; v2 bổ sung trước code. Người dùng sau đó trả lời đủ 4 câu, khớp quyết định và đã ghi trong discussion/spec.

T2 lần đầu helper tắt server hai lần khiến hai test bị hủy; sửa stop idempotent và chạy lại 10/10 pass. Browser lần đầu selector getByLabel không chọn được select Phòng của starter; sửa chọn theo role combobox. Không nới điều kiện nghiệp vụ để làm test pass.

Giới hạn: cảnh báo được cập nhật khi tải/mở lại màn hình hoặc bấm Làm mới, không realtime/email. Không có đăng nhập/phân quyền theo đúng đề. Đổi giờ của starter giữ cùng ngày/phòng; không thêm luồng chuyển ngày/phòng ngoài phạm vi.

## Kết quả chạy cuối
- npm test: 10/10 pass (5 domain + 5 HTTP integration).
- PW_CHANNEL=chrome npm run test:ui: 4/4 pass, 14.7 giây, bấm UI và reload thực tế. Vì vậy các hàng browser AC03/05/06/08/09 bên trên đều đạt.
- Ảnh warning-after-reload.png chứng minh lịch Họp nhóm tuần vẫn 09:00–10:00 và có cảnh báo sau reload; mobile.png ghi giao diện 390px và lỗi mạng tiếng Việt.
- npm run prove:data: pass, 3→3 lịch, mọi trường bằng nhau, cùng DB qua restart vẫn chặn 409.
- npm run build: pass, 33 modules. npm audit: 0 vulnerabilities.
