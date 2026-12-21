'use strict';
const EVENT_TYPES = ['Event', 'PTC', 'Learning journey', 'Staff training', 'Other'];
const SG_SW = ['Small Wonder Tampines', 'Small Wonder Bukit Timah'];
const ROLES = {
  enrol: { label: 'Enrolment staff · Small Wonder', centres: SG_SW, events: [] },
  principal: { label: 'Principal · Agape Little Uni', centres: ['Agape Little Uni'], events: [] },
  cd: { label: 'Centre Director · Tampines', centres: ['Small Wonder Tampines'], events: EVENT_TYPES, io: true },
  cadmin: { label: 'Centre Admin · Tampines', centres: ['Small Wonder Tampines'], events: EVENT_TYPES, io: true },
  teacher: { label: 'Teacher · Tampines', centres: ['Small Wonder Tampines'], events: ['Event', 'Learning journey', 'Other'] },
  hq: { label: 'HQ Admin', centres: ALL_CENTRES, events: EVENT_TYPES, io: true }
};
// ---- EN / VI -------------------------------------------------------------
// Screen text is written in English; Vietnamese is applied to the rendered page.
// FRS names (Event, PTC, Learning journey, Staff training, Other, Tour, Trial, Open day, Holiday, Brand, Centre, Host) stay as they are.
const VI = {
  'Learning journey':'Hành trình học tập', 'Other':'Khác', 'Staff training':'Đào tạo nội bộ', 'Active':'Đang hoạt động',
  'Public holiday':'Ngày nghỉ lễ', 'Host*':'Người phụ trách*', 'Select a host':'Chọn người phụ trách',
  'Select a host.':'Vui lòng chọn người phụ trách.',
  'This event changed. Reopen it to continue.':'Sự kiện đã thay đổi. Vui lòng mở lại.',
  'The creator is selected by default. You can choose another staff member.':'Mặc định là người tạo. Bạn có thể chọn nhân viên khác.',
  'Only visits and free slots are shown when filtering by host.':'Khi lọc theo người phụ trách, lịch chỉ hiện lượt tham quan và khung giờ còn trống.',
  'No events match the current filters.':'Không có sự kiện phù hợp với bộ lọc hiện tại.',
  'Enquiry & Enrolment / Visits, Open Days & Trials / Calender': 'Tuyển sinh / Tham quan, Open Day & Trial / Lịch',
  'Calender': 'Lịch', 'Export': 'Xuất', '＋ Add event': '＋ Thêm sự kiện', 'Calendar': 'Lịch', 'History': 'Lịch sử',
  'Clear filters': 'Xoá bộ lọc', 'Today': 'Hôm nay', 'Previous': 'Trước', 'Next': 'Sau', 'Day': 'Ngày', 'Week': 'Tuần', 'Month': 'Tháng', 'Agenda': 'Danh sách',
  'Birthday':'Sinh nhật', 'Slot visit': 'Lượt tham quan', 'Free slot': 'Slot còn trống', 'Not bookable': 'Không đặt được',
  'No calendar items in this period.': 'Không có lịch trong khoảng thời gian này.', 'All day': 'Cả ngày',
  'Time': 'Giờ', 'Item': 'Mục', 'Status': 'Trạng thái', 'Actions': 'Thao tác', 'View': 'Xem', 'Edit': 'Sửa', 'Cancel event': 'Huỷ sự kiện',
  'Available': 'Còn trống', 'Confirmed': 'Đã xác nhận', 'Scheduled': 'Đã lên lịch', 'Attended': 'Đã tham dự', 'Canceled': 'Đã huỷ',
  'Newest first · cancelled events and slot changes are kept here': 'Mới nhất trước · sự kiện đã huỷ và thay đổi Slot được lưu tại đây',
  'Action': 'Thao tác', 'By': 'Người thực hiện', 'When': 'Thời gian', 'Details': 'Chi tiết', 'No changes yet.': 'Chưa có thay đổi.',
  'Added event': 'Thêm sự kiện', 'Edited event': 'Sửa sự kiện', 'Cancelled event': 'Huỷ sự kiện', 'Canceled visit slots': 'Huỷ Slot visit', 'Kept visit slots': 'Giữ Slot visit',
  'Close': 'Đóng', 'Dates': 'Ngày', 'Level': 'Cấp áp dụng', 'Applies to': 'Áp dụng cho', 'Centres in your scope': 'Centre trong phạm vi của bạn',
  'Show to parents': 'Hiển thị cho phụ huynh', 'Note': 'Ghi chú', 'Yes': 'Có', 'No': 'Không',
  'From Administration › Public Holidays. View only here.': 'Lấy từ Quản trị › Ngày nghỉ lễ. Chỉ xem tại đây.',
  'Date': 'Ngày', 'Source': 'Nguồn', 'Child’s date of birth, shown automatically': 'Ngày sinh của trẻ, hệ thống tự hiển thị',
  'Type': 'Loại', 'Audience': 'Đối tượng', 'Description': 'Mô tả', 'Created by': 'Người tạo',
  'Visit slots canceled by this event': 'Slot visit bị huỷ do sự kiện này',
  'They stay Canceled if the event changes dates or is cancelled.': 'Các Slot này giữ Canceled kể cả khi sự kiện đổi ngày hoặc bị huỷ.',
  'This event has taken place and can no longer be edited.': 'Sự kiện đã diễn ra, không sửa được nữa.',
  'You can view this event but not change it.': 'Bạn chỉ xem được sự kiện này, không sửa được.',
  'Staff only': 'Chỉ nhân viên', 'Staff and parents': 'Nhân viên và phụ huynh',
  'Add event': 'Thêm sự kiện', 'Edit event': 'Sửa sự kiện', 'Fields marked * are required.': 'Trường có dấu * là bắt buộc.',
  'Select a centre first':'Chọn cơ sở trước', 'Unassigned':'Chưa phân công', 'Select a host at this centre.':'Chọn người phụ trách thuộc cơ sở này.',
  'Event information':'Thông tin sự kiện', 'Event type*':'Loại sự kiện*', 'Event title*':'Tên sự kiện*',
  'Schedule':'Thời gian', 'Centre information':'Thông tin cơ sở',
  'Type*': 'Loại*', 'Title*': 'Tiêu đề*', 'Start date*': 'Từ ngày*', 'End date*': 'Đến ngày*', 'Start time*': 'Giờ bắt đầu*', 'End time*': 'Giờ kết thúc*',
  'Audience*': 'Đối tượng*', 'Select type': 'Chọn loại', 'Select centre': 'Chọn centre', 'Select audience': 'Chọn đối tượng',
  'Staff training is for staff only. The audience cannot change.': 'Staff training chỉ dành cho nhân viên, không đổi được đối tượng.',
  'Select a type.': 'Vui lòng chọn loại.', 'You cannot create this type.': 'Bạn không có quyền tạo loại này.', 'Enter a title.': 'Vui lòng nhập tiêu đề.',
  'Select a start date.': 'Vui lòng chọn ngày bắt đầu.', 'Choose today or a later date.': 'Chọn hôm nay hoặc ngày sau.', 'Select an end date.': 'Vui lòng chọn ngày kết thúc.',
  'End date cannot be before the start date.': 'Ngày kết thúc không được trước ngày bắt đầu.', 'Enter start and end times.': 'Vui lòng nhập giờ bắt đầu và kết thúc.',
  'End time must be after the start time.': 'Giờ kết thúc phải sau giờ bắt đầu.', 'Select a centre.': 'Vui lòng chọn centre.',
  'This centre is not in your scope.': 'Centre này không thuộc phạm vi của bạn.', 'Select who can see this event.': 'Vui lòng chọn đối tượng.',
  'Enter a reason for cancelling.': 'Vui lòng nhập lý do huỷ.', 'Date and time': 'Ngày giờ', 'Visit type': 'Loại visit',
  'Do you want to keep these visit slots?': 'Bạn có muốn giữ các slot visit này lại không?',
  'Holiday · not bookable': 'Ngày nghỉ lễ · không đặt được',
  'Reason*': 'Lý do*', 'Repeat': 'Lặp lại', 'Yearly': 'Hằng năm', 'One-time': 'Một lần', 'Moved': 'Đã dời',
  'Event name': 'Tên sự kiện', 'Original date': 'Ngày cũ', 'Set by': 'Người đặt', 'Reschedule': 'Dời ngày', 'Reschedule event': 'Dời ngày sự kiện',
  'Search event': 'Tìm sự kiện', 'All': 'Tất cả',
  'Rescheduled event': 'Dời ngày sự kiện', 'Moved by holiday': 'Dời do Holiday', 'Yearly holiday': 'Holiday hằng năm', '↻ Yearly holiday': '↻ Holiday hằng năm', 'Every year': 'Hằng năm', 'Repeats on the same day every year': 'Lặp lại cùng ngày mỗi năm', 'Kept on holiday': 'Giữ khi trùng Holiday', 'Cancelled booking': 'Huỷ lịch hẹn', 'Keep event': 'Giữ sự kiện', 'Cancel': 'Huỷ', 'Save': 'Lưu', 'Not bookable all day': 'Không đặt được cả ngày'
};
// Sentences built from parts, applied in order.
const VI_PARTS = [
  [/^Centre Admin · /,'Quản trị viên cơ sở · '], [/^Teacher · /,'Giáo viên · '],
  [/^Principal · /,'Hiệu trưởng · '],
  [/^(Centre|Host): All$/, '$1: Tất cả'], [/^Type: All$/, 'Loại: Tất cả'], [/^(Centre|Host): (\d+) selected$/, '$1: $2 đã chọn'], [/^Type: (\d+) selected$/, 'Loại: $1 đã chọn'],
  [/(\d+) of (\d+) free/g, '$1/$2 chỗ trống'], [/^(\d+) free slots?$/, '$1 Slot còn trống'], [/^\+(\d+) more$/, '+$1 mục khác'], [/(\d+) registered/g, '$1 đã đăng ký'],
  [/ · Confirmed$/, ' · Đã xác nhận'], [/ · Scheduled$/, ' · Đã lên lịch'], [/ · Attended$/, ' · Đã tham dự'], [/^Birthday · /, 'Sinh nhật · '],
  [/^Holiday · /, 'Ngày nghỉ lễ · '], [/ · All day/g, ' · Cả ngày'], [/Mon–Fri/g, 'T2–T6'], [/^Bookable /, 'Đặt được '], [/^Not bookable: (.+)$/, 'Không đặt được: $1'], [/^Pending reschedule \((\d+)\)$/, 'Chờ dời ($1)'],
  [/^Moved from (\S+) because of holiday (.+)$/, 'Dời từ $1 do Holiday $2'], [/^Moved from (\S+) to (\S+) because of holiday (.+)$/, 'Dời từ $1 sang $2 do Holiday $3'],
  [/Event rescheduled to (\S+)\./, 'Đã dời sự kiện sang $1.'], [/^Holiday (.+) on (\S+); no new date yet$/, 'Holiday $1 ngày $2; chưa có ngày mới'],
  [/^Moved from (\S+) to (\S+) by holiday (.+)$/, 'Dời từ $1 sang $2 do Holiday $3'], [/^Actions for /, 'Thao tác cho '],
  [/^Affected visit slots · (\d+)$/, 'Slot còn trống bị ảnh hưởng · $1'],
  [/^Free visit slots on the calendar of (.+) that overlap the event time\. Booked visits are not included\. When you save, you choose to keep or cancel them\./, 'Slot visit còn trống trên lịch của $1 có giờ trùng với sự kiện. Không gồm Visit đã đặt. Khi lưu, bạn chọn giữ hoặc huỷ các Slot này.'],
  [/ Slots this event canceled before stay Canceled\./, ' Slot sự kiện này đã huỷ trước đó vẫn giữ Canceled.'],
  [/^(\d+) visit slots? on the calendar fall within “(.+)”\.$/, '$1 Slot visit trên lịch nằm trong “$2”.'],
  [/^The event changes to Cancelled, leaves the calendar and is kept in History with the reason\./, 'Sự kiện chuyển sang Đã huỷ, biến khỏi lịch và được lưu trong Lịch sử kèm lý do.'],
  [/ The (\d+) visit slots? it canceled stay Canceled\./g, ' $1 Slot visit mà sự kiện đã huỷ vẫn giữ Canceled.'],
  [/Event added\./g, 'Đã thêm sự kiện.'], [/Event updated\./g, 'Đã cập nhật sự kiện.'],
  [/(\d+) visit slots? kept on the calendar\./g, 'Giữ $1 Slot visit trên lịch.'],
  [/“(.+)” was cancelled and removed from the calendar\. It is kept in History\./, '“$1” đã bị huỷ và biến khỏi lịch, vẫn được lưu trong Lịch sử.'],
  [/^Exported (\d+) events for (.+)\.$/, 'Đã xuất $1 sự kiện cho $2.'],
  [/Slot creator and event creator notified\./g, 'Đã thông báo người tạo Slot visit và người tạo sự kiện.'], [/Overlaps holiday ([^·]+?)(?= ·|$)/g, 'Trùng Holiday $1'], [/ · Yearly$/, ' · Hằng năm'], [/^Yearly · since (\d+)$/, 'Hằng năm · từ năm $1'], [/^Every year on (.+)$/, 'Mỗi năm vào $1'], [/^(.+) · holiday (.+)$/, '$1 · Holiday $2'], [/ · Reason: /g, ' · Lý do: '],
  [/^Host: /m, 'Host: '], [/^Status: /m, 'Trạng thái: ']
];
i18nAdd(VI, VI_PARTS);
let db = loadCal();
const me = () => ROLES[role];
const scopeCentres = () => me().centres;
const fmtD = s => fmtDate(s);
const shell = (title, sub, body, foot, cls = '', role = 'dialog') => '<div class="overlay"><section class="dialog ' + cls + '" role="' + role + '" aria-modal="true" aria-labelledby="dlg-title"><div class="dialog-head"><div><h2 id="dlg-title">' + esc(title) + '</h2>' + (sub ? '<div class="muted">' + esc(sub) + '</div>' : '') + '</div>' + btn('×', 'close', '', 'dialog-close', ' aria-label="Close"') + '</div><div class="dialog-body">' + body + '</div><div class="dialog-foot">' + foot + '</div></section></div>';
const kv = pairs => '<dl class="kv">' + pairs.filter(Boolean).map(([k, v]) => '<dt>' + esc(k) + '</dt><dd>' + v + '</dd>').join('') + '</dl>';
const when = e => fmtD(e.date) + (e.endDate && e.endDate !== e.date ? ' – ' + fmtD(e.endDate) : '') + (e.allDay ? ' · All day' : ' · ' + e.start + '–' + e.end);

