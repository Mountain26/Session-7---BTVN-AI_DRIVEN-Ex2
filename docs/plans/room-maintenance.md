# Plan v2 — Bảo trì phòng

Làm tuần tự, tự kiểm trước bước sau. Spec/plan v2 commit trước mã tính năng.

| Task | Tệp | Sản phẩm | Tự kiểm |
|---|---|---|---|
| T1 | app/server/maintenance.js, db.js; test/maintenance.test.js | Schema cộng thêm, validate và domain đợt/hủy/overlap | Unit SQLite: snapshot full row trước/sau migration/create/cancel, biên ngày, overlap, không reset dữ liệu |
| T2 | app/server/index.js; test/api.test.js | API bảo trì, chặn POST/PATCH server, thông tin cảnh báo | HTTP trên DB legacy đã có 3 lịch + 1 lịch hủy, kiểm 409 và row equality, khởi động lại cùng DB |
| T3 | app/src/Maintenance.jsx, Rooms.jsx, BookingForm.jsx, MyBookings.jsx, main.jsx | Form bảo trì chung không vai trò, lịch sử/hủy, cảnh báo | Build; smoke browser ở T4 |
| T4 | app/test/ui.test.js, scripts/prove-data.js; docs/verification.md, evidence | Browser bấm tạo/đặt/đổi/reload/hủy, snapshot DB demo trước/sau | npm test, test:ui, build; bảng >=4 phép thử có Trước/Sau/Đạt; đối chiếu mọi AC |
| T5 | README.md, Git | Hướng dẫn chạy, lịch sử tài liệu, push riêng ex15 | git diff --check, kiểm file tracked không DB/key, push Ex2 và so SHA local/remote |

## Duyệt và sửa
V1 chỉ kiểm mở DB/build, chưa chứng minh không mất dữ liệu. V2 thêm dữ liệu legacy có lịch hủy, so từng trường và restart cùng file; thêm browser reload thật và báo cáo bằng chứng. Không sao chép tính năng chuyển lịch ex13; không sửa ex14 hay starter gốc.
