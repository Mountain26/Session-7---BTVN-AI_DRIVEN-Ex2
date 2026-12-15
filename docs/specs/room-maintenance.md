# Spec v2 — Bảo trì phòng khi đã có lịch

## Phạm vi
Bản sao starter-booking-app trong ex15/app, giữ nguyên database đã được tạo trước triển khai với 3 lịch. Không làm đăng nhập hay phân quyền; ai dùng demo cũng mở được mục Bảo trì phòng. Không dịch vụ trả phí, email hay API key.

## Hỏi đáp và quyết định
Đã gửi người dùng 4 câu ở docs/discussion.md. Chưa nhận trả lời lúc viết v2; các quyết định dưới đây là giả định công khai của agent để triển khai, không ghi thành người dùng đã duyệt.
1. Tính cả ngày bắt đầu và kết thúc, toàn ngày theo lịch Việt Nam. Một ngày start=end hợp lệ. Dùng YYYY-MM-DD, không lệ thuộc UTC khi so ngày.
2. Lịch đặt cũ giữ nguyên toàn bộ trường và id, không tự hủy/di chuyển. Đánh dấu bị ảnh hưởng trong API/giao diện bằng tra cứu đợt đang hiệu lực; người đặt được tự hủy có xác nhận.
3. Thông báo bằng cảnh báo nổi trên thẻ lịch của tôi và lịch bảo trì trên thẻ phòng; hiển thị lý do, khoảng ngày và hướng xử lý. Tải lại/mở lại màn hình hoặc bấm Làm mới để lấy trạng thái mới; không gửi email hay realtime.
4. Hủy đợt ghi cancelled_at, không xóa dòng. Từ đó cho đặt/đổi lại nếu không còn đợt khác và vẫn qua kiểm trùng phòng. Không khôi phục lịch người dùng đã hủy.
5. Đợt cùng phòng trùng bất cứ ngày nào bị chặn 409; phòng khác hoặc hai khoảng không chung ngày được phép. Hủy rồi được tạo lại. Không chỉnh sửa đợt: hủy rồi tạo mới để giữ lịch sử.
6. Cho phép nhập ngày quá khứ để xử lý dữ liệu starter cố định và tái hiện bài tập; không tự hủy lịch đã diễn ra.

## Tiêu chí nghiệm thu
- AC01: Migration chỉ CREATE TABLE/INDEX IF NOT EXISTS và ALTER bổ sung cột thiếu; không DROP/DELETE/REPLACE, không tạo lại rooms/bookings. Cùng file DB cũ tiếp tục chạy. Kiểm toàn bộ trường của mọi dòng cũ gồm lịch hủy, id/room/owner/title/date/time/cancelled_at.
- AC02: Tạo đợt với phòng tồn tại, ngày ISO thực, start<=end, lý do trim 1–200 ký tự. Sai 400, phòng không có 404, overlap 409. Không có dòng mới khi lỗi. Tạo trả 201 và số lịch còn hiệu lực bị ảnh hưởng.
- AC03: POST đặt mới đúng ngày đầu, ngày cuối và giữa khoảng bảo trì bị chặn 409 ở server, kể cả gọi API trực tiếp hoặc form cũ chưa cập nhật. Không thêm/sửa lịch; trước/sau nguyên vẹn. Ngày sát ngoài khoảng hoặc phòng khác vẫn đặt được nếu không trùng.
- AC04: PATCH đổi giờ lịch nằm trong ngày bảo trì bị chặn 409 trước khi hủy mềm dòng cũ/thêm dòng mới. Giữ nguyên dòng cũ và tổng số dòng. API starter chỉ đổi giờ trên cùng ngày/phòng; không tự thêm chức năng chuyển ngày/phòng.
- AC05: Tạo/hủy bảo trì không sửa bất cứ dòng booking cũ nào. Lịch bị ảnh hưởng vẫn xuất hiện và vẫn giữ chỗ; API trả maintenance chứa lý do/ngày. Thẻ Lịch của tôi hiện cảnh báo rõ không thể dùng phòng, có thể hủy hoặc liên hệ sắp xếp phòng khác.
- AC06: Thẻ phòng liệt kê đợt hiệu lực và lý do, ghi rõ ngày đầu/cuối đều tính. Có form tạo, số lịch bị ảnh hưởng, danh sách đợt bằng thẻ và hủy có xác nhận. UI Việt, ngày dạng Thứ Hai, 14/12, nút chính #b3121b bo 8px.
- AC07: Hủy đợt chỉ ghi cancelled_at; hủy lặp 409, không tìm thấy 404. Cảnh báo biến mất sau refresh; đặt/đổi giờ được mở lại nhưng vẫn kiểm trùng. Booking người dùng đã hủy không được khôi phục; dữ liệu hủy vẫn còn DB. Lịch sử đợt đã hủy còn hiển thị.
- AC08: Reload trình duyệt và restart server cùng DB giữ đợt/lịch/cảnh báo và tiếp tục chặn; migration chạy nhiều lần không nhân đôi dữ liệu. Phải có bằng chứng snapshot trước/sau, không chỉ đếm tổng dòng.
- AC09: Đặt/hủy/đổi giờ ngoài bảo trì vẫn hoạt động; hủy lịch vẫn hỏi xác nhận. Form báo lỗi mạng/HTTP tiếng Việt, khóa nút lúc lưu; không cần tài khoản hay vai trò.

## API và lưu trữ
room_maintenances(id,room_id,start_date,end_date,reason,created_at,cancelled_at), index phòng/ngày.
GET /api/maintenances: cả đợt hiệu lực và đã hủy, kèm tên phòng và số lịch bị ảnh hưởng hiện tại.
POST /api/maintenances {roomId,startDate,endDate,reason}; PATCH /api/maintenances/:id/cancel.
GET /api/rooms thêm maintenances hiệu lực; GET /api/bookings thêm maintenance hoặc null, không đổi dữ liệu đã lưu.
API lỗi JSON trả 400, lỗi bất ngờ 500 tiếng Việt. Server xử lý synchronous SQLite trong transaction khi tạo đợt/đặt/đổi để kiểm và ghi nguyên tử.

## Duyệt và sửa v1 → v2
Agent tự rà soát: v1 thiếu quyết định biên/ngữ nghĩa hủy và chứng minh persistence. V2 chốt 6 quy tắc, 9 AC, HTTP status, cảnh báo suy ra thay vì cập nhật booking, so full row và thử restart trên DB cũ. Việc duyệt này là rà soát của agent; câu trả lời người dùng đến sau sẽ được ghi và áp dụng rõ ràng.

## Xác nhận sau hỏi đáp
Đã nhận đủ bốn câu trả lời thật của người dùng sau T1: tính cả đầu/cuối; giữ nguyên lịch và cho tự hủy; cảnh báo lịch/phòng, không email; hủy mềm bảo trì mở đặt lại và không khôi phục booking hủy. Những câu trên thay trạng thái giả định v2 thành quyết định đã chốt; nghiệp vụ không thay đổi. Xem nguyên câu trả lời tại discussion.md.
