# S7 Web · Phạm vi thiết kế đã chốt cho BBA-210, BBA-207 và BBA-208

Dành cho Claude và UX/UI. Đối chiếu [Prototype S7](https://prototypeweb-six.vercel.app/index.html?sprint=7&tab=enrichment) và [ghi chú nghiệp vụ hiện tại](./S7-BBA-210-207-208.md). Bản đối chiếu là main tại caa3dbf. Khi đề xuất trong bài review trước khác quyết định bên dưới, dùng quyết định bên dưới. ProEMS chỉ là tài liệu tham khảo.

**Phạm vi thay đổi** gồm danh mục chương trình, trạng thái lớp, kiểm tra trùng lịch, quy tắc ghi danh và lý do kết thúc tham gia. Giữ giao diện EN/VN và các đường dẫn hiện có. BBA-208 chỉ kiểm thử hồi quy.

## BBA-210 · Chương trình và lớp ngoại khóa

### Danh mục chương trình ngoại khóa nội bộ

Một chương trình có thể mở nhiều lớp. Giữ lối vào danh mục hiện có trên thanh bên. Phân biệt chương trình dùng lại với lớp được mở cho một học kỳ.

| Thông tin | Chương trình | Khi tạo lớp |
|---|---|---|
| Tên chương trình và cơ sở | Khai báo tại danh mục | Chọn cơ sở rồi chọn chương trình đang hoạt động của cơ sở đó. Tên lớp nhập riêng. |
| Đơn vị cung cấp, mô tả | Khai báo tại chương trình | Kế thừa từ chương trình. |
| Cấp độ | Lưu thông tin cấp độ áp dụng | Chọn độc lập một hoặc nhiều cấp độ theo cơ sở như hiện tại. |
| Khoản phí mặc định | Chọn Fee Item | Điền sẵn theo chương trình, cho phép chọn lại khi tạo lớp. |
| Cách tính phí | Theo đơn vị Fee Item | Giữ cách tra giá BBA-84 hiện tại. Không thêm ô nhập giá thủ công. |
| Trạng thái | Hoạt động / Ngừng hoạt động | Dùng bốn trạng thái lớp bên dưới. |

**Ngoại lệ đã chốt về Level.** Không lọc, giới hạn, cảnh báo hay chặn Level của lớp theo Level chương trình. Ví dụ chương trình ghi K1, cơ sở hỗ trợ K1 và K2 thì vẫn được mở lớp K2. Khi ghi danh, kiểm tra trẻ theo Level của lớp.

- Cho xem, thêm, sửa, xóa theo quyền. Giữ kiểm tra trùng tên chương trình trong cùng cơ sở.
- Chỉ xóa chương trình chưa từng được sử dụng. Nếu đã có lớp liên kết, cho ngừng hoạt động và giải thích vì sao không thể xóa.
- Ngừng hoạt động sẽ loại chương trình khỏi lựa chọn khi tạo lớp mới. Giữ nguyên các lớp, đăng ký và dữ liệu đã phát sinh. Mở sửa lớp cũ vẫn phải đọc được chương trình đã chọn.
- Khi triển khai, lưu liên kết ổn định giữa chương trình và lớp. Danh mục hiện có dữ liệu tổng hợp từ lớp cũ, cần giữ được liên kết khi đổi tên hoặc ngừng hoạt động.
- Học kỳ, giáo viên, phòng, giờ học, ngày học và sĩ số tối đa vẫn thuộc lớp.

### Trạng thái lớp

Dùng cùng một kết quả cho danh sách, bộ lọc và tiêu đề chi tiết. Xét theo thứ tự từ trên xuống, dùng ngày thử nghiệm của Prototype khi bật mô phỏng.

| Trạng thái | Điều kiện |
|---|---|
| Đã đóng / Closed | Người quản lý đã chủ động đóng lớp và việc đóng đã có hiệu lực. Ưu tiên ngay cả khi đã qua buổi cuối. |
| Chưa bắt đầu / Not started | Chưa tới ngày bắt đầu lớp. |
| Đã kết thúc / Ended | Đã qua ngày học cuối cùng thực tế, kể cả khi lớp kéo dài qua học kỳ. |
| Đang diễn ra / In progress | Đã tới ngày bắt đầu và chưa qua ngày học cuối cùng. |

Giữ luồng đóng lớp kèm lý do hiện có. Phân biệt kết thúc tự nhiên với đóng chủ động. Không tự đóng lớp khi học kỳ kết thúc mà lớp vẫn còn buổi.

### Kiểm tra trùng lịch

So sánh từng ngày học thực tế và giờ riêng của từng buổi nếu có. Bỏ qua ngày đã loại khỏi lịch và buổi không còn hiệu lực. Khi sửa, loại chính bản ghi đang sửa. Hai buổi liền kề như 09:00–10:00 và 10:00–11:00 không trùng.

| Đối tượng | Khi kiểm tra | Xử lý |
|---|---|---|
| Phòng học | Tạo hoặc sửa lớp | Giữ chặn lưu khi cùng phòng tại cùng cơ sở bị trùng giờ. |
| Giáo viên | Tạo hoặc sửa lớp | Chặn lưu nếu giáo viên đã dạy lớp khác trùng giờ, kể cả khác phòng. |
| Trẻ | Thêm thủ công, sửa khoảng tham gia hoặc Import | Cảnh báo nếu trẻ có lớp ngoại khóa khác trùng giờ trong thời gian tham gia. Vẫn cho ghi danh. |

Thông báo nêu đối tượng, lớp xung đột, ngày và giờ cụ thể. Ví dụ “Giáo viên đã có lớp Robotics A ngày 11/01/2027 từ 14:00 đến 15:30. Vui lòng chọn giờ hoặc giáo viên khác.”

## BBA-207 · Ghi danh và kết thúc tham gia

**Giữ hai cách hiện tại.** Thêm trẻ dùng cho từng trẻ. Import đã đáp ứng ghi danh nhiều trẻ. Không tạo popup chọn nhiều trẻ, sao chép lớp trước hoặc thêm phương thức ghi danh thứ ba.

### Quy tắc dùng chung

- Kiểm tra đúng cơ sở và cấp độ lớp. Không cho đăng ký trùng cùng trẻ, cùng lớp trong khoảng thời gian giao nhau. Phân biệt lỗi này với cảnh báo trùng giờ ở lớp khác.
- Kiểm tra sức chứa trong khoảng tham gia, tính cả các dòng hợp lệ trước đó trong cùng lần Import. Không lấy riêng sĩ số hôm nay để quyết định chỗ trống tương lai.
- Chặn thêm khi lớp đã đóng, đã kết thúc, ngày không hợp lệ hoặc không còn buổi phù hợp. Cảnh báo trẻ sắp rời cơ sở. Giữ kiểm tra ngày rời cơ sở hiện tại.
- Import giữ kiểm tra mã trẻ, dòng trùng, tên lớp và định dạng ngày. Hiện lỗi hoặc cảnh báo tại từng dòng. Chỉ loại dòng có lỗi, giữ dòng hợp lệ và dòng chỉ có cảnh báo.
- **Giữ ngày bắt đầu do người dùng chọn.** Ngày ghi danh, ngày bắt đầu tham gia và buổi đầu tiên có thể khác nhau. Không ép trùng ngày học, không tự đổi ngày đã nhập. Ví dụ chọn thứ Ba, lớp học thứ Hai hằng tuần thì trẻ bắt đầu có mặt trong sổ từ thứ Hai kế tiếp nếu còn buổi.
- Giữ cách kế thừa khoản phí và số buổi theo lịch lớp. Không đưa lại hai cột khoản phí và số buổi mỗi tuần vào danh sách trẻ.

### Kết thúc tham gia của một trẻ

Chỉ bổ sung trường **Lý do kết thúc / Reason for ending enrolment** trong hộp thoại kết thúc hiện tại. Lưu lý do cùng lần kết thúc. Giữ ngày kết thúc và các xử lý khác. Không thêm màn đánh giá ảnh hưởng. Đây là thao tác kết thúc một đăng ký, khác với đóng cả lớp.

Điểm còn cần chốt khi viết FRS là lý do có bắt buộc hay không. Người dùng chỉ yêu cầu thêm trường, chưa yêu cầu chặn lưu khi trống.

## BBA-208 · Giữ nguyên

Giữ chọn tháng và buổi, thống kê buổi đang chọn, điểm danh tại dòng hoặc hàng loạt, trạng thái, quyền và quy tắc nhập lý do hiện có. Không thêm màn danh sách buổi, trạng thái điểm danh mới, tỷ lệ chuyên cần, học bù hoặc tính năng khác từ ProEMS.

## Backlog và giới hạn

- Đưa đề xuất 2.3 về cải tiến Tổng quan, chỉ số và lịch học vào backlog. Giữ nguyên chức năng đặt giờ từng buổi và lịch hiện có. Chỉ dùng dữ liệu lịch để kiểm tra trùng trong đợt này.
- Không triển khai các đề xuất còn lại trong đánh giá tổng thể, bảng chuyên cần từng trẻ, lịch đăng ký riêng từng trẻ, thay đổi hồ sơ trẻ, Finance, App hoặc module khác.

## Tình huống nghiệm thu trọng tâm

1. Dùng một chương trình mở hai lớp. Ngừng chương trình, hai lớp cũ vẫn đọc được và không chọn được chương trình khi mở lớp mới.
2. Chọn Level lớp khác Level chương trình nhưng thuộc cơ sở. Lưu được lớp và lọc trẻ theo Level lớp.
3. Thử trước, trong, sau khoảng học và đóng chủ động. Danh sách, bộ lọc và chi tiết phải khớp.
4. Đổi riêng giờ một buổi gây trùng giáo viên hoặc phòng thì bị chặn. Đổi thành hai buổi liền kề thì được lưu.
5. Import có dòng trùng đăng ký, dòng trùng giờ khác lớp và dòng vượt sĩ số. Phân biệt rõ cảnh báo với lỗi chặn.
6. Trẻ ghi danh trước buổi đầu, giữ ngày đã chọn. Kết thúc tham gia có thể ghi và đọc lại lý do, giữ điểm danh cũ.
7. Mở Điểm danh và kiểm tra thao tác cũ vẫn hoạt động. Không phát sinh thay đổi giao diện BBA-208.
