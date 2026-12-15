# Ex15 — Bảo trì phòng khi đã có lịch

Ứng dụng dựa trên starter-booking-app, không có đăng nhập/phân quyền. Tính cả ngày đầu và cuối; giữ nguyên lịch cũ kèm cảnh báo; hủy mềm đợt bảo trì mở đặt lại, không khôi phục lịch người dùng đã hủy.

- [Hỏi đáp và quyết định](docs/discussion.md)
- [Spec đã duyệt và sửa](docs/specs/room-maintenance.md)
- [Plan tuần tự](docs/plans/room-maintenance.md)
- [Nhật ký tự kiểm](docs/ai-log.md)
- [Bảng bằng chứng trước/sau](docs/verification.md)

## Chạy

Cần Node.js >=22.13. Trong `app`:

```powershell
npm ci
npm run server
```

Terminal thứ hai trong `app`: `npm run dev`. Mở http://localhost:5190.

Vào Bảo trì phòng, chọn Phòng Sen, ngày 14/12/2026 đến 16/12/2026, nhập lý do và tạo đợt. Starter có sẵn lịch Họp nhóm tuần của Nam trong ngày đầu để kiểm cảnh báo tại Lịch của tôi. Đặt mới hay đổi giờ trong khoảng này bị server chặn; các lịch cũ không tự hủy. Hủy đợt có xác nhận; lịch sử đợt vẫn còn.

Không có email, tài khoản hay API key. DB local nằm tại app/server/data.db, được tạo khi chạy và không đưa lên Git. Bản local bài làm đã dùng cùng DB có 3 lịch từ trước khi thêm tính năng. Không cần xóa DB để nâng cấp; schema cũ thiếu cancelled_at cũng được bổ sung mà giữ dữ liệu.

## Kiểm

```powershell
npm test
npm run build
npx playwright install chromium
npm run test:ui
```

Có Chrome sẵn: `$env:PW_CHANNEL='chrome'; npm run test:ui`. Browser test chạy port 5194/5195 trên DB tạm, không sửa DB demo. `npm run prove:data` so DB demo với snapshot trước triển khai trong docs/evidence/before.json, thêm đợt bảo trì mẫu và chứng minh ba lịch vẫn y nguyên, kể cả restart. Lệnh này chỉ dùng khi DB demo còn đúng dữ liệu mẫu; nếu đã tự sửa lịch, assertion dừng để tránh ghi bằng chứng sai.

Repo riêng chỉ chứa ex15. Spec/plan v1 và v2 đã commit trước code: 6fefd4f, 132610e; xác nhận đủ 4 câu trả lời ở c264f1e. Không sửa ex13, ex14 hay starter gốc.
