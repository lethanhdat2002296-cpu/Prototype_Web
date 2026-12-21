// Sprint 6 reviewer walkthroughs. Each case pairs actions with an observable result.
(() => {
const guides = {
  holidays: [
    'HQ Admin quản lý ngày nghỉ lễ · Các vai trò khác chỉ xem theo quốc gia của cơ sở',
    'Lọc theo năm và quốc gia → Kiểm tra ảnh hưởng → Lưu → Đối chiếu với Lịch',
    ['Xem danh mục','Lọc Singapore năm 2026. Mở chi tiết Deepavali rồi đổi sang Centre Director.','Lịch sử có hai lần sửa tên. Giám đốc tại Singapore chỉ xem được các ngày lễ áp dụng cho Singapore.'],
    ['Kiểm tra trước khi lưu','Chọn Tạo mới, chọn Singapore và Malaysia, chọn ngày làm việc sắp tới có lượt tham quan và sự kiện trên Lịch.','Danh sách chỉ gồm khung giờ còn trống hoặc đã đặt. Chọn Giữ để bảo toàn khung giờ và lượt đã đặt. Chọn Hủy để hủy cả hai. Sự kiện giữ nguyên.'],
    ['Ngày trùng và ngày đã qua','Thử chọn khoảng ngày trùng một ngày lễ khác cùng quốc gia, sau đó mở sửa một ngày lễ đã qua.','Trùng ngày có cảnh báo nhưng vẫn lưu được. Ngày lễ đã bắt đầu chỉ sửa được tên và ghi chú.'],
    ['Sao chép sang năm sau','Chọn nhiều dòng, mở bản xem trước, chỉnh lại ngày Tết, bỏ chọn một dòng và lưu.','Chỉ các dòng hợp lệ đang chọn được tạo. Bản gốc giữ nguyên. Nếu sao chép 29/02 thì phải nhập ngày thay thế.'],
    ['Xóa ngày lễ','Xóa một ngày lễ chưa diễn ra và kiểm tra Lịch cùng Lịch sử.','Ngày lễ biến mất khỏi lịch. Lịch sử vẫn ghi nhận lần xóa. Khung giờ và lượt tham quan đã hủy không được khôi phục.']
  ],
  visits: [
    'Chọn vai trò để xem lịch theo phạm vi được cấp quyền.',
    'Xem lịch → Lọc → Mở chi tiết',
    ['Đọc lịch tuần có nhiều hoạt động','Chọn Today → Week. Lọc Centre còn Small Wonder Tampines. Đọc từ trên xuống theo giờ bắt đầu, bấm tiêu đề ngày để vào Day.','Mỗi thẻ ghi khoảng giờ thực tế. Chiều cao thẻ phụ thuộc nội dung. Các mục cùng giờ nằm dưới nhau. Nét đứt là slot còn chỗ, nền gạch chéo là thời gian không đặt được hoặc có cơ sở nghỉ.'],
    ['Lọc theo người phụ trách','Chọn Host rồi chuyển qua Day, Week, Month và Agenda. Bỏ Host rồi chọn Event và Public holiday.','Khi lọc theo Host, chỉ lượt tham quan và khung giờ còn trống của người đó được hiển thị.'],
    ['So sánh Day, Week, Month, Agenda','Dùng ‹ và › để đổi kỳ. Ở Month chọn + more của ngày đông lịch. Chuyển sang Agenda và kiểm tra các dòng theo ngày.','Day mở đúng ngày đã chọn. Agenda liệt kê giờ, cơ sở, người phụ trách và trạng thái. Event, Holiday và sinh nhật mở được chi tiết. Tour, Trial, Open day và slot chỉ để xem.'],
  ],
  events: [
    'Centre Director, Centre Admin hoặc HQ Admin để quản lý. Teacher tạo Event, Learning journey và Other.',
    'Lọc danh mục → Tạo sự kiện → Kiểm tra lịch → Xuất danh sách',
    ['Tìm sự kiện','Kết hợp cơ sở, loại, khoảng ngày, trạng thái và tiêu đề. Chọn một dòng để xem.','Kết quả gồm cả sự kiện đã hủy khi chọn mọi trạng thái.'],
    ['Thêm sự kiện','Chọn Staff training, nhập tên và thời gian. Thử đổi người phụ trách.','Đối tượng cố định là nhân viên. Người tạo được chọn làm người phụ trách mặc định.'],
    ['Kiểm tra khung giờ','Chọn khung giờ trùng slot còn trống. Chọn Lưu và thử giữ hoặc hủy.','Slot đã hủy không tự khôi phục khi sửa thời gian hoặc hủy sự kiện.'],
    ['Hủy và xuất','Mở ⋯ trên một sự kiện sắp tới, chọn hủy và nhập lý do. Lọc trạng thái đã hủy rồi xuất.','Sự kiện rời lịch, vẫn xem được trong danh mục và có trong file xuất theo bộ lọc.']
  ],
  pickup: [
    'Centre Director · Tampines hoặc School Admin để duyệt · Teacher để kiểm tra kết quả',
    'Tìm yêu cầu → Xác minh → Quyết định → Kiểm tra trong hồ sơ trẻ',
    ['Xác minh một yêu cầu','Mở My approvals hoặc Hồ sơ trẻ → Relationship để xem yêu cầu Pending. Mở ⋯ → View, đối chiếu ảnh, quan hệ và giấy tờ.','Chỉ thấy yêu cầu thuộc cơ sở được phân quyền. Giấy tờ che phần đầu. Ghi lại tên trẻ và lớp để kiểm tra sau khi duyệt.'],
    ['Duyệt một hoặc nhiều người','Chọn Approve, thử Cancel trước rồi xác nhận lại. Với nhiều yêu cầu Pending, tích từng dòng và chọn Approve selected.','Cancel giữ trạng thái cũ. Sau khi duyệt, yêu cầu rời danh sách chờ. Mở Hồ sơ trẻ → Quan hệ để kiểm tra trạng thái đã duyệt.'],
    ['Từ chối và xem lịch sử','Chọn Reject trên yêu cầu khác. Để trống lý do rồi thử lại với “Ảnh giấy tờ chưa rõ”. Mở My approvals → History.','Không thể từ chối khi chưa nhập lý do. Sau khi lưu, người này không xuất hiện trong danh sách được đón. Lịch sử ghi quyết định và lý do.'],
    ['Kiểm tra góc nhìn giáo viên','Trong Hồ sơ trẻ, chọn Teacher · K1 Sunflowers và mở Quan hệ của Emma Tan.','Giáo viên chỉ thấy người đã duyệt của trẻ trong lớp mình, kèm ảnh hoặc nhãn Chưa có ảnh. Không có thao tác duyệt hoặc từ chối.'],
    ['Thêm mối quan hệ','Mở Relationship → Add pickup person. Chọn Parent/guardian và bỏ chọn Pickup. Thử lại với Authorised pickup.','Chỉ người có vai trò Pickup đã được duyệt mới có quyền đón trẻ.'],
    ['Thu hồi quyền đón','Mở Parents App, chọn người đón của Emma hoặc Mia Tan rồi xác nhận gỡ. Trong Relationship, dùng Remove pickup role rồi mở Parents App để xác nhận hoặc từ chối.','Phụ huynh tự gỡ có hiệu lực ngay. Centre yêu cầu xóa thì trạng thái giữ nguyên đến khi phụ huynh xác nhận.']
  ],
  child: [
    'Centre Director để xem đủ các tab · thử lại với Teacher và Enrichment Trainer',
    'Chọn trẻ → Mở tab nghiệp vụ → Đối chiếu chi tiết → Kiểm tra quyền',
    ['Thông tin ghi danh','Mở hồ sơ Emma Tan. Đối chiếu lần chuyển lớp và chuyển cơ sở.','Mỗi thay đổi nằm trong cùng một bảng, mới nhất ở trên.'],
    ['Enrichment · lớp nào còn học?','Xem All, Current và Past. Đổi sang Enrichment Trainer.','Các lớp sắp theo lần thay đổi mới nhất. Trainer chỉ xem được lớp mình phụ trách.'],
    ['Điểm danh trong ngày','Mở ngày có nghỉ phép hoặc tạm ra ngoài.','Đối chiếu giờ vào, giờ ra, Leave và Temp-Out.'],
    ['Finance · phụ huynh còn phải trả gì?','Xem tổng dư, việc cần làm, hóa đơn, GIRO/CDA, trợ cấp và lịch thanh toán. Chọn một hóa đơn để tra cứu.','Đối chiếu khoản còn nợ theo hóa đơn với số tổng. Đổi sang Teacher để kiểm tra tab Finance bị ẩn.'],
    ['Communication · phụ huynh đã nhận gì?','Xem Announcements, Messages, Inquiries, Surveys & consents và Notifications. Chọn từng người giám hộ nếu có bộ lọc.','Phân biệt tin đã gửi, trao đổi hai chiều và việc chờ phản hồi. Các tab này dùng để tra cứu.'],
    ['Relationship · vai trò của người liên hệ','Chọn một trẻ và mở Relationship. Xem các vai trò trên cùng một dòng. Dùng menu ⋯ của dòng chờ duyệt để duyệt hoặc từ chối.','Một người có thể có nhiều vai trò. Dấu gạch ngang là vai trò không cần duyệt. Khi phụ huynh xác nhận gỡ quyền đón, các vai trò khác vẫn giữ nguyên.']
  ],
  comms: [
    'HQ Admin quản lý cả 6 centre. Centre Director tại Small Wonder Tampines có hai chế độ để thử quyền xem và quyền sửa, xoá.',
    'System Administration → Communication settings → Chọn tab → Thêm hoặc sửa → Review changes → Confirm',
    ['US-001 · Tải ảnh · FR-001–004','Chọn Add setting. Gõ để tìm Country, chọn Singapore, để trống Centre rồi xem lại. Quay lại và chọn hai centre.','Lần đầu có 4 centre, lần sau chỉ có 2. Khi bật, ngày bật là ngày lưu. Thiếu Country sẽ báo lỗi (VAL-001).'],
    ['US-002 · Thích bài đăng · FR-005–008','Chọn Post likes. Mở Edit từ menu của một dòng, tắt và xác nhận. Bật lại.','Country và Centre chỉ đọc. Chỉ bài đăng từ ngày bật lại mới được thích. Cài đặt tải ảnh không đổi.'],
    ['US-003 · Thời hạn link · FR-009–013','Mở View tại Agape Clementi để tạo link mẫu. Sửa thời hạn, thử nhập 0 rồi đổi sang 3 ngày.','VAL-003 yêu cầu số nguyên dương. Link đã chia sẻ giữ hạn cũ, kể cả sau khi xoá cài đặt.'],
    ['BR-003 · Xoá bản ghi','Ở Photo downloads, chọn Small Wonder Tampines. Thử huỷ, sau đó xác nhận xoá. Chọn nhiều dòng để thử xoá hàng loạt.','Dòng đã xoá biến mất khỏi danh sách. Hệ thống ngầm cho phép tải ảnh, thích mọi bài đăng hoặc áp dụng 7 ngày cho link mới, tuỳ cài đặt đã xoá. Centre Director chỉ xem không có thao tác xoá (VAL-002).'],
    ['BR-004 · Lịch sử','Mở History từ một dòng. Mở Change log, lọc theo Setting, Country, Centre và Action.','History chỉ có thay đổi của dòng đó. Change log tổng hợp cả ba cài đặt, mới nhất trước. Khi xoá, giá trị mới là mặc định.'],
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
  reset.hidden=!['visits','events','holidays','comms'].includes(active);
  if(guide.open) tools.hidden?guide.close():showGuide();
}
document.addEventListener('click',e=>{if(e.target.closest('[data-pane]'))syncTools()});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && guide.open && !fresh.open)guide.close()});
syncTools();
reset.onclick=()=>{
  guide.close();
  const comms=active==='comms';
  const targets=comms?['comms']:['holidays','visits','events'];
  const busy=()=>targets.some(k=>frames[k].contentDocument?.querySelector('.overlay,[aria-modal=true]'));
  fresh.innerHTML='<h2>Fresh Data</h2><p>'+(comms?'Chỉ dọn danh mục bạn đã thêm trong Communication settings.':'Dọn dữ liệu bạn đã tạo trong cả Public Holidays, Danh mục sự kiện và Calender. Hoàn tác ảnh hưởng của các bản ghi này lên lịch mẫu.')+'</p><section></section><p>Áp dụng cho mọi vai trò demo trên trình duyệt này. Giữ dữ liệu mẫu, lịch sử và bình luận GitHub. Không thể hoàn tác.</p><p role="alert"></p><footer><button autofocus>Đóng</button><button class="confirm" disabled>Xóa dữ liệu thử</button></footer>';
  const [cancel,ok]=fresh.querySelectorAll('button'), alert=fresh.querySelector('[role=alert]');
  cancel.onclick=()=>fresh.close();
  fresh.showModal();
  try{
    if(busy()) throw new Error('Hãy đóng biểu mẫu đang mở ở '+(comms?'Communication settings':'Public Holidays, Danh mục sự kiện hoặc Calender')+' trước khi dọn.');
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

// FRS-S6-08: keep the same story headings for existing review comments.
if(typeof sourceRequirements!=='undefined'){
  Object.assign(sourceRequirements.comms, {url:'https://docs.google.com/document/d/1sBlkukLA9h1Yg2-mWjKwB6lFzN9hFwk7/edit', source:'https://docs.google.com/document/d/1sBlkukLA9h1Yg2-mWjKwB6lFzN9hFwk7/edit', stories:[
  {
    "heading": "6.1 BBA-180: US-001 - Cài đặt cho phép tải ảnh",
    "US": [
      "Là HQ Admin, tôi muốn bật / tắt việc phụ huynh tải ảnh của bài đăng cho cả country hoặc cho từng centre, để ảnh được tải về đúng quy định của từng nơi."
    ],
    "FR": [
      "FR-001",
      "Hệ thống phải hiển thị cài đặt Cho phép tải ảnh của từng centre đã cấu hình gồm giá trị hiện tại, ngày bật, người đổi gần nhất và thời điểm.",
      "FR-002",
      "Hệ thống phải cho bật / tắt Cho phép tải ảnh cho cả country hoặc cho từng centre của country.",
      "FR-003",
      "Hệ thống phải hiển thị lịch sử thay đổi của cài đặt Cho phép tải ảnh.",
      "FR-004",
      "Hệ thống phải cho xoá cài đặt Cho phép tải ảnh của một hoặc nhiều centre."
    ],
    "FLOW": [
      "Functional Flow - Main",
      "HQ Admin mở Settings › Communication › Cho phép tải ảnh. Hệ thống hiển thị giá trị của từng centre (FR-001).",
      "HQ Admin chọn country; chọn thêm centre khi cấu hình riêng cho centre. HQ Admin bật / tắt công tắc và lưu (FR-002, BR-001).",
      "Hệ thống lưu giá trị cho các centre áp dụng; với giá trị Bật, ghi ngày bật là ngày lưu. Hệ thống ghi lịch sử (FR-002, BR-002, BR-004).",
      "HQ Admin mở lịch sử. Hệ thống hiển thị các lần thay đổi, mới nhất trước (FR-003, BR-004).",
      "Functional Flow - Alternative",
      "HQ Admin chỉ chọn country, không chọn centre. Hệ thống áp giá trị cho mọi centre của country đó (FR-002, BR-001).",
      "Phụ huynh mở bài đăng có ngày đăng từ ngày bật trở đi khi cài đặt của centre đang bật. Parents App hiển thị chức năng tải ảnh (BR-002).",
      "Phụ huynh mở bài đăng có ngày đăng trước ngày bật, hoặc cài đặt của centre đang tắt. Parents App không hiển thị chức năng tải ảnh (BR-002).",
      "HQ Admin chọn Xoá ở một dòng, hoặc chọn nhiều dòng rồi chọn Xoá. Hệ thống hiển thị hộp xác nhận. HQ Admin xác nhận; hệ thống xoá cài đặt của các centre đã chọn, đưa centre về giá trị mặc định và ghi lịch sử (FR-004, BR-003, BR-004).",
      "HQ Admin chọn Huỷ ở hộp xác nhận. Hệ thống đóng hộp xác nhận, không xoá (FR-004).",
      "Functional Flow - Exceptions",
      "Chưa chọn country, hoặc người dùng không có quyền với country, centre đã chọn. Hệ thống không lưu và báo lỗi (VAL-001).",
      "Người dùng không có quyền xoá cài đặt của centre đã chọn. Hệ thống không xoá và báo lỗi (VAL-002)."
    ],
    "BR": [
      "BR-001",
      "Cài đặt web chỉ đặt ở cấp country hoặc centre. Lưu khi chỉ chọn country: giá trị áp cho mọi centre của country đó. Lưu khi chọn centre: giá trị chỉ áp cho các centre đã chọn.",
      "BR-002",
      "Khi bật, phụ huynh tải được ảnh của bài đăng có ngày đăng từ ngày bật trở đi; bài đăng trước ngày bật không tải được. Khi tắt, phụ huynh không tải được ảnh của mọi bài đăng. Bật lại sau khi tắt: ngày bật là ngày bật lại. Ví dụ: centre C1 bật ngày 21/12/2026; bài đăng từ 21/12 tải được, bài 19/12, 20/12 không tải được; ngày 25/12/2026 C1 tắt thì không bài đăng nào tải được.",
      "BR-003",
      "Danh sách chỉ hiển thị các cài đặt đã lưu. Sau khi xác nhận xoá một hoặc nhiều bản ghi, các dòng đã xoá biến mất. Khi không có bản ghi, hệ thống ngầm cho phép tải ảnh và thích mọi bài đăng, thời hạn link mới là 7 ngày. Thao tác xoá được ghi lịch sử theo BR-004 với giá trị mới là giá trị mặc định.",
      "BR-004",
      "Mỗi lần đổi cài đặt web được ghi lịch sử gồm cài đặt, country / centre, giá trị cũ, giá trị mới, người đổi và thời điểm. Lịch sử chỉ xem, không sửa, không xoá."
    ],
    "VAL": [
      "VAL-001",
      "Chưa chọn country; người dùng không có quyền với country, centre đã chọn.\nKhông lưu. Hiển thị lỗi dưới trường Country / Centre.",
      "VAL-002",
      "Xoá cài đặt của centre mà người dùng không có quyền.\nKhông xoá. Hiển thị “Bạn không có quyền xoá cài đặt của centre này.”"
    ],
    "UI": [
      "BBA-180: UI-US-001-01 - Settings › Communication › Cho phép tải ảnh",
      "Country · Chọn · Có · — · VAL-001; BR-001 · Chỉ country trong phạm vi người dùng.",
      "Centre · Chọn nhiều · Không · Trống · VAL-001; BR-001 · Centre của country đã chọn. Để trống thì áp cho mọi centre của country.",
      "Cho phép tải ảnh · Công tắc · — · Bật · BR-002 · Bật thì áp cho bài đăng từ ngày bật; tắt thì áp cho mọi bài đăng.",
      "Lịch sử · Nút · — · — · FR-003; BR-004 · Mở danh sách các lần thay đổi, mới nhất trước.",
      "Xoá · Mục trong menu của dòng; nút khi chọn nhiều dòng · — · Chỉ với bản ghi đã lưu · FR-004; BR-003; VAL-002 · Mở hộp xác nhận “Xoá cài đặt của {số} centre? Các bản ghi sẽ bị xoá. Hệ thống tự áp dụng giá trị mặc định.” với nút Huỷ, Xoá."
    ],
    "DATA": [
      "DATA-001",
      "Lưu cài đặt Cho phép tải ảnh theo centre: giá trị, ngày bật, người đổi, thời điểm. Khi xoá, bỏ giá trị do người dùng đặt của centre và dùng giá trị mặc định (BR-003). Ghi lịch sử theo BR-004."
    ],
    "AC": [
      "AC-001",
      "Given: Country Singapore có centre C1, C2, C3.\nWhen: HQ Admin chọn Singapore, không chọn centre, tắt Cho phép tải ảnh và lưu.\nThen: C1, C2, C3 hiển thị Tắt; lịch sử có dòng thay đổi của từng centre.\nRule: FR-002; BR-001; BR-004; DATA-001",
      "AC-002",
      "Given: C1, C2, C3 đang Tắt.\nWhen: HQ Admin chọn Singapore và centre C1, bật Cho phép tải ảnh và lưu ngày 21/12/2026.\nThen: C1 hiển thị Bật, ngày bật 21/12/2026; C2, C3 giữ Tắt.\nRule: FR-001; FR-002; BR-001; BR-002",
      "AC-003",
      "Given: C1 bật ngày 21/12/2026. C1 có bài đăng ngày 19/12, 20/12, 21/12, 22/12.\nWhen: Phụ huynh của C1 mở từng bài đăng ngày 22/12.\nThen: Bài 21/12, 22/12 có chức năng tải ảnh; bài 19/12, 20/12 không có.\nRule: BR-002",
      "AC-004",
      "Given: Như AC-003; ngày 25/12/2026 C1 tắt.\nWhen: Phụ huynh của C1 mở bài 21/12 và 22/12 ngày 26/12.\nThen: Không bài nào có chức năng tải ảnh.\nRule: BR-002",
      "AC-005",
      "Given: HQ Admin chưa chọn country.\nWhen: Lưu cài đặt.\nThen: Không lưu; hiển thị lỗi dưới trường Country / Centre.\nRule: VAL-001",
      "AC-006",
      "Given: Cài đặt của C1 đã đổi 2 lần.\nWhen: Mở lịch sử.\nThen: Hiển thị 2 dòng, mới nhất trước; không có nút sửa, xoá.\nRule: FR-003; BR-004",
      "AC-007",
      "Given: C1 có Cho phép tải ảnh = Tắt do HQ Admin đặt.\nWhen: HQ Admin chọn Xoá ở dòng C1 và xác nhận.\nThen: Dòng C1 biến mất khỏi danh sách; phụ huynh của C1 tải được ảnh của mọi bài đăng; lịch sử có dòng Xoá: giá trị cũ Tắt, giá trị mới Bật.\nRule: FR-004; BR-003; BR-004; DATA-001",
      "AC-008",
      "Given: C1, C2 có cài đặt do HQ Admin đặt.\nWhen: HQ Admin chọn dòng C1, C2, chọn Xoá rồi chọn Huỷ; sau đó chọn Xoá lại và xác nhận.\nThen: Lần chọn Huỷ: không xoá. Lần xác nhận: hai dòng C1, C2 biến mất, hệ thống ngầm cho phép tải ảnh.\nRule: FR-004; BR-003",
      "AC-009",
      "Given: C3 chưa cấu hình tải ảnh.\nWhen: HQ Admin mở danh sách.\nThen: C3 không có trong danh sách. Phụ huynh vẫn tải được ảnh của mọi bài đăng.\nRule: BR-003",
      "AC-010",
      "Given: Centre Director của C1 không được cấp quyền cài đặt cấp centre.\nWhen: Chọn Xoá ở dòng C1 và xác nhận.\nThen: Không xoá; hiển thị “Bạn không có quyền xoá cài đặt của centre này.”\nRule: VAL-002"
    ]
  },
  {
    "heading": "6.2 BBA-180: US-002 - Cài đặt cho phép thích bài đăng",
    "US": [
      "Là HQ Admin, tôi muốn bật / tắt việc phụ huynh thích bài đăng cho cả country hoặc cho từng centre, để trao đổi với phụ huynh đúng thói quen của từng nơi."
    ],
    "FR": [
      "FR-005",
      "Hệ thống phải hiển thị cài đặt Cho phép thích bài đăng của từng centre đã cấu hình gồm giá trị hiện tại, ngày bật, người đổi gần nhất và thời điểm.",
      "FR-006",
      "Hệ thống phải cho bật / tắt Cho phép thích bài đăng cho cả country hoặc cho từng centre của country.",
      "FR-007",
      "Hệ thống phải hiển thị lịch sử thay đổi của cài đặt Cho phép thích bài đăng.",
      "FR-008",
      "Hệ thống phải cho xoá cài đặt Cho phép thích bài đăng của một hoặc nhiều centre."
    ],
    "FLOW": [
      "Functional Flow - Main",
      "HQ Admin mở Settings › Communication › Cho phép thích bài đăng. Hệ thống hiển thị giá trị của từng centre (FR-005).",
      "HQ Admin chọn country; chọn thêm centre khi cấu hình riêng cho centre. HQ Admin bật / tắt công tắc và lưu (FR-006, BR-001).",
      "Hệ thống lưu giá trị cho các centre áp dụng; với giá trị Bật, ghi ngày bật là ngày lưu. Hệ thống ghi lịch sử (FR-006, BR-004, BR-005).",
      "HQ Admin mở lịch sử. Hệ thống hiển thị các lần thay đổi, mới nhất trước (FR-007, BR-004).",
      "Functional Flow - Alternative",
      "HQ Admin chỉ chọn country, không chọn centre. Hệ thống áp giá trị cho mọi centre của country đó (FR-006, BR-001).",
      "Phụ huynh mở bài đăng có ngày đăng từ ngày bật trở đi khi cài đặt của centre đang bật. Parents App hiển thị nút thích (BR-005).",
      "Phụ huynh mở bài đăng có ngày đăng trước ngày bật, hoặc cài đặt của centre đang tắt. Parents App không hiển thị nút thích (BR-005).",
      "HQ Admin chọn Xoá ở một dòng, hoặc chọn nhiều dòng rồi chọn Xoá. Hệ thống hiển thị hộp xác nhận. HQ Admin xác nhận; hệ thống xoá cài đặt của các centre đã chọn, đưa centre về giá trị mặc định và ghi lịch sử (FR-008, BR-003, BR-004).",
      "HQ Admin chọn Huỷ ở hộp xác nhận. Hệ thống đóng hộp xác nhận, không xoá (FR-008).",
      "Functional Flow - Exceptions",
      "Chưa chọn country, hoặc người dùng không có quyền với country, centre đã chọn. Hệ thống không lưu và báo lỗi (VAL-001).",
      "Người dùng không có quyền xoá cài đặt của centre đã chọn. Hệ thống không xoá và báo lỗi (VAL-002)."
    ],
    "BR": [
      "BR-005",
      "Khi bật, phụ huynh thích được bài đăng có ngày đăng từ ngày bật trở đi; bài đăng trước ngày bật không hiển thị nút thích. Khi tắt, mọi bài đăng không hiển thị nút thích. Bật lại sau khi tắt: ngày bật là ngày bật lại. Phạm vi áp dụng theo BR-001; lịch sử theo BR-004."
    ],
    "UI": [
      "BBA-180: UI-US-002-01 - Settings › Communication › Cho phép thích bài đăng",
      "Country · Chọn · Có · — · VAL-001; BR-001 · Chỉ country trong phạm vi người dùng.",
      "Centre · Chọn nhiều · Không · Trống · VAL-001; BR-001 · Centre của country đã chọn. Để trống thì áp cho mọi centre của country.",
      "Cho phép thích bài đăng · Công tắc · — · Bật · BR-005 · Bật thì áp cho bài đăng từ ngày bật; tắt thì áp cho mọi bài đăng.",
      "Lịch sử · Nút · — · — · FR-007; BR-004 · Mở danh sách các lần thay đổi, mới nhất trước.",
      "Xoá · Mục trong menu của dòng; nút khi chọn nhiều dòng · — · Chỉ với bản ghi đã lưu · FR-008; BR-003; VAL-002 · Mở hộp xác nhận “Xoá cài đặt của {số} centre? Các bản ghi sẽ bị xoá. Hệ thống tự áp dụng giá trị mặc định.” với nút Huỷ, Xoá."
    ],
    "DATA": [
      "DATA-002",
      "Lưu cài đặt Cho phép thích bài đăng theo centre: giá trị, ngày bật, người đổi, thời điểm. Lưu lượt thích: bài đăng, phụ huynh, thời điểm. Khi xoá, bỏ giá trị do người dùng đặt của centre và dùng giá trị mặc định (BR-003). Ghi lịch sử theo BR-004."
    ],
    "AC": [
      "AC-011",
      "Given: Country Singapore có centre C1, C2, C3.\nWhen: HQ Admin chọn Singapore, không chọn centre, bật Cho phép thích bài đăng và lưu.\nThen: C1, C2, C3 hiển thị Bật; lịch sử có dòng thay đổi của từng centre.\nRule: FR-005; FR-006; FR-007; BR-001; BR-004; DATA-002",
      "AC-012",
      "Given: C1 bật ngày 21/12/2026. C1 có bài đăng ngày 20/12 và 22/12.\nWhen: Phụ huynh của C1 mở hai bài đăng ngày 22/12.\nThen: Bài 22/12 có nút thích; bài 20/12 không có.\nRule: FR-006; BR-005",
      "AC-013",
      "Given: Như AC-012; ngày 25/12/2026 C1 tắt.\nWhen: Phụ huynh của C1 mở bài 22/12 ngày 26/12.\nThen: Bài 22/12 không có nút thích.\nRule: BR-005",
      "AC-014",
      "Given: C1 có Cho phép thích bài đăng = Tắt do HQ Admin đặt.\nWhen: HQ Admin chọn Xoá ở dòng C1 và xác nhận.\nThen: Dòng C1 biến mất khỏi danh sách; mọi bài đăng của C1 có nút thích; lịch sử có dòng Xoá.\nRule: FR-008; BR-003; BR-004; DATA-002"
    ]
  },
  {
    "heading": "6.3 BBA-180: US-003 - Cài đặt thời hạn hiệu lực link",
    "US": [
      "Là HQ Admin, tôi muốn đặt thời hạn hiệu lực cho link nhà trường chia sẻ, cho cả country hoặc cho từng centre, để link ảnh và bài đăng chỉ mở được trong thời gian cho phép."
    ],
    "FR": [
      "FR-009",
      "Hệ thống phải hiển thị thời hạn hiệu lực link của từng centre đã cấu hình gồm giá trị, đơn vị, người đổi gần nhất và thời điểm.",
      "FR-010",
      "Hệ thống phải cho nhập thời hạn hiệu lực link theo giờ hoặc theo ngày, cho cả country hoặc cho từng centre của country.",
      "FR-011",
      "Hệ thống phải gắn thời điểm hết hạn cho mỗi link khi nhà trường chia sẻ và chặn mở link đã hết hạn.",
      "FR-012",
      "Hệ thống phải hiển thị lịch sử thay đổi của thời hạn hiệu lực link.",
      "FR-013",
      "Hệ thống phải cho xoá cài đặt Thời hạn hiệu lực link của một hoặc nhiều centre."
    ],
    "FLOW": [
      "Functional Flow - Main",
      "HQ Admin mở Settings › Communication › Thời hạn hiệu lực link. Hệ thống hiển thị giá trị của từng centre (FR-009).",
      "HQ Admin chọn country; chọn thêm centre khi cấu hình riêng cho centre. HQ Admin nhập số, chọn đơn vị Giờ hoặc Ngày và lưu (FR-010, BR-001, BR-006).",
      "Hệ thống lưu giá trị cho các centre áp dụng và ghi lịch sử (FR-010, BR-004).",
      "Nhân viên centre chia sẻ link tới phụ huynh hoặc giáo viên. Hệ thống tạo link và ghi thời điểm hết hạn bằng thời điểm chia sẻ cộng thời hạn đang đặt của centre (FR-011, BR-007).",
      "Người nhận mở link còn hạn. Hệ thống mở nội dung của link (FR-011, BR-007).",
      "Functional Flow - Alternative",
      "Người nhận mở link đã hết hạn. Hệ thống hiển thị “Link đã hết hạn.” (FR-011, BR-007).",
      "HQ Admin đổi thời hạn. Link đã chia sẻ giữ thời điểm hết hạn cũ; link chia sẻ sau thời điểm lưu dùng thời hạn mới (FR-010, BR-008).",
      "HQ Admin mở lịch sử. Hệ thống hiển thị các lần thay đổi, mới nhất trước (FR-012, BR-004).",
      "HQ Admin chọn Xoá ở một dòng, hoặc chọn nhiều dòng rồi chọn Xoá. Hệ thống hiển thị hộp xác nhận. HQ Admin xác nhận; hệ thống xoá cài đặt của các centre đã chọn, đưa centre về giá trị mặc định và ghi lịch sử; link đã chia sẻ giữ thời điểm hết hạn đã ghi (FR-013, BR-003, BR-004, BR-008).",
      "HQ Admin chọn Huỷ ở hộp xác nhận. Hệ thống đóng hộp xác nhận, không xoá (FR-013).",
      "Functional Flow - Exceptions",
      "Thời hạn trống hoặc không phải số nguyên dương. Hệ thống không lưu và báo lỗi (VAL-003).",
      "Chưa chọn country, hoặc người dùng không có quyền với country, centre đã chọn. Hệ thống không lưu và báo lỗi (VAL-001).",
      "Người dùng không có quyền xoá cài đặt của centre đã chọn. Hệ thống không xoá và báo lỗi (VAL-002)."
    ],
    "BR": [
      "BR-006",
      "Thời hạn hiệu lực link nhập theo số giờ hoặc số ngày; người cấu hình chọn đơn vị. Thời hạn áp cho mọi link nhà trường chia sẻ: link tải về, link bài đăng và các link chia sẻ khác.",
      "BR-007",
      "Thời hạn bắt đầu tính khi nhà trường chia sẻ link tới phụ huynh hoặc giáo viên. Thời điểm hết hạn bằng thời điểm chia sẻ cộng thời hạn của centre sở hữu nội dung tại thời điểm chia sẻ. Mỗi lần chia sẻ tạo một link mới với thời điểm hết hạn riêng. Từ thời điểm hết hạn, link không mở được.",
      "BR-008",
      "Đổi thời hạn chỉ áp cho link chia sẻ sau thời điểm lưu; link đã chia sẻ giữ thời điểm hết hạn đã ghi."
    ],
    "VAL": [
      "VAL-003",
      "Thời hạn trống hoặc không phải số nguyên dương.\nKhông lưu. Hiển thị “Nhập số lớn hơn 0.”"
    ],
    "UI": [
      "BBA-180: UI-US-003-01 - Settings › Communication › Thời hạn hiệu lực link",
      "Country · Chọn · Có · — · VAL-001; BR-001 · Chỉ country trong phạm vi người dùng.",
      "Centre · Chọn nhiều · Không · Trống · VAL-001; BR-001 · Centre của country đã chọn. Để trống thì áp cho mọi centre của country.",
      "Thời hạn hiệu lực · Ô nhập số · Có · 7 · VAL-003; BR-006 · —",
      "Đơn vị · Chọn · Có · Ngày · BR-006 · Giờ hoặc Ngày.",
      "Lịch sử · Nút · — · — · FR-012; BR-004 · Mở danh sách các lần thay đổi, mới nhất trước.",
      "Xoá · Mục trong menu của dòng; nút khi chọn nhiều dòng · — · Chỉ với bản ghi đã lưu · FR-013; BR-003; VAL-002 · Mở hộp xác nhận “Xoá cài đặt của {số} centre? Các bản ghi sẽ bị xoá. Hệ thống tự áp dụng giá trị mặc định.” với nút Huỷ, Xoá."
    ],
    "DATA": [
      "DATA-003",
      "Lưu thời hạn hiệu lực link theo centre: giá trị, đơn vị, người đổi, thời điểm; khi xoá, bỏ giá trị do người dùng đặt của centre và dùng giá trị mặc định (BR-003); ghi lịch sử theo BR-004. Với mỗi link: nội dung, loại link, centre, người chia sẻ, người nhận, thời điểm chia sẻ, thời điểm hết hạn."
    ],
    "AC": [
      "AC-015",
      "Given: Thời hạn của C1 là 48 Giờ.\nWhen: Nhân viên C1 chia sẻ link tải về cho phụ huynh lúc 09:00 ngày 21/12/2026; người nhận mở link lúc 08:00 ngày 23/12, rồi lúc 09:01 ngày 23/12.\nThen: Lần mở lúc 08:00 mở được nội dung; lần mở lúc 09:01 hiển thị “Link đã hết hạn.”\nRule: FR-011; BR-006; BR-007; DATA-003",
      "AC-016",
      "Given: Thời hạn của C1 là 7 Ngày. Nhân viên C1 chia sẻ link A lúc 10:00 ngày 01/01/2027.\nWhen: HQ Admin đổi thời hạn của C1 thành 3 Ngày lúc 09:00 ngày 02/01/2027; nhân viên chia sẻ link B lúc 10:00 cùng ngày.\nThen: Link A hết hạn lúc 10:00 ngày 08/01/2027; link B hết hạn lúc 10:00 ngày 05/01/2027. C1 hiển thị 3 Ngày; lịch sử có dòng: giá trị cũ 7 Ngày, giá trị mới 3 Ngày.\nRule: FR-009; FR-010; FR-012; BR-004; BR-007; BR-008",
      "AC-017",
      "Given: HQ Admin đang sửa thời hạn của C1.\nWhen: Nhập 0 và lưu.\nThen: Không lưu; hiển thị “Nhập số lớn hơn 0.”\nRule: VAL-003",
      "AC-018",
      "Given: Thời hạn của C1 là 48 Giờ do HQ Admin đặt. Nhân viên C1 chia sẻ link A lúc 09:00 ngày 21/12/2026.\nWhen: HQ Admin xoá cài đặt của C1 lúc 10:00 cùng ngày; nhân viên chia sẻ link B lúc 11:00.\nThen: Dòng C1 biến mất khỏi danh sách; link A hết hạn lúc 09:00 ngày 23/12/2026; link B hết hạn lúc 11:00 ngày 28/12/2026.\nRule: FR-013; BR-003; BR-008; DATA-003"
    ]
  },
  {
    "heading": "6.4 BBA-180: US-004 - Cho phép sử dụng hình ảnh của trẻ",
    "US": [
      "Là phụ huynh, tôi muốn bật / tắt việc nhà trường sử dụng hình ảnh của con, để kiểm soát hình ảnh cá nhân của con."
    ],
    "FR": [
      "FR-014",
      "Parents App phải cho phụ huynh bật / tắt Cho phép sử dụng hình ảnh của từng trẻ."
    ],
    "FLOW": [
      "Functional Flow - Main",
      "Phụ huynh mở Cài đặt trên Parents App và chọn trẻ. Hệ thống hiển thị giá trị hiện tại (FR-014).",
      "Phụ huynh bật / tắt Cho phép sử dụng hình ảnh và lưu. Hệ thống áp giá trị mới từ thời điểm lưu và ghi lịch sử (FR-014, BR-009, BR-010).",
      "Functional Flow - Alternative",
      "Phụ huynh tắt. Hệ thống không hiển thị ảnh đại diện của trẻ, hiển thị ảnh mặc định; nhà trường không in và không sử dụng được ảnh cá nhân của trẻ (BR-009).",
      "Phụ huynh bật lại. Hệ thống hiển thị lại ảnh đại diện; nhà trường in và sử dụng được ảnh cá nhân của trẻ (BR-009)."
    ],
    "BR": [
      "BR-009",
      "Cho phép sử dụng hình ảnh đặt theo từng trẻ, mặc định Bật. Khi tắt: ảnh đại diện của trẻ không hiển thị, thay bằng ảnh mặc định; nhà trường không in và không sử dụng được ảnh cá nhân của trẻ. Khi bật: ảnh đại diện và ảnh cá nhân của trẻ dùng như bình thường.",
      "BR-010",
      "Mỗi lần phụ huynh đổi cài đặt trên Parents App được ghi lịch sử gồm phụ huynh, trẻ (với cài đặt hình ảnh), cài đặt, giá trị cũ, giá trị mới và thời điểm."
    ],
    "UI": [
      "BBA-180: UI-US-004-01 - Parents App › Cài đặt",
      "Cho phép sử dụng hình ảnh của trẻ · Công tắc theo từng trẻ · — · Bật · BR-009 · —"
    ],
    "DATA": [
      "DATA-004",
      "Lưu Cho phép sử dụng hình ảnh theo trẻ: giá trị, phụ huynh đổi, thời điểm. Ghi lịch sử theo BR-010."
    ],
    "AC": [
      "AC-019",
      "Given: Phụ huynh của Mia tắt Cho phép sử dụng hình ảnh của Mia lúc 10:00 ngày 22/12/2026.\nWhen: Nhân viên centre mở hồ sơ của Mia và chọn in ảnh của Mia lúc 11:00.\nThen: Hồ sơ hiển thị ảnh mặc định; không in được ảnh của Mia; lịch sử ghi lần đổi của phụ huynh.\nRule: FR-014; BR-009; BR-010; DATA-004",
      "AC-020",
      "Given: Như AC-019.\nWhen: Phụ huynh bật lại Cho phép sử dụng hình ảnh của Mia.\nThen: Hồ sơ hiển thị lại ảnh đại diện của Mia; nhân viên in được ảnh của Mia.\nRule: FR-014; BR-009"
    ]
  },
  {
    "heading": "6.5 BBA-180: US-005 - Nhận thông báo",
    "US": [
      "Là phụ huynh, tôi muốn bật / tắt hiển thị thông báo trên màn hình điện thoại, để không bị làm phiền nhưng vẫn xem được thông báo trong Parents App."
    ],
    "FR": [
      "FR-015",
      "Parents App phải cho phụ huynh bật / tắt Nhận thông báo.",
      "FR-016",
      "Parents App phải hiển thị số thông báo đã nhận chưa đọc khi phụ huynh mở app."
    ],
    "FLOW": [
      "Functional Flow - Main",
      "Phụ huynh mở Cài đặt trên Parents App, bật / tắt Nhận thông báo và lưu (FR-015, BR-010, BR-011).",
      "Có thông báo mới khi Nhận thông báo tắt. Hệ thống không hiển thị thông báo trên màn hình điện thoại; thông báo có trong danh sách thông báo của Parents App (BR-011).",
      "Phụ huynh mở Parents App. Hệ thống hiển thị số thông báo đã nhận chưa đọc (FR-016, BR-011).",
      "Functional Flow - Alternative",
      "Phụ huynh tắt Nhận thông báo khi Nhận thông báo trong khoảng thời gian đang bật. Hệ thống tắt Nhận thông báo trong khoảng thời gian theo và giữ khoảng thời gian đã lưu (BR-012).",
      "Phụ huynh bật lại Nhận thông báo. Hệ thống đưa Nhận thông báo trong khoảng thời gian về trạng thái và khoảng thời gian trước khi tắt (BR-012)."
    ],
    "BR": [
      "BR-011",
      "Nhận thông báo mặc định Bật. Khi tắt, thông báo không hiển thị trên màn hình điện thoại; thông báo vẫn có trong danh sách thông báo của Parents App và được tính vào số thông báo chưa đọc.",
      "BR-012",
      "Khi phụ huynh tắt Nhận thông báo, Nhận thông báo trong khoảng thời gian tắt theo và không chỉnh được; hệ thống giữ khoảng thời gian và giờ đã lưu. Khi phụ huynh bật lại Nhận thông báo, Nhận thông báo trong khoảng thời gian trở về đúng trạng thái, khoảng thời gian và giờ trước khi tắt."
    ],
    "UI": [
      "BBA-180: UI-US-004-01 - Parents App › Cài đặt",
      "Nhận thông báo · Công tắc · — · Bật · BR-011; BR-012 · Tắt thì Nhận thông báo trong khoảng thời gian tắt theo và không chỉnh được.",
      "Số thông báo chưa đọc · Nhãn số · — · — · FR-016; BR-011 · Hiển thị khi phụ huynh mở Parents App."
    ],
    "DATA": [
      "DATA-005",
      "Lưu Nhận thông báo theo phụ huynh: giá trị, thời điểm đổi. Ghi lịch sử theo BR-010."
    ],
    "AC": [
      "AC-021",
      "Given: Phụ huynh tắt Nhận thông báo; Parents App có 2 thông báo chưa đọc.\nWhen: Centre gửi announcement; phụ huynh mở Parents App.\nThen: Announcement không hiển thị trên màn hình điện thoại; announcement có trong danh sách thông báo; số thông báo chưa đọc là 3.\nRule: FR-015; FR-016; BR-011; DATA-005",
      "AC-022",
      "Given: Nhận thông báo trong khoảng thời gian đang bật, khoảng Sáng 06:00–09:00.\nWhen: Phụ huynh tắt Nhận thông báo, rồi bật lại.\nThen: Khi tắt: Nhận thông báo trong khoảng thời gian tắt và không chỉnh được. Khi bật lại: Nhận thông báo trong khoảng thời gian bật, khoảng Sáng 06:00–09:00.\nRule: BR-012; BR-013"
    ]
  },
  {
    "heading": "6.6 BBA-180: US-006 - Nhận thông báo trong khoảng thời gian",
    "US": [
      "Là phụ huynh, tôi muốn chọn khoảng thời gian thông báo không hiển thị trên màn hình điện thoại, để không bị làm phiền vào lúc đó."
    ],
    "FR": [
      "FR-017",
      "Parents App phải cho phụ huynh bật / tắt Nhận thông báo trong khoảng thời gian khi Nhận thông báo đang bật.",
      "FR-018",
      "Parents App phải cho phụ huynh chọn khoảng thời gian Sáng, Trưa, Chiều hoặc Tùy chọn và chỉnh giờ bắt đầu, giờ kết thúc."
    ],
    "FLOW": [
      "Functional Flow - Main",
      "Phụ huynh bật Nhận thông báo trong khoảng thời gian (FR-017, BR-013).",
      "Phụ huynh chọn Sáng, Trưa hoặc Chiều. Hệ thống điền giờ mặc định của khoảng đã chọn; phụ huynh chỉnh giờ khi cần và lưu (FR-018, BR-014, BR-010).",
      "Có thông báo phát sinh trong khoảng đã chọn. Hệ thống không hiển thị thông báo trên màn hình điện thoại; thông báo có trong danh sách thông báo của Parents App (BR-015).",
      "Functional Flow - Alternative",
      "Phụ huynh chọn Tùy chọn, nhập giờ bắt đầu, giờ kết thúc bất kỳ và lưu (FR-018, BR-014).",
      "Nhận thông báo đang tắt. Nhận thông báo trong khoảng thời gian tắt và không chỉnh được (FR-017, BR-012, BR-013).",
      "Functional Flow - Exceptions",
      "Thiếu giờ bắt đầu, giờ kết thúc, hoặc giờ bắt đầu bằng giờ kết thúc. Hệ thống không lưu và báo lỗi (VAL-004)."
    ],
    "BR": [
      "BR-013",
      "Nhận thông báo trong khoảng thời gian mặc định Tắt; chỉ chỉnh được khi Nhận thông báo bật.",
      "BR-014",
      "Khoảng thời gian mặc định: Sáng 00:00–10:59; Trưa 11:00–13:59; Chiều 14:00–23:59. Phụ huynh chỉnh được giờ bắt đầu, giờ kết thúc của khoảng đã chọn. Tùy chọn: phụ huynh nhập khoảng bất kỳ; giờ bắt đầu sau giờ kết thúc được hiểu là kéo qua ngày hôm sau (ví dụ 21:00–07:00).",
      "BR-015",
      "Khi bật, thông báo phát sinh trong khoảng đã chọn không hiển thị trên màn hình điện thoại; thông báo vẫn có trong danh sách thông báo của Parents App và được tính vào số thông báo chưa đọc. Ngoài khoảng đã chọn, thông báo hiển thị theo Nhận thông báo."
    ],
    "VAL": [
      "VAL-004",
      "Nhận thông báo trong khoảng thời gian bật nhưng thiếu giờ bắt đầu, giờ kết thúc, hoặc giờ bắt đầu bằng giờ kết thúc.\nKhông lưu. Hiển thị lỗi dưới trường giờ."
    ],
    "UI": [
      "BBA-180: UI-US-004-01 - Parents App › Cài đặt",
      "Nhận thông báo trong khoảng thời gian · Công tắc · — · Tắt · BR-012; BR-013 · Không chỉnh được khi Nhận thông báo tắt.",
      "Khoảng thời gian · Chọn một · Có khi bật · — · BR-014 · Sáng, Trưa, Chiều, Tùy chọn. Chọn Sáng, Trưa hoặc Chiều thì điền giờ mặc định.",
      "Giờ bắt đầu / Giờ kết thúc · Chọn giờ · Có khi bật · Theo khoảng đã chọn · VAL-004; BR-014 · —"
    ],
    "DATA": [
      "DATA-006",
      "Lưu Nhận thông báo trong khoảng thời gian theo phụ huynh: bật / tắt, khoảng đã chọn, giờ bắt đầu, giờ kết thúc, thời điểm đổi. Giữ khoảng và giờ đã lưu khi Nhận thông báo tắt (BR-012). Ghi lịch sử theo BR-010."
    ],
    "AC": [
      "AC-023",
      "Given: Nhận thông báo đang bật.\nWhen: Phụ huynh bật Nhận thông báo trong khoảng thời gian và chọn lần lượt Sáng, Trưa, Chiều.\nThen: Giờ được điền lần lượt 00:00–10:59, 11:00–13:59, 14:00–23:59.\nRule: FR-018; BR-014",
      "AC-024",
      "Given: Phụ huynh chọn Sáng, chỉnh thành 06:00–09:00 và lưu.\nWhen: Có thông báo lúc 07:30 và lúc 09:30.\nThen: Thông báo 07:30 không hiển thị trên màn hình điện thoại, có trong danh sách thông báo; thông báo 09:30 hiển thị trên màn hình điện thoại.\nRule: FR-017; FR-018; BR-015; DATA-006",
      "AC-025",
      "Given: Phụ huynh chọn Tùy chọn 21:00–07:00 và lưu.\nWhen: Có thông báo lúc 22:30.\nThen: Thông báo không hiển thị trên màn hình điện thoại, có trong danh sách thông báo.\nRule: BR-014; BR-015",
      "AC-026",
      "Given: Phụ huynh chọn Tùy chọn.\nWhen: Nhập giờ bắt đầu 21:00, giờ kết thúc 21:00 và lưu.\nThen: Không lưu; hiển thị lỗi dưới trường giờ.\nRule: VAL-004"
    ]
  }
]});
}
