# Dữ liệu mẫu và cách đối chiếu

| Dữ liệu | Nguồn | Khóa trên trình duyệt |
|---|---|---|
| Thương hiệu, cơ sở, lớp chủ nhiệm, mẫu báo cáo | [report-samples.js](../sprint7/report-samples.js) | Khởi tạo theo từng màn |
| Năm học và kỳ | [academic-data.js](../sprint6/academic-data.js) | academic-years-v1 |
| Bảng kiểm, thang đánh giá, lịch phát hành | [setup.js](../sprint7/setup.js), [reports.js](../sprint7/reports.js) | bba114-checklists-v03-demo, bba115-rating-scales-frs-v0.1, bba117-release-calendar-v1 |
| Lớp ngoại khóa, ghi danh, điểm danh, báo cáo và hóa đơn | [enrichment-data.js](../sprint7/enrichment-data.js) | bba-s7-learning-v3 |
| Bản tin, tệp tải lên | [media.js](../sprint7/media.js) | bba-s7-posts-v1 và IndexedDB bba-s7-media |
| Lịch và ngày nghỉ | [calendar-data.js](../sprint6/calendar-data.js) | s6-calendar-v7 |
| Liên lạc, quan hệ | [Communication](../sprint6/communication-settings.html), [Pickup](../sprint6/pickup-data.js) | s6-comms-settings-v1, s6-pickup-v1 |

## Tái hiện lỗi thiếu dữ liệu

1. Ghi nhận vai trò, country, brand, centre, level, lớp, năm và kỳ. Kiểm tra đúng trình duyệt và tên miền.
2. So sánh brandId với tên hiển thị qua ReportSamples.names. Dùng ReportSamples.full để ghép tên. Ví dụ Odyssey và Orchard thành Odyssey Orchard. Agape Little Uni đã có tiền tố. Dữ liệu cũ còn có tên Agape Little Uni · Centre A.
3. Trong dữ liệu học tập, N1 tương ứng Pre-Nursery, N2 tương ứng Nursery. K1 và K2 giữ nguyên. Tên lớp có thể trùng giữa các cơ sở. Dùng ID lớp khi truy vấn.
4. Kiểm tra năm riêng của cơ sở trước năm chung thương hiệu. Đối chiếu quốc gia Malaysia cho Kuala Lumpur và Petaling Jaya. Kiểm tra ngày mô phỏng và ngày hiệu lực.
5. Dữ liệu mẫu lúc khởi tạo gồm 7 thương hiệu, 12 cơ sở, 26 lớp chủ nhiệm và 18 lớp ngoại khóa. Từng màn có thể giới hạn theo vai trò hoặc phạm vi nghiệp vụ. Không suy ra toàn bộ cơ sở đều hiện trong từng màn.

[reset-demo.js](../reset-demo.js) đặt lại dữ liệu dùng thử của các sprint Web trên cùng trình duyệt. Khi thêm kho dữ liệu mới, kiểm tra phạm vi reset và khả năng đọc dữ liệu cũ. Không tự reset dữ liệu của người dùng để chạy test.
