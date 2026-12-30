# S7 · Tạo, sửa, xóa bài cập nhật lớp (nội bộ)

Tài liệu riêng cho phần nhân viên tự đăng bài trên Web, tách khỏi duyệt và gỡ ảnh ([BBA-211/212](BBA-211-212.md)). Chưa có mã BBA. Theo góp ý moderation #12, tham khảo [Class updates](https://bba-sms-crm.lovable.app/learning/updates).

[Web](https://prototypeweb-six.vercel.app/index.html?sprint=7&tab=moderation) · [Mã nguồn](../../sprint7/review.js): `postForm`, `deletePost`, `canEditPost`, `canDeletePost`, `tagPage`, `centreDomains`

## User story

- US-001 Tạo bài: giáo viên hoặc Centre Director tạo bài có ảnh, video để phụ huynh xem.
- US-002 Sửa bài: người có quyền sửa nội dung, ảnh, thẻ của bài đã tạo.
- US-003 Xóa bài: người có quyền xóa bài, phụ huynh không còn thấy bài.

## Thông tin của bài

| Trường | Bắt buộc | Ghi chú |
| --- | --- | --- |
| Loại bài viết | Có | Class update (một lớp) hoặc Event update (một hoặc nhiều lớp). Không đổi sau khi tạo |
| Lớp | Có | Giáo viên chỉ chọn lớp của mình. Không đổi sau khi tạo |
| Chú thích | Có | Tối đa 120 ký tự |
| Người xem | Có | Cả lớp hoặc chỉ trẻ được gắn thẻ |
| Album | Không | Chọn album có sẵn hoặc tạo mới |
| Lĩnh vực học tập | Không | Chọn nhiều. Lấy từ mẫu bảng kiểm đã phát hành của cơ sở trong năm hiện tại |
| Hoạt động | Không | Chọn nhiều từ danh mục Thẻ hoạt động, không tự thêm |
| Nội dung bài viết | Không | |
| Trẻ được gắn thẻ trong bài viết | Không | Ảnh chưa gắn thẻ riêng thì dùng danh sách này |
| Ảnh | Có | Ít nhất một ảnh, chọn từ máy tính. Video chỉ đăng từ Teacher App. Gắn thẻ trẻ và thẻ riêng cho từng ảnh |
| Ghi chú riêng cho từng trẻ | Không | |

## Danh mục Thẻ hoạt động (góp ý #17, đề xuất)

Mục **Thẻ hoạt động** ở thanh bên, cạnh Thư viện ảnh.

- Mỗi thẻ có tên, thương hiệu (hoặc tất cả thương hiệu), trạng thái Active hoặc Inactive, số bài đang dùng và Change log.
- HQ Admin và HQ Curriculum thêm, sửa, ngừng dùng, dùng lại. HQ Read only chỉ xem. Giáo viên và Centre Director chỉ chọn thẻ khi viết bài.
- Tên không trùng trong cùng thương hiệu, không trùng với thẻ dùng chung hoặc tên lĩnh vực, không phân biệt hoa thường. Tối đa 30 ký tự.
- Đổi tên thì các bài đang dùng thẻ đổi theo.
- Ngừng dùng thì bài cũ giữ thẻ, bài mới không chọn được. Chỉ xóa được thẻ chưa có bài nào dùng.

## Quy tắc đề xuất, chờ xác nhận

- Giáo viên tạo bài cho lớp của mình, chỉ sửa và xóa bài của mình.
- Centre Director tạo, sửa, xóa mọi bài của cơ sở. Bài đã trả lại thì giáo viên sửa, Centre Director chỉ xem hoặc xóa.
- Photo reviewer và HQ Read only không tạo, sửa, xóa.
- Khi bật duyệt ảnh, bài giáo viên tạo hoặc sửa vào Chờ duyệt. Bài đã đăng mà giáo viên sửa thì phụ huynh tạm không thấy cho đến khi được duyệt lại.
- Bài Centre Director tạo được đăng ngay. Centre Director sửa bài thì giữ nguyên trạng thái.
- Trẻ không có đồng ý sử dụng ảnh thì không gắn thẻ được, kể cả trong bài viết.
- Xóa cần xác nhận và không hoàn tác. Hệ thống lưu người xóa và thời điểm xóa.
- Mỗi lần tạo, sửa ghi vào Change log của bài.

## Câu hỏi mở

- HQ Admin có được tạo, sửa, xóa bài không? Trang tham khảo cho HQ Admin tạo bài.
- Có cần Thu hồi (Recall) riêng, ngoài Xóa không?
- Giáo viên có cần gửi đề xuất thẻ hoạt động mới cho HQ duyệt không?
