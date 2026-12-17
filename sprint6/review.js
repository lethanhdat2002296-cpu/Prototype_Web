// Sprint 6 reviewer walkthroughs. Each case pairs actions with an observable result.
(() => {
const guides = {
  holidays: [
    'HQ Admin · thử thêm Centre Director để kiểm tra phạm vi',
    'Chọn phạm vi → Chọn ngày → Xử lý xung đột → Kiểm tra lịch',
    ['Đọc danh mục và lịch sử','Chọn năm 2026, tìm Tampines staff day rồi mở ⋯ → View. Xem từng mục trong Affected events và đối chiếu với Visit calendar ngày 24/12.','Year-end concert giữ nguyên. Parent coffee morning chuyển sang 05/01/2027. Science week assembly nằm trong Pending reschedule nếu chưa được xử lý. History cho biết ai đã thay đổi và khi nào.'],
    ['Tạo ngày nghỉ cho một cơ sở','Chọn Create holiday, nhập “Ngày hội nội bộ”, chọn Centre → Singapore → Small Wonder → Small Wonder Tampines. Chọn một ngày làm việc sắp tới còn trống, để trống To. Kiểm tra tùy chọn hiển thị cho phụ huynh và lưu.','Ngày kết thúc bằng ngày bắt đầu. Lọc riêng Tampines trên Visit calendar để thấy ngày nghỉ. Đổi sang Bukit Timah để kiểm tra phạm vi. Tùy chọn phụ huynh được lưu trong chi tiết, Parents App nằm ngoài màn này.'],
    ['So sánh Country, Brand và Centre','Thử cùng một ngày với Country Singapore, rồi Brand Small Wonder tại Singapore. Sau đó đổi Role sang Centre Director và mở lại form.','Country áp dụng cho mọi cơ sở trong nước. Brand chỉ áp dụng cho cơ sở cùng thương hiệu trong nước đó. Giám đốc chỉ tạo được ngày nghỉ cho cơ sở của mình.'],
    ['Kiểm tra trùng và ngày sai','Nhập lại cùng tên, đổi chữ hoa thành chữ thường, giữ nguyên phạm vi và ngày. Thử tên khác cùng ngày, ngày đã qua và To trước From.','Trùng tên cùng phạm vi và giao ngày sẽ bị chặn. Khác tên có cảnh báo. Ngày không hợp lệ phải sửa trước khi lưu.'],
    ['Phân biệt chỗ trống với lịch đã đặt','Chọn ngày có cả thẻ nét đứt và lịch đã đặt trên Visit calendar. Tạo Holiday cho đúng cơ sở, đọc danh sách ảnh hưởng trước khi Save.','Yes giữ slot trống, No hủy slot trống. Lịch đã đặt, buổi học thử và Open day trùng ngày bị hủy theo quy tắc riêng. Kiểm tra History. Xóa Holiday thông thường không khôi phục slot đã hủy.'],
    ['Giữ, dời hoặc hủy từng sự kiện','Tạo Event trước trên Visit calendar, rồi tạo Holiday trùng ngày. Thử Save khi chưa chọn cách xử lý. Chọn Keep, Move hoặc Cancel cho từng dòng. Dùng Apply to all nếu cùng cách xử lý.','Thiếu lựa chọn sẽ bị chặn. Keep giữ cả hai trên lịch. Cancel bỏ sự kiện khỏi lịch. Move có ngày mới giữ độ dài sự kiện và kiểm tra slot tại ngày mới. Ngày đã qua hoặc trùng Holiday không hợp lệ.'],
    ['Hoàn tất sự kiện chờ dời','Chọn Move nhưng để trống ngày mới. Lưu rồi chuyển sang Visit calendar → Pending reschedule với vai trò Centre Director đúng cơ sở. Chọn ngày làm việc mới và lưu.','Trước khi dời, sự kiện không nằm trên lịch. Sau khi dời, mở lại Holiday → Affected events để đối chiếu ngày cũ, ngày mới và trạng thái.'],
    ['Lặp hằng năm, chỉnh sửa và xóa','Tạo ngày nghỉ Yearly vào một ngày tương lai, đổi năm để đối chiếu. Thử 29/02/2028. Mở một ngày nghỉ một lần đã qua và so với ngày chưa tới.','Yearly lặp cùng ngày tháng, không nhận 29/02. Khi đã bắt đầu, đổi lịch hoặc ngừng lặp chỉ tác động từ lần chưa bắt đầu kế tiếp. Ngày nghỉ một lần đã qua bị khóa ngày và không có Delete.'],
    ['Nhập Excel và xử lý dòng lỗi','Mở Import Excel → Download template hoặc Use sample file. Kiểm tra số dòng hợp lệ, dòng lỗi và slot ảnh hưởng. Tải file lỗi, rồi Confirm import. Thử thêm Demo 1,200-row file.','Chỉ dòng hợp lệ tạo Holiday một lần. Dòng lỗi bị bỏ qua. File trên 1.000 dòng bị chặn. Import giữ nguyên sự kiện trùng ngày. Fresh Data dọn cả Holiday nhập thử.']
  ],
  visits: [
    'Enrolment staff để xem lịch · Centre Director hoặc HQ Admin để tạo và xử lý sự kiện',
    'Lọc lịch → Đọc thẻ → Tạo sự kiện → Đối chiếu thay đổi',
    ['Đọc lịch tuần có nhiều hoạt động','Chọn Today → Week. Lọc Centre còn Small Wonder Tampines. Đọc từ trên xuống theo giờ bắt đầu, bấm tiêu đề ngày để vào Day.','Mỗi thẻ ghi khoảng giờ thực tế. Chiều cao thẻ phụ thuộc nội dung. Các mục cùng giờ nằm dưới nhau. Nét đứt là slot còn chỗ, nền gạch chéo là thời gian không đặt được hoặc có cơ sở nghỉ.'],
    ['Tìm đúng lịch theo người phụ trách','Chọn Host rồi Type → Tour. Thử Trial, Open day, Event và Holiday sau khi bỏ Host. Dùng Clear filters nếu không thấy mục dự kiến.','Bộ lọc kết hợp với nhau. Event và Holiday không có Host nên có thể bị ẩn. Tour hiện tên phụ huynh, slot trống ghi số chỗ còn lại.'],
    ['So sánh Day, Week, Month, Agenda','Dùng ‹ và › để đổi kỳ. Ở Month chọn + more của ngày đông lịch. Chuyển sang Agenda và kiểm tra các dòng theo ngày.','Day mở đúng ngày đã chọn. Agenda liệt kê giờ, cơ sở, người phụ trách và trạng thái. Event, Holiday và sinh nhật mở được chi tiết. Tour, Trial, Open day và slot chỉ để xem.'],
    ['Tạo lịch có giờ hoặc cả ngày','Đổi Role sang Centre Director · Tampines. Chọn Add event, loại Event, nhập “Workshop thử”, chọn ngày làm việc sắp tới, giờ và người được xem. Thử All day hoặc chọn nhiều ngày rồi Save.','Lịch hiển thị sự kiện ở đúng ngày. All day nằm ở đầu cột. Staff training chỉ dành cho nhân viên. Teacher chỉ tạo Event, Learning journey và Other. Enrolment staff không có nút tạo.'],
    ['Thử lỗi và quyết định giữ slot','Nhập giờ kết thúc trước giờ bắt đầu, sau đó chọn ngày có Holiday của cơ sở. Thử sự kiện 09:00–09:30 với slot 10:00–10:45. Đổi giờ kết thúc sang 10:00 rồi 10:15 và lưu.','Lỗi ngày hoặc giờ chặn lưu. Slot 10:00 chỉ bị ảnh hưởng khi sự kiện kéo dài đến 10:15. Nếu chọn All day, xét mọi slot trống trong ngày. Yes giữ slot, No hủy các slot trong danh sách. Đóng hộp khi chưa xác nhận để sửa lại. Hủy sự kiện sau đó không tự mở lại slot đã hủy.'],
    ['Dời lịch từ một Holiday','Trong Holidays tạo ngày nghỉ trùng sự kiện, chọn Move và bỏ trống ngày. Quay lại Pending reschedule, chọn ⋯ của đúng sự kiện rồi chọn ngày mới.','Sự kiện trở lại lịch khi dời thành công. Xem History và Holidays → Affected events để đối chiếu. Nếu không thấy thao tác, kiểm tra Role và cơ sở.'],
    ['Kiểm tra thay đổi và xuất lịch','Mở thẻ sự kiện vừa tạo, sửa tên rồi thử hủy với lý do. So sánh Calendar và History. Chọn Export bằng HQ Admin hoặc Centre Director.','Sự kiện đã hủy biến mất khỏi lịch, lịch sử vẫn ghi người thực hiện. Kiểm tra kỳ và bộ lọc đang chọn trước khi so file với màn hình.']
  ],
  pickup: [
    'Centre Director · Tampines hoặc School Admin để duyệt · Teacher để kiểm tra kết quả',
    'Tìm yêu cầu → Xác minh → Quyết định → Kiểm tra theo lớp',
    ['Xác minh một yêu cầu','Mở Pickup requests, giữ Pending, tìm theo tên trẻ, tên người đón hoặc số điện thoại. Mở ⋯ → View, đối chiếu ảnh, quan hệ và giấy tờ.','Chỉ thấy yêu cầu thuộc cơ sở được phân quyền. Giấy tờ che phần đầu. Ghi lại tên trẻ và lớp để kiểm tra sau khi duyệt.'],
    ['Duyệt một hoặc nhiều người','Chọn Approve, thử Cancel trước rồi xác nhận lại. Với nhiều yêu cầu Pending, tích từng dòng và chọn Approve selected.','Cancel giữ trạng thái cũ. Khi duyệt, các dòng rời bộ lọc Pending. Đổi sang Approved rồi kiểm tra Approved pickup by class và Child record → Pickup.'],
    ['Từ chối và xem lịch sử','Chọn Reject trên yêu cầu khác. Để trống lý do rồi thử lại với “Ảnh giấy tờ chưa rõ”. Mở History.','Không thể từ chối khi chưa nhập lý do. Sau khi lưu, người này không xuất hiện trong danh sách được đón. Lịch sử ghi quyết định và lý do.'],
    ['Kiểm tra góc nhìn giáo viên','Chuyển sang Teacher · K1 Sunflowers, xem Approved pickup by class và Export class list.','Giáo viên chỉ thấy lớp phụ trách và người đã duyệt. File xuất che số giấy tờ. Không có thao tác duyệt hoặc từ chối.'],
    ['Thu hồi quyền đón','Với Centre Director, mở người đã duyệt và chọn Demo: parent removes this person. Xác nhận rồi kiểm tra lại danh sách lớp và History.','Người bị gỡ mất quyền ngay. Thao tác mô phỏng phụ huynh này thay đổi dữ liệu dùng chung với Child record.']
  ],
  child: [
    'Centre Director để xem đủ các tab · thử lại với Teacher và Enrichment Trainer',
    'Chọn trẻ → Mở tab nghiệp vụ → Đối chiếu chi tiết → Kiểm tra quyền',
    ['Enrolment · trẻ đang học ở đâu?','Chọn trẻ, đọc Centre, level, lớp, chương trình, ngày ghi danh và ngày bắt đầu. Xem thay đổi sau ghi danh.','Ngày xác nhận và ngày đi học có thể khác nhau. Trẻ đã ghi danh có thể chưa bắt đầu học. Lịch sử cho biết lần thay đổi gần nhất.'],
    ['Enrichment · lớp nào còn học?','Chuyển Current sang Past. So sánh lịch, giáo viên, phí mỗi buổi, ngày vào và ngày rời lớp. Đổi sang Enrichment Trainer.','Current gồm lớp còn học, Past gồm lớp đã rời. Trainer chỉ thấy phần được phân quyền. Thay đổi lớp thuộc nghiệp vụ Enrichment.'],
    ['Attendance · kiểm tra một ngày','Chọn kỳ có dữ liệu, so sánh số tổng với từng ngày. Mở ngày có đi muộn, nghỉ hoặc giờ đã chỉnh.','Đối chiếu giờ vào, giờ ra, người đưa đón và các ghi chú. Thử kỳ trống để phân biệt thiếu dữ liệu với nghỉ có phép.'],
    ['Finance · phụ huynh còn phải trả gì?','Xem tổng dư, việc cần làm, hóa đơn, GIRO/CDA, trợ cấp và lịch thanh toán. Chọn một hóa đơn để tra cứu.','Đối chiếu khoản còn nợ theo hóa đơn với số tổng. Đổi sang Teacher để kiểm tra tab Finance bị ẩn.'],
    ['Communication · phụ huynh đã nhận gì?','Xem Announcements, Messages, Inquiries, Surveys & consents và Notifications. Chọn từng người giám hộ nếu có bộ lọc.','Phân biệt tin đã gửi, trao đổi hai chiều và việc chờ phản hồi. Các tab này dùng để tra cứu.'],
    ['Pickup · ai được phép đón?','Chọn đúng trẻ vừa có yêu cầu được duyệt trong Authorised pickup. Mở Pickup và kiểm tra tên, quan hệ, số giấy tờ.','Chỉ người còn quyền đón xuất hiện. Thử gỡ bên Authorised pickup rồi quay lại. Nếu thiếu tab, kiểm tra vai trò trước.']
  ],
  comms: [
    'HQ Admin để xem tất cả · Brand Manager, Operations Manager và Centre Director để thử từng phạm vi',
    'Chọn thiết lập → Xem nguồn → Đổi giá trị → Kiểm tra kế thừa',
    ['System Administration · tìm màn cấu hình','Chọn System Administration trong menu Administration. Nhấn / trong trang để tìm, gõ Communication rồi Enter. Dùng Esc để xóa tìm kiếm.','System Configuration dẫn đến Communication settings, Reference Data và Holiday Calendars. School Setup mở các màn cấu hình học tập.'],
    ['Media sharing · kiểm tra quyền theo Brand và Centre','Chọn Brand Manager · Small Wonder Singapore. Trong Organization, chọn Small Wonder dưới Singapore. Chọn Download link expiry → Change value, nhập 5 ngày rồi chọn Review changes → Confirm changes. Đổi sang Centre Director và đặt 3 ngày riêng cho Tampines.','Tampines dùng 3 ngày, Bukit Timah dùng 5 ngày. Chuyển HQ Admin để kiểm tra Kuala Lumpur không bị thay đổi. Remove override tại Tampines để trở về 5 ngày.'],
    ['Khóa và mở khóa ghi đè','Ở vai trò HQ Admin, chọn Singapore → Small Wonder. Mở Download link expiry, đặt 5 ngày và bật Prevent lower levels from overriding this setting. Kiểm tra từng Centre rồi xác nhận. Đổi sang Centre Director.','Tampines hiển thị 5 ngày và không thể sửa. Khi HQ bỏ khóa, giá trị riêng của Tampines được áp dụng lại nếu đã lưu trước đó. Audit history ghi cả hai lần thay đổi.'],
    ['Tắt tải ảnh và kiểm tra chính sách','Tắt Parents can download photos tại một Centre. Kiểm tra Watermark và Download link expiry rồi bật lại tải ảnh.','Hai mục tạm ngưng khi tắt tải và giữ nguyên giá trị đã lưu. Media consent luôn bắt buộc. Không chụp hoặc đăng ảnh trẻ chưa có đồng ý.'],
    ['Parent interactions · phản ứng của phụ huynh','Chọn Parent interactions, đổi Parent reactions on class updates rồi xem Value by centre.','Reaction chỉ có biểu tượng trái tim khi được bật. Bình luận luôn tắt và không có thao tác sửa.'],
    ['Settings · tìm giá trị đang áp dụng','Chọn cơ sở trong cây Organization. Mở Media sharing, tìm Parents can download photos, chọn Value by centre và so sánh các cơ sở. Lọc theo country, brand hoặc cluster.','Mỗi cơ sở có giá trị hiệu lực và nguồn áp dụng. Bộ lọc khác mặc định giúp tìm các ngoại lệ.'],
    ['Thay đổi và bỏ ngoại lệ','Ghi lại giá trị ban đầu. Chọn cơ sở trong cây trước khi mở Change value. Đổi giá trị, chọn Review changes rồi Confirm changes. Xem lại dòng đó và chọn Remove override.','Thay đổi riêng cho cơ sở ưu tiên hơn cấu hình cấp trên. Khi gỡ, cơ sở nhận lại giá trị kế thừa. Kiểm tra Audit history trước và sau.'],
    ['Kiểm tra giới hạn theo vai trò','Chọn Approve class updates before posting. So sánh thao tác ở cấp Brand và Centre rồi chuyển Role sang Centre Director.','Thiết lập duyệt bài chỉ cấu hình ở Centre. Giám đốc chỉ quản lý cơ sở của mình. Operations Manager bị giới hạn theo cụm.'],
    ['Xác nhận mặc định và xuất đối chiếu','Mở Who can post class updates → Value by centre. Lọc Not confirmed, kiểm tra giá trị trước khi Confirm default. Chọn Export từ chi tiết.','Trạng thái xác nhận thay đổi sau khi đồng ý. File cho biết giá trị và nguồn theo các cơ sở trong quyền xem.'],
    ['Reference Data · phân tuyến câu hỏi','Với HQ Admin, mở Reference Data → Inquiry categories → New value. Nhập Code, Label và chọn Goes to. Kiểm tra Display order, Parent và JSON nếu có. Thử lưu tên trống hoặc trùng, rồi tạo một tên mới. So sánh với Announcement.','Tên trống hoặc trùng tên đang dùng bị chặn. Inquiry có nơi nhận. Announcement dùng để phân loại thông báo.'],
    ['Ngừng sử dụng và kiểm tra History','Dùng ↑ ↓ để sắp xếp, ⊘ để ngừng sử dụng và ↻ để kích hoạt lại. Xem Audit history để đối chiếu giá trị cũ và mới.','Danh mục ngừng sử dụng không còn để chọn cho mục mới. Fresh Data chỉ xóa danh mục tự tạo, giữ cấu hình và lịch sử.']
  ],
  finance: [
    'HQ Finance hoặc HQ Admin để xuất báo cáo · Centre Director để thử quyền xem',
    'Chọn báo cáo → Chọn kỳ → Chạy → Đối chiếu và xuất',
    ['Report · chạy lần đầu','Chọn Transactions (sample), kỳ 11/2026, giữ tất cả lớp và Run report. Đọc từng hóa đơn rồi so tổng với các cột loại phí.','Mỗi dòng phản ánh dữ liệu hóa đơn của kỳ. Hãy giữ kết quả lần đầu để so sánh khi đổi cách tính.'],
    ['So sánh hai cách xác định kỳ','Bật Apply New Logic rồi Run report lại cùng kỳ. Chuyển sang Billing summary by child.','Transactions mặc định xét ngày hóa đơn. Khi bật, hệ thống xét kỳ tính phí nên hóa đơn xuất khác tháng có thể đổi nhóm. Billing summary theo kỳ tính phí và không có công tắc này.'],
    ['Lọc theo trẻ và đơn vị','Thử tìm một phần tên hoặc mã trẻ, sau đó chọn lớp, trạng thái, Centre hoặc Bill From. Thử từ khóa không khớp rồi bỏ kỳ báo cáo.','Tên và mã hỗ trợ tìm một phần. Số định danh cần nhập đầy đủ. Không khớp cho kết quả trống, thiếu kỳ phải chọn lại.'],
    ['Fee categories · đọc cột phí','Mở Fee categories, xem các khoản thuộc từng nhóm rồi quay lại Report và đối chiếu tên cột.','Dùng bảng này để lý giải khoản phí được cộng vào nhóm nào trước khi đối chiếu tổng.'],
    ['Xuất và kiểm tra Export log','Chạy báo cáo, đổi bộ lọc rồi chọn Export hoặc Export Summary. Kiểm tra file và mở Export log. Đổi sang Centre Director.','Trước khi xuất, báo cáo chạy lại nếu bộ lọc đã đổi. Log ghi người thực hiện, kỳ, bộ lọc và định dạng. Giám đốc chỉ xem dữ liệu cơ sở của mình và không có quyền xuất.']
  ]
};
const css=document.createElement('style');
css.textContent=`
#review-tools{display:flex;gap:8px;flex-wrap:wrap}
#review-tools[hidden],#review-tools button[hidden]{display:none}
#review-panel{color:#24262c;background:white;position:fixed;margin:0;inset:0 0 0 auto;width:min(475px,95vw);height:100dvh;max-height:none;max-width:none;padding:0;border:0;border-left:1px solid #ddd;box-shadow:-8px 0 35px #15233322;font:14px/1.55 Inter,Arial,sans-serif;z-index:2000;box-sizing:border-box}
#review-panel[open]{display:flex;flex-direction:column}
#review-panel header{display:flex;align-items:center;gap:12px;padding:18px 20px;border-bottom:1px solid #eee}
#review-panel header strong{flex:1;font-size:17px}
#review-panel button,#fresh-panel button{border:1px solid #dedede;padding:8px 12px;border-radius:6px;background:white;cursor:pointer;font:inherit;color:inherit}
#review-panel article{overflow:auto;padding:18px 20px}
#review-panel aside{border-radius:9px;padding:14px;background:#fff3f4;color:#942436;margin:12px 0 20px;font-weight:600}
#review-panel details{border-bottom:1px solid #e5e5e5;padding:12px 0}
#review-panel summary{cursor:pointer;font-weight:600;list-style:none;display:flex;gap:10px;align-items:baseline}
#review-panel summary:after{content:'+';margin-left:auto}
#review-panel details[open] summary:after{content:'−'}
#review-panel summary span{color:#af2940;font-size:12px}
#review-panel p{margin:10px 0 4px;padding-left:25px}
#review-panel .expected{background:#eff8f5;padding:10px 12px;color:#15584b;border-radius:6px;margin-left:24px}
#review-panel footer{padding:14px 20px;border-top:1px solid #eee;display:flex;justify-content:space-between}
#fresh-panel{margin:auto;color:#262626;max-width:min(430px,92vw);border:0;border-radius:14px;padding:24px;line-height:1.55;font-size:14px}
#fresh-panel::backdrop{background:#15192366}
#fresh-panel p{margin:14px 0}
#fresh-panel footer{display:flex;gap:10px;justify-content:flex-end}
#fresh-panel .confirm{background:#b82840;color:white;border-color:#b82840}
#fresh-panel button:disabled{opacity:.5;cursor:default}
#fresh-panel section{background:#f6f6f7;padding:12px;border-radius:8px}
#fresh-panel section div{display:flex;justify-content:space-between}
`;
document.head.append(css);
const tools=document.createElement('div');
tools.id='review-tools';
tools.innerHTML='<button class="requirements-trigger" id="fresh-data">Fresh Data</button><button class="requirements-trigger" id="open-guide">Hướng dẫn</button>';
document.querySelector('#requirements-button').before(tools);
const guide=document.createElement('dialog'), fresh=document.createElement('dialog');
guide.id='review-panel'; fresh.id='fresh-panel';
guide.lang=fresh.lang='vi';
guide.setAttribute('aria-labelledby','guide-title');
fresh.setAttribute('aria-label','Fresh Data');
document.body.append(guide,fresh);
const cache={};
const done = new Set();
function showGuide(){
  const [role,flow,...cases]=guides[active];
  const previous=guide.querySelector('article');
  if(previous) cache[previous.dataset.key]={top:previous.scrollTop,open:[...previous.querySelectorAll('details')].map(d=>d.open)};
  const state=cache[active];
  guide.innerHTML='<header><strong id="guide-title">'+S6[active][1]+'</strong><button aria-label="Đóng">×</button></header>'+
    '<article data-key="'+active+'"><b>Vai trò</b><br>'+role+'<aside>'+flow+'</aside><b id="review-count"></b>'+
    cases.map(([title,steps,result],i)=>'<details '+((state?state.open[i]:i===0)?'open':'')+'><summary><span>'+String(i+1).padStart(2,'0')+'</span>'+title+'</summary><p>'+steps+'</p><p class="expected"><b>Kết quả cần thấy</b><br>'+result+'</p><label style="display:block;margin:10px 0 0 24px;cursor:pointer"><input type="checkbox" '+(done.has(active+i)?'checked':'')+'> Đã kiểm tra</label></details>').join('')+
    '</article><footer><button>Mở tất cả</button><button>Thu gọn</button><button>Thử trên màn hình</button></footer>';
  const progress=()=>guide.querySelector('#review-count').textContent='Đã kiểm tra '+cases.filter((_,i)=>done.has(active+i)).length+' / '+cases.length+' tình huống trong phiên này';
  guide.querySelectorAll('input').forEach((el,i)=>el.onchange=()=>{
    if(el.checked)done.add(active+i);else done.delete(active+i);
    progress();
  });
  progress();
  const [close,expand,collapse,tryIt]=guide.querySelectorAll('button');
  close.onclick=tryIt.onclick=()=>guide.close();
  expand.onclick=collapse.onclick=e=>guide.querySelectorAll('details').forEach(d=>d.open=e.target===expand);
  if(!guide.open) guide.show();
  guide.querySelector('article').scrollTop=state?.top||0;
}
const reset=tools.querySelector('#fresh-data');
tools.querySelector('#open-guide').onclick=showGuide;
function syncTools(){
  tools.hidden=!guides[active];
  reset.hidden=!['visits','holidays','comms'].includes(active);
  if(guide.open) tools.hidden?guide.close():showGuide();
}
document.addEventListener('click',e=>{if(e.target.closest('[data-pane]'))syncTools()});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && guide.open && !fresh.open)guide.close()});
syncTools();
reset.onclick=()=>{
  guide.close();
  const comms=active==='comms';
  const targets=comms?['comms']:['holidays','visits'];
  const busy=()=>targets.some(k=>frames[k].contentDocument?.querySelector('.overlay,[aria-modal=true]'));
  fresh.innerHTML='<h2>Fresh Data</h2><p>'+(comms?'Chỉ dọn danh mục bạn đã thêm trong Communication settings.':'Dọn dữ liệu bạn đã tạo hoặc nhập trong cả Holidays và Visit calendar. Hoàn tác ảnh hưởng của các bản ghi này lên lịch mẫu.')+'</p><section></section><p>Áp dụng cho mọi vai trò demo trên trình duyệt này. Giữ dữ liệu mẫu, lịch sử và bình luận GitHub. Không thể hoàn tác.</p><p role="alert"></p><footer><button autofocus>Đóng</button><button class="confirm" disabled>Xóa dữ liệu thử</button></footer>';
  const [cancel,ok]=fresh.querySelectorAll('button'), alert=fresh.querySelector('[role=alert]');
  cancel.onclick=()=>fresh.close();
  fresh.showModal();
  try{
    if(busy()) throw new Error('Hãy đóng biểu mẫu đang mở ở '+(comms?'Communication settings':'Holidays hoặc Visit calendar')+' trước khi dọn.');
    const preview=frames[active].contentWindow.previewFreshData();
    fresh.querySelector('section').innerHTML=preview.rows.map(([label,n])=>'<div>'+label+'<b>'+n+'</b></div>').join('');
    ok.disabled=!preview.rows.some(([,n])=>n);
    if(ok.disabled) alert.textContent='Không có bản ghi mới cần dọn.';
    else cancel.textContent='Hủy';
    ok.onclick=()=>{
      try{preview.commit();fresh.close()}catch(err){alert.textContent=err.message;ok.disabled=true}
    };
  }catch(err){alert.textContent=err.message}
};
})();
