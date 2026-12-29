# S6 · Bản đồ tính năng

| Tab | Phạm vi | Nguồn chính |
|---|---|---|
| visits | Calender xem và lọc lịch. Tạo sự kiện ở danh mục riêng. | [Dữ liệu lịch](../../sprint6/calendar-data.js) |
| events, holidays | Danh mục sự kiện, ngày nghỉ. Kiểm tra slot bị ảnh hưởng và lựa chọn giữ hoặc hủy. | [Events](../../sprint6/events.js), [Holidays](../../sprint6/public-holidays.js) |
| schedules | Lịch học theo cơ sở. Mặc định thứ Hai đến thứ Sáu, 07:00–17:00. | [School schedules](../../sprint6/centre-schedule-data.js) |
| child, contacts, pickup | Hồ sơ trẻ, liên hệ, quan hệ và My approvals. Người đưa đón là vai trò trong quan hệ. | [Child record](../../sprint6/child-record.html), [Pickup](../../sprint6/pickup-data.js) |
| comms | BBA-180. Kiểm tra cấu hình mặc định, phạm vi áp dụng và xem trước kết quả. | [Policy](../../sprint6/communication-policy.js), [Preview](../../sprint6/communication-preview.js) |

Khi sửa hồ sơ trẻ, phân biệt điểm danh chính khóa với điểm danh lớp ngoại khóa S7. Khi sửa Communication, kiểm tra tải ảnh, thời hạn liên kết và watermark PNG riêng. Bật watermark không cấp thêm quyền tải.

Chọn test tương ứng trong [tests](../../tests), ví dụ `node --test tests/event-slots.test.js tests/public-holidays.test.js`.
