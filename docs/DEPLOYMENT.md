# Git và phát hành Web

Repo [Prototype_Web](https://github.com/lethanhdat2002296-cpu/Prototype_Web) · Nhánh chính `main` · [Web](https://prototypeweb-six.vercel.app/) · Vercel project `prototypeweb`.

1. Kiểm tra `git status -sb`, remote và thay đổi mới từ người cùng làm. Phản hồi trên Web có thể tạo commit riêng. Không ghi đè góp ý hoặc sửa đổi của người khác.
2. Chạy test đúng module trước. Trước khi phát hành code, chạy `node --test tests/*.test.js`, kiểm tra EN/VN và vai trò liên quan. Dùng dữ liệu thử riêng.
3. Kiểm tra `git diff --cached --stat` và `git diff --cached --check`. Gom các task đã sẵn sàng vào một lần push nếu người dùng yêu cầu.
4. Khi có yêu cầu chưa deploy, giữ thay đổi ứng dụng ở local. Nếu chỉ đẩy tài liệu Markdown, dùng tiền tố commit `[docs only]` và kiểm tra điều kiện ignoreCommand trong [vercel.json](../vercel.json). Kiểm tra toàn bộ khoảng commit định đẩy. Không dùng tiền tố này cho code.  `ignoreCommand` dài tối đa 256 ký tự, dài hơn thì mọi lần deploy đều lỗi.
5. Sau push, đối chiếu SHA trên Git. Với tài liệu, kiểm tra production vẫn giữ bản trước. Với code, chờ đúng bản sẵn sàng rồi kiểm tra màn đã sửa trên Web.

Không đưa khóa truy cập, thông tin đăng nhập hoặc dữ liệu cá nhân thật vào tài liệu. Web và Mobi có quy trình riêng.
