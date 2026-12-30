# S7 · Phát hành báo cáo

Tính năng mới, tách khỏi Lịch phát hành (BBA-117). Chưa có mã BBA. Theo góp ý reports7 #37, #39, #40, #41, tham khảo mục "Thời điểm phụ huynh thấy các báo cáo này" ở [trang mẫu](https://bba-sms-crm.lovable.app/learning/reports).

[Web, tab Phát hành báo cáo](https://prototypeweb-six.vercel.app/index.html?sprint=7&tab=reports7) · [Mã nguồn](../../sprint7/reports.js): `releasePage`, `planForm`, `planCovers`, `planDue`

## Mô tả

HQ Admin đặt ngày, giờ phụ huynh thấy báo cáo tiến bộ cho các cơ sở và lớp được chọn. Lớp có cấu hình thì theo cấu hình. Lớp không có cấu hình thì theo Lịch phát hành.

## User story

- US-001 Đặt ngày phát hành: chọn cơ sở, lớp, kỳ, ngày, giờ.
- US-002 Xem các cấu hình và trạng thái Đã lên lịch hoặc Đã phát hành.
- US-003 Sửa hoặc xóa cấu hình.

## Trường

| Trường | Bắt buộc | Ghi chú |
| --- | --- | --- |
| Cơ sở | Có | Chọn nhiều hoặc Tất cả cơ sở |
| Lớp | Có | Chọn nhiều hoặc Tất cả lớp của các cơ sở đã chọn |
| Kỳ / Tháng | Có | Chọn nhiều. Lấy từ Lịch phát hành của các lớp đã chọn, bỏ kỳ trụ sở đã phát hành |
| Ngày phát hành | Có | |
| Giờ | Có | Mặc định 18:00 |

Trước khi lưu, màn hình cho biết số báo cáo đã duyệt sẽ gửi, số chưa duyệt và số đã xuất bản.

## Quy tắc

- BR-001 Lớp và kỳ có cấu hình thì theo ngày giờ của cấu hình, kể cả khi sớm hoặc muộn hơn ngày cuối kỳ.
- BR-002 Lớp và kỳ không có cấu hình thì theo Lịch phát hành: ngày cuối kỳ, hoặc khi trụ sở phát hành kỳ.
- BR-003 Chỉ báo cáo đã duyệt mới đến phụ huynh. Duyệt trước giờ phát hành thì Đã duyệt, tới giờ tự thành Đã xuất bản. Duyệt sau giờ phát hành thì Đã xuất bản ngay.
- BR-004 Ngày giờ đã qua thì báo cáo đã duyệt được gửi ngay khi lưu.
- BR-005 Báo cáo đã xuất bản không bị thu lại khi đặt, sửa hoặc xóa cấu hình.
- BR-006 Mỗi lớp trong một kỳ chỉ có một cấu hình. Trùng thì không lưu được và báo tên lớp, kỳ bị trùng.
- BR-007 Chọn Tất cả cơ sở hoặc Tất cả lớp thì lớp tạo sau này cũng theo cấu hình.
- BR-008 Xóa cấu hình thì lớp theo lại Lịch phát hành.

BR-001, BR-002 và phạm vi cơ sở, lớp theo góp ý #41. Các quy tắc còn lại là đề xuất, chờ xác nhận.

## Quyền (đề xuất)

- HQ Admin: xem, đặt, sửa, xóa.
- Centre Director: xem cấu hình của cơ sở mình. HQ Curriculum: chỉ xem.
- Giáo viên: không thấy tab, chỉ thấy ngày phát hành ở trang lớp.

## Câu hỏi mở

- Centre Director có được đặt ngày cho cơ sở mình không?
- Khi một lớp cần ngày khác với cấu hình Tất cả lớp: giữ quy tắc không cho trùng, hay để cấu hình của riêng lớp đó được ưu tiên?
