sourceRequirements.feeitems={
 title:'BBA-84 · Khoản phí và bảng giá · Tóm tắt FRS v0.1',
 url:'https://docs.google.com/document/d/1r9HmKQmgnDiPVtfddM61x6k5Pwd9toO7/edit',
 overview:['Quản lý thông tin khoản phí và đơn giá theo từng phạm vi. Một khoản phí có thể có nhiều giá. Trong S7, lớp ngoại khóa tham chiếu khoản phí và tra lại giá theo tháng.',
 'Tạo khoản phí, quản lý phiên bản và trạng thái, thiết lập giá, xem bảng giá và lịch sử. Màn Xem ảnh hưởng trong prototype liệt kê lớp và số đăng ký liên quan.',
 'Kết nối với hệ thống tài chính thật, cấu hình Fee Scheme, thuế suất, chiết khấu và lập hóa đơn.'],
 stories:[
 {heading:'6.1 BBA-84: US-001 Tạo khoản phí',US:['Người có quyền khai báo một khoản phí để dùng chung hoặc dùng tại một cơ sở.'],
 FR:['FR-001','Tạo khoản phí ở màn riêng với thiết lập giá.','FR-002','Nhập mã, tên, cơ sở quản lý, nhóm phí, đơn vị, loại và phương pháp ghi nhận doanh thu, phân loại thuế và các tùy chọn tài chính.','FR-003','Lưu phiên bản đầu và hiển thị ngày hiệu lực cùng trạng thái.'],
 BR:['BR-013','Mã duy nhất trong toàn hệ thống. Global áp dụng chung.','BR-014','Mặc định hoạt động từ hôm nay. Ngừng áp dụng bằng trạng thái thay vì nhập ngày kết thúc.','BR-017','Đơn vị là trường của khoản phí, lấy từ danh sách dùng chung: Month, Term, Semester, Week, Day, Session, Hour, Course, Item, Set, Trip, Each.','BBA-210','Form lớp ngoại khóa chỉ hiện khoản phí đang hoạt động, nhóm Enrichment, đúng đơn vị của cách tính phí: Session, Month hoặc Term. Theo gói dùng đơn vị Package của dữ liệu mẫu, chưa có trong danh sách trên.'],
 VAL:['VAL-002','Bắt buộc nhập mã, tên, loại và phương pháp ghi nhận doanh thu.','VAL-009','Chặn mã trùng.','VAL-010','Không chọn ngày bắt đầu trong quá khứ.']},
 {heading:'6.2 BBA-84: US-002 Thay đổi khoản phí',US:['Xem ảnh hưởng trước khi thay đổi hoặc dừng khoản phí.'],
 FR:['FR-004','Tạo phiên bản mới từ thông tin cũ.','FR-012','Kiểm tra đối tượng đang sử dụng khoản phí. Trong hệ thống thật cần đối chiếu các Fee Scheme.'],
 BR:['BR-004','Giữ nguyên mã. Khi đã có dữ liệu liên kết, khóa nhóm phí và hai trường ghi nhận doanh thu.','BR-015','Phiên bản mới thay phiên bản trước kể từ ngày hiệu lực. Lưu lịch sử và người thực hiện.','BR-006','Khoản phí ngừng hoạt động không dùng để tạo giá hoặc tính phí mới.'],
 VAL:['VAL-008','Không được sửa các trường đã khóa.']},
 {heading:'6.3 BBA-84: US-003 Thiết lập giá và xem lịch sử',US:['Thiết lập giá chưa thuế riêng cho từng thương hiệu hoặc cơ sở.'],
 FR:['FR-008','Chọn khoản phí, quốc gia, cấp áp dụng, thương hiệu và cơ sở nếu cần. Có thể giới hạn theo cấp học, loại chương trình và quốc tịch.'],
 BR:['BR-007','Khi cùng thỏa điều kiện và thời gian, ưu tiên giá cơ sở rồi đến giá thương hiệu. Tiền tệ theo quốc gia.','BR-008','Cùng cấu hình, giá trước kết thúc vào ngày liền trước ngày giá mới có hiệu lực. Các hóa đơn đã lập giữ nguyên.','BR-009','Chỉ cho sửa hoặc xóa giá chưa được sử dụng. Giá đã liên kết cần phiên bản mới.'],
 VAL:['VAL-011','Đơn giá từ 0 trở lên.','VAL-007','Không thiết lập giá mới cho khoản phí ngừng hoạt động.']},
 {heading:'6.4 BBA-84: US-004 Xem bảng giá',US:['Tra cứu đơn giá và các phiên bản đã thiết lập.'],
 FR:['FR-011','Lọc theo khoản phí, quốc gia, thương hiệu, cơ sở, cấp học, loại chương trình và quốc tịch.'],
 BR:['BR-018','Bảng giá hiện phiên bản mới nhất của mỗi cấu hình. Tra giá xét khoảng hiệu lực tại ngày đã chọn.'],
 EXAMPLE:['Junior science tại Small Wonder Tampines có giá 39 SGD từ 01/02/2027. Tra ngày 01/01/2027 chưa có giá. Chọn ngày 01/02/2027 để xem giá có hiệu lực.']}
 ]};
