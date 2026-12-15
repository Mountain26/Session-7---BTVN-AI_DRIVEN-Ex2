# Spec v1 — Bảo trì phòng đã có lịch

## Bối cảnh
Phòng cần bảo trì nhiều ngày nhưng đã có lịch. Không làm đăng nhập hay phân quyền; giao diện bảo trì là chức năng chung của ứng dụng demo.

## Dự kiến
- Thêm bảng maintenance riêng, không xóa hay dựng lại rooms/bookings.
- Chặn đặt mới/đổi giờ trong đợt còn hiệu lực tại máy chủ.
- Giữ lịch sử đợt bảo trì khi hủy.

## Cần duyệt
Chờ chốt bốn câu hỏi trong discussion.md: biên ngày, lịch đã có, cách thông báo, và hủy đợt.

## Tiêu chí dự kiến
Đặt mới và đổi giờ bị chặn; lịch có sẵn còn trong DB; tải lại trang vẫn thấy dữ liệu.
