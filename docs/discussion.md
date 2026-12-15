# Hỏi đáp — Ex15

Giao việc: Thêm đợt bảo trì phòng họp vào starter có dữ liệu, chặn thao tác ở máy chủ và chứng minh không mất lịch cũ.

Đã hỏi người dùng:
1. Ngày đầu và cuối có đều tính không?
2. Lịch đã đặt giữ nguyên và đánh dấu hay tự hủy mềm?
3. Người đặt biết bằng cảnh báo trên lịch/phòng hay chỉ trên lịch?
4. Hủy đợt bảo trì có mở đặt lại không, có khôi phục lịch đã hủy không?

Chưa coi lựa chọn gợi ý là câu trả lời. Các quyết định sẽ được ghi sau khi có phản hồi hoặc nêu rõ giả định của agent.

## Quyết định triển khai v2
Chưa nhận phản hồi tại lúc chốt spec v2. Agent công khai giả định: tính cả đầu/cuối, giữ nguyên lịch cũ kèm cảnh báo lịch/phòng, hủy mềm bảo trì mở đặt lại và không hồi sinh booking đã hủy. Chi tiết trong spec v2; không coi đây là câu trả lời của người dùng.
Đợt trùng cùng phòng bị chặn; cho ngày quá khứ để tái hiện dữ liệu mẫu. Rà soát/sửa spec/plan v1 thành v2 trước triển khai.

## Trả lời người dùng đã nhận
1. Có, tính cả hai ngày.
2. Giữ nguyên lịch, đánh dấu bị ảnh hưởng và cho người đặt tự hủy.
3. Cảnh báo trên thẻ lịch và trạng thái phòng, không gửi email.
4. Hủy mềm đợt bảo trì, mở đặt lại; lịch người dùng đã hủy vẫn giữ trạng thái hủy.

Cả bốn câu khớp giả định v2; cập nhật trạng thái từ giả định thành quyết định người dùng, không đổi nghiệp vụ đã viết.
