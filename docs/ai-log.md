# Nhật ký triển khai Ex15

- Khởi tạo DB từ starter trước khi viết tính năng: 3 phòng, 3 lịch. Chụp full row docs/evidence/before.json.
- 6fefd4f: spec/plan v1; 132610e: review và sửa v2 trước code.
- Đã hỏi 4 câu quyết định nghiệp vụ; chưa nhận đáp án tại lúc chốt v2, giả định công khai trong discussion/spec.

## T1
Migration chỉ bổ sung bảng/index maintenance và cột thiếu, không reset bảng cũ. Domain kiểm ngày thực, biên bao gồm hai đầu, trùng đợt cùng phòng, hủy mềm. Thử với lịch active và lịch đã hủy, so toàn bộ trường trước/sau.
- Tự kiểm T1: node --test test/maintenance.test.js pass 5/5. T1 hoàn thành, sang T2.

## T2
- Thêm API tạo/hủy/liệt kê đợt, cảnh báo suy ra trong GET rooms/bookings. Chặn tạo mới/đổi giờ bằng máy chủ trong transaction, trước mọi thay đổi booking.
- Test trên DB legacy gồm 3 lịch active và 1 lịch hủy; thêm ca schema thiếu cancelled_at và restart API cùng file DB.
- Lần đầu 8 pass, 2 bị hủy do helper gọi stop hai lần với process đã bị signal (exitCode vẫn null). Sửa helper stop idempotent; không đổi nghiệp vụ để né kiểm.
- Kiểm lại npm test: 10/10 pass. T2 hoàn thành, sang T3.
- Đã nhận đủ 4 câu trả lời người dùng, khớp quy tắc v2; commit c264f1e ghi xác nhận.

## T3
- Form tạo/hủy đợt chung không vai trò, danh sách thẻ gồm lịch sử đã hủy, số lịch ảnh hưởng, xác nhận hủy.
- Cảnh báo trên thẻ phòng, form đặt và thẻ lịch; giữ lịch cũ, hủy lịch vẫn cần xác nhận. Hash giữ màn hình khi reload; dữ liệu tải lại từ API.
- Nâng Vite từ bản starter lên 7.3.8 và thêm Playwright cho browser, npm install báo 0 vulnerabilities.
- Tự kiểm npm run build: pass, 33 modules. T3 hoàn thành; sang T4 để bấm trình duyệt và chụp dữ liệu demo.

## T4
- npm run prove:data chạy trên chính DB demo đã tạo trước tính năng: IDs 1/2/3, 3→3 dòng, full-row equality, đặt ngày đầu/cuối và đổi giờ đều 409; restart cùng DB giữ đợt và cảnh báo. Lưu before/after/data-proof JSON.
- Browser lần đầu lỗi selector select Phòng của starter; sửa sang role combobox, không đổi nghiệp vụ. Kiểm lại Chrome: 4/4 pass (14.7s), gồm reload, cảnh báo lịch/phòng, đổi giờ bị chặn, tự hủy lịch rồi hủy đợt không hồi sinh, form cũ, lỗi mạng/nút khóa và mobile không tràn.
- Đã chụp và mở ảnh warning-after-reload.png. Bảng verification có >=4 phép thử Trước/Sau/Đạt và đối chiếu đủ AC01–AC09.
- Kiểm cuối npm test 10/10, build pass 33 modules, npm audit 0 vulnerabilities. T4 hoàn thành.

## T5
- README hướng dẫn chạy/kiểm, giới hạn không đăng nhập và quy tắc bảo trì. Repo riêng chỉ chứa ex15; DB/env/node_modules không tracked.
- Chuẩn bị commit kết quả và push remote Ex2 theo yêu cầu người dùng; kiểm SHA sau push.
