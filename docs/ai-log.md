# Nhật ký triển khai Ex15

- Khởi tạo DB từ starter trước khi viết tính năng: 3 phòng, 3 lịch. Chụp full row docs/evidence/before.json.
- 6fefd4f: spec/plan v1; 132610e: review và sửa v2 trước code.
- Đã hỏi 4 câu quyết định nghiệp vụ; chưa nhận đáp án tại lúc chốt v2, giả định công khai trong discussion/spec.

## T1
Migration chỉ bổ sung bảng/index maintenance và cột thiếu, không reset bảng cũ. Domain kiểm ngày thực, biên bao gồm hai đầu, trùng đợt cùng phòng, hủy mềm. Thử với lịch active và lịch đã hủy, so toàn bộ trường trước/sau.
- Tự kiểm T1: node --test test/maintenance.test.js pass 5/5. T1 hoàn thành, sang T2.
