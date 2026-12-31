# Điểm bắt đầu cho Prototype_Web

Bản Web BeeHive dùng HTML, CSS và JavaScript. [index.html](../index.html) điều phối sprint, vai trò và iframe. Tham số trên URL là `?sprint=7&tab=reports7`. Mở đúng tab trước khi kiểm tra. [language.js](../language.js) xử lý EN/VN. Repo Mobi tách riêng.

| Phạm vi | Tài liệu cần đọc | Tab |
|---|---|---|
| S5 · Cấu hình học tập | [Thiết lập báo cáo](S5/README.md) | checklists, scales, calendar |
| S6 · Quản trị, hồ sơ, sự kiện | [Bản đồ S6](S6/README.md) | child, pickup, visits, events, holidays, schedules, comms |
| S7 · Lớp, ghi danh, điểm danh | [BBA-210/207/208](S7/BBA-210-207-208.md) | enrichment, feeitems |
| S7 · Bản tin và thư viện | [BBA-211/212](S7/BBA-211-212.md) | moderation |
| S7 · Tạo, sửa, xóa bản tin | [Chưa có mã BBA](S7/class-updates-crud.md) | moderation |
| S7 · Phát hành báo cáo | [Chưa có mã BBA](S7/release-reports.md) | reports7 |
| S7 · Báo cáo tiến bộ | [BBA-213–216](S7/BBA-213-214-215-216.md) | reports7 |
| S8 · Tạo học phí | [BBA-209](S8/BBA-209.md) | charges |

Khi gặp lỗi liên màn hình, xem [dữ liệu dùng chung](DATA_MAPPING.md) và [quy tắc nghiệp vụ](BUSINESS_RULES.md). Khi phát hành, xem [hướng dẫn Git và Vercel](DEPLOYMENT.md).

## Đọc comment đúng phạm vi

Lấy phản hồi mới từ `/api/feedback` trên Web hoặc `review-feedback.json` trên nhánh `feedback` sau `git fetch origin feedback`. File cùng tên trên `main` là bản cũ, không cập nhật nữa. Ví dụ đọc các ghim chưa xử lý của Bản tin tại thư mục gốc

```sh
git show origin/feedback:review-feedback.json | node -e "JSON.parse(require('fs').readFileSync(0,'utf8')).pins.filter(p=>p.module==='moderation'&&p.status==='open').forEach(p=>console.log(p.number,p.anchor.role,p.anchor.label,p.text))"
```

Khi cần tái hiện, đọc thêm anchor.state.steps, replies và version của đúng ghim. Panel US (US · FR · BR · VAL) đã bỏ khỏi mọi màn hình theo yêu cầu ngày 31/12/2026, không thêm lại. Các file `sprint7/*-frs.js` chỉ còn là nội dung FRS để tham khảo, trang Web không nạp. Tên và link tài liệu của trang Tiến độ nằm ở [documents.js](../sprint6/documents.js). Bình luận cũ trong panel vẫn lưu ở `comments` của nhánh `feedback`. [doc-progress.js](../sprint6/doc-progress.js) ánh xạ tài liệu và màn hình. Tránh nạp toàn bộ HTML có ảnh, font nhúng hoặc nội dung FRS khi chỉ cần một hàm.