const eventColour = kind => ({'Staff training':'training','Learning journey':'journey',PTC:'ptc',Other:'other'})[kind]||'event';
function eventDetails(e) {
  if(!e||!scopeCentres().includes(e.centre))return '';
  const canceled = Object.values(db.slots).filter(o => o.status === 'Canceled' && o.cause?.kind === 'event' && o.cause.id === e.id);
  return shell(e.title, e.kind + ' · ' + e.centre, kv([['Status',esc(e.status)], ['Type', esc(e.kind)], ['When', when(e)], ['Brand', esc(e.brand)], ['Centre', esc(e.centre)], ['Host', esc(e.host || 'Unassigned')], ['Audience', esc(e.audience)], ['Description', esc(e.desc || '—')], ['Created by', esc(e.by)], e.cancelReason && ['Reason',esc(e.cancelReason)],e.cancelledBy && ['Cancelled by',esc(e.cancelledBy)+' · '+fmtTime(e.cancelledAt)], e.movedFrom && ['Moved', 'Moved from ' + dmy(e.movedFrom.date) + ' because of holiday ' + esc(e.movedFrom.holidayName)], canceled.length && ['Visit slots canceled by this event', esc(canceled.map(s => slotLabel(s)).join('; ')) + '<div class="muted">They stay Canceled if the event changes dates or is cancelled.</div>']]), btn('Close', 'close'));
}
