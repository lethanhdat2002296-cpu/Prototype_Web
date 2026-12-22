'use strict';
// Academic years, their terms and the school hours of each term, by Country, Brand and Centre.
const tr = (en, vi) => lang === 'vi' ? vi : en;
const app = $('#app');
const A = Academic;
const ORG = { ...CENTRE_INFO, ...ACADEMIC_CENTRES };
const uniq = list => [...new Set(list)];
const countries = uniq(Object.values(ORG).map(o => o.country));
const orgBrands = country => uniq(Object.values(ORG).filter(o => !country || o.country === country).map(o => o.brand));
const orgCentres = (country, brand) => Object.keys(ORG).filter(c => (!country || ORG[c].country === country) && (!brand || ORG[c].brand === brand));
const HOME = 'Small Wonder Tampines';
const editor = () => ['hq', 'admin'].includes($('#role').value);
const by = () => $('#role').value === 'admin' ? 'HQ Admin · Ang Wei' : 'HQ Curriculum · Priya Nair';
const mayView = y => editor() || (y.country === ORG[HOME].country && y.brand === ORG[HOME].brand && (!y.centre || y.centre === HOME));

const read = () => { try { return localStorage.getItem(ACADEMIC_KEY); } catch { return null; } };
let revision = read();
const load = () => { revision = read(); return store(ACADEMIC_KEY, A.seed()); };
let db = load(), tab = 'list', openId = null, detailTab = 'terms', dialog = null, message = '';
const blank = () => ({ country: '', brand: '', centre: '', status: '' });
let f = blank(), calendarYear = TODAY.getFullYear();

const T = {
  title: () => tr('Academic year & terms', 'Năm học và học kỳ'),
  year: () => tr('Academic year', 'Năm học'), term: () => tr('Term', 'Học kỳ'), hours: () => tr('School hours', 'Lịch học'),
  country: () => tr('Country', 'Quốc gia'), brand: () => tr('Brand', 'Thương hiệu'), centre: () => tr('Centre', 'Cơ sở'),
  start: () => tr('Start date', 'Ngày bắt đầu'), end: () => tr('End date', 'Ngày kết thúc'), dates: () => tr('Start – End', 'Bắt đầu – Kết thúc'),
  status: () => tr('Status', 'Trạng thái'), actions: () => tr('Actions', 'Thao tác'), history: () => tr('History', 'Lịch sử'),
  allCentres: () => tr('All centres', 'Tất cả cơ sở'), save: () => tr('Save', 'Lưu'), cancel: () => tr('Cancel', 'Hủy'),
  edit: () => tr('Edit', 'Sửa'), del: () => tr('Delete', 'Xóa'), view: () => tr('View', 'Xem'), session: () => tr('Session', 'Ca học')
};
const statusVi = { Upcoming: 'Sắp tới', Ongoing: 'Đang diễn ra', Completed: 'Đã kết thúc' };
const statusBadge = y => { const s = A.status(y, TODAY_ISO); return '<span class="badge ' + { Upcoming: 'info', Ongoing: 'ok', Completed: 'off' }[s] + '">' + tr(s, statusVi[s]) + '</span>'; };
const DAY = { en: ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], vi: ['', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] };
const dayName = d => DAY[lang][d];
function daysText(days) {
  const list = [...days].sort(), run = list.length > 2 && list.at(-1) - list[0] === list.length - 1;
  return run ? dayName(list[0]) + '–' + dayName(list.at(-1)) : list.map(dayName).join(', ');
}
const range = x => dmy(x.from) + ' – ' + dmy(x.to);
const hoursLine = h => '<div><b>' + esc(h.name) + '</b> · ' + daysText(h.days) + ' · ' + h.start + '–' + h.end + '</div>';
// Cards show each group of days once, with its sessions below.
const dayGroups = hours => uniq(hours.map(h => daysText(h.days))).map(days => '<div class="group"><div>' + days + '</div>' +
  hours.filter(h => daysText(h.days) === days).map(h => '<p><b>' + esc(h.name) + '</b><span>' + h.start + '–' + h.end + '</span></p>').join('') + '</div>').join('');
const hoursText = list => list.map(h => h.name.trim() + ' · ' + daysText(h.days) + ' · ' + h.start + '–' + h.end).join('\n') || '—';
const scopeText = y => [y.country, y.brand, y.centre || T.allCentres()].join(' · ');
const terms = y => [...y.terms].sort(A.byDate);
const find = id => db.years.find(y => y.id === id && mayView(y));
const holidays = country => loadHolidays().filter(h => h.countries.includes(country));
const loadHolidays = () => { try { return loadCal().holidays; } catch { return []; } };
const table = (cols, rows, empty) => '<div class="scroll"><table><thead><tr>' + cols.map(c => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>' +
  (rows.join('') || '<tr><td class="empty" colspan="' + cols.length + '">' + empty + '</td></tr>') + '</tbody></table></div>';
const options = (list, value, all) => (all == null ? '' : '<option value="">' + all + '</option>') +
  list.map(([v, l]) => '<option value="' + esc(v) + '"' + (v === value ? ' selected' : '') + '>' + esc(l) + '</option>').join('');
const same = list => list.map(x => [x, x]);
const menu = (name, items) => rowMenu(name, items).replace('Actions for ', tr('Actions for ', 'Thao tác cho '));
const gapText = y => ({ none: tr('No terms yet', 'Chưa có học kỳ'), start: tr('First term starts after the academic year', 'Học kỳ đầu bắt đầu sau năm học'), end: tr('Last term ends before the academic year', 'Học kỳ cuối kết thúc trước năm học') })[A.gap(y)] || '';

// ---- List -------------------------------------------------------------------
function filterBar(withStatus) {
  const mine = editor() ? null : ORG[HOME];
  const select = (key, label, list, all) => '<label><span>' + label + '</span><select aria-label="'+label+'" data-filter="' + key + '">' + options(list, f[key], all) + '</select></label>';
  return '<div class="filters">' +
    (withStatus ? '' : '<label>' + tr('Calendar year', 'Năm') + '<select data-filter="calendarYear">' + options(calendarYears().map(y => [String(y), String(y)]), String(calendarYear)) + '</select></label>') +
    (mine ? '' : select('country', T.country(), same(countries), tr('All countries', 'Tất cả quốc gia')) +
      select('brand', T.brand(), same(orgBrands(f.country)), tr('All brands', 'Tất cả thương hiệu')) +
      select('centre', T.centre(), same(orgCentres(f.country, f.brand)), T.allCentres())) +
    (withStatus ? select('status', T.status(), ['Upcoming', 'Ongoing', 'Completed'].map(s => [s, tr(s, statusVi[s])]), tr('All statuses', 'Tất cả trạng thái')) : '') +
    btn(tr('Clear filters', 'Xóa bộ lọc'), 'clear') + '</div>';
}
function calendarYears() {
  const years = new Set([calendarYear, TODAY.getFullYear()]);
  for (const y of db.years.filter(mayView)) for (let n = +y.from.slice(0, 4); n <= +y.to.slice(0, 4); n++) years.add(n);
  return [...years].sort((a, b) => b - a);
}
// Choosing a centre keeps the brand schedule in view, because it applies to that centre too.
const visible = () => db.years.filter(y => mayView(y) && (!f.country || y.country === f.country) && (!f.brand || y.brand === f.brand) &&
  (!f.centre || y.centre === f.centre || (!y.centre && y.country === ORG[f.centre].country && y.brand === ORG[f.centre].brand)) &&
  (!f.status || A.status(y, TODAY_ISO) === f.status))
  .sort((a, b) => b.from.slice(0, 4) - a.from.slice(0, 4) || b.country.localeCompare(a.country) || a.brand.localeCompare(b.brand) || a.centre.localeCompare(b.centre));
const viewKey=()=> 'academic-views-'+$('#role').value;
let activeView='';
function savedViews(){
  try {return JSON.parse(localStorage.getItem(viewKey())||'[]')} catch{return []}
}
function resetGrid(){
  activeView=''; f=blank();s5Grid.reset('years');render();
}
function listView() {
  const views=savedViews();
  const rows=visible().map(y=>{
    const status=A.status(y,TODAY_ISO), warn=gapText(y);
    const date=v=>'<span class="date" data-order="'+esc(v)+'">'+dmy(v)+'</span>';
    return {name:y.name,cells:[
      btn(y.name,'view',y.id,'title-link'),esc(y.country),esc(y.brand),
      '<span class="badge">'+esc(y.centre||T.allCentres())+'</span>',date(y.from),date(y.to),
      y.terms.length+(warn?'<div class="muted">'+warn+'</div>':''),statusBadge(y)
    ],actions:menu(y.name+' '+scopeText(y),[[T.view(),'view',y.id],editor()&&status!=='Completed'&&[T.edit(),'edit-year',y.id],editor()&&status==='Upcoming'&&[T.del(),'delete-year',y.id,true]])};
  });
  const all=tr('All','Tất cả');
  const viewMenu='<div class="s5-view">☷ <select aria-label="'+tr('View','Chế độ xem')+'" id="year-view">'+
    options(views.map((v,i)=>[String(i),v.name]),activeView,all)+
    '<option value="centre">'+tr('By centre','Theo cơ sở')+'</option>'+(editor()?'<option value="history">'+T.history()+'</option>':'')+'</select></div>';
  return s5Grid.build({id:'years',label:'academic years',title:T.title(),description:tr('Academic years and their terms by Country, Brand and Centre.','Năm học và học kỳ theo quốc gia, thương hiệu và cơ sở.'),
    actions:editor()?btn('＋ '+tr('New academic year','Thêm năm học'),'create','','primary'):'',
    placeholder:tr('Search by academic year name','Tìm theo tên năm học'),viewMenu,
    tools:btn('⚐ '+tr('Save as new view','Lưu chế độ xem mới'),'save-view'),
    filters:filterBar(true),columns:[T.year(),T.country(),T.brand(),T.centre(),T.start(),T.end(),tr('Terms','Số học kỳ'),T.status()],
    rows,empty:tr('No academic years match the filters.','Không có năm học phù hợp với bộ lọc.')});
}
// What each centre follows: its own academic year first, then the brand's.
function centreView() {
  const list = orgCentres(f.country, f.brand).filter(c => (!f.centre || c === f.centre) && (editor() || c === HOME));
  return '<section class="panel">' + filterBar(false) + list.map(c => {
    const years = A.forCentre(db.years, c, ORG[c]).filter(y => A.inYear(y, calendarYear)), own = years.some(y => y.centre);
    return '<div class="centre-row"><div><strong>' + esc(c) + '</strong><div class="muted">' + esc(ORG[c].country + ' · ' + ORG[c].brand) + '</div>' +
      '<span class="badge ' + (!years.length ? 'pending' : own ? 'info' : '') + '">' + (!years.length ? tr('Not set up', 'Chưa thiết lập') : own ? tr('Centre schedule', 'Lịch riêng của cơ sở') : tr('Brand schedule', 'Lịch chung thương hiệu')) + '</span>' +
      years.map(y => '<div style="margin-top:7px"><button type="button" class="linkish" data-action="view" data-id="' + y.id + '">' + T.year() + ' ' + esc(y.name) + ' ›</button></div>').join('') + '</div>' +
      '<div class="terms">' + (years.flatMap(y => terms(y).map(t => '<div class="term' + (t.from <= TODAY_ISO && t.to >= TODAY_ISO ? ' now' : '') + '"><strong>' + esc(t.name) + '</strong><div class="muted">' + range(t) + '</div>' + dayGroups(t.hours) + '</div>')).join('') ||
        '<span class="muted">' + (years.length ? gapText(years[0]) : tr('No academic year applies to this centre.', 'Chưa có năm học áp dụng cho cơ sở này.')) + '</span>') + '</div></div>';
  }).join('') + '</section>';
}
function historyView(id) {
  const label = { Created: 'Tạo', Edited: 'Sửa', Deleted: 'Xóa', 'Academic year': 'Năm học', Term: 'Học kỳ', Name: 'Tên', 'Start date': 'Ngày bắt đầu', 'End date': 'Ngày kết thúc', Scope: 'Phạm vi', 'School hours': 'Lịch học' };
  const L2 = s => tr(s, label[s] || s);
  const rows = db.history.filter(h => !id || h.year === id).sort((a, b) => b.at.localeCompare(a.at)).map(h => '<tr>' +
    (id ? '' : '<td>' + esc(h.name) + '<div class="muted">' + esc(scopeText(h)) + '</div></td>') +
    '<td>' + L2(h.action) + '<div class="muted">' + L2(h.item) + (h.term ? ' · ' + esc(h.term) : '') + (h.field ? ' · ' + L2(h.field) : '') + '</div></td>' +
    '<td style="white-space:pre-line">' + esc(h.before || '—') + '</td><td style="white-space:pre-line">' + esc(h.after || '—') + '</td><td>' + esc(h.by) + '<div class="muted">' + fmtTime(h.at) + '</div></td></tr>');
  return '<section class="panel">' + table([...(id ? [] : [T.year()]), tr('Action', 'Thao tác'), tr('Old value', 'Giá trị cũ'), tr('New value', 'Giá trị mới'), tr('By / When', 'Người thực hiện / Thời gian')], rows, tr('No changes yet.', 'Chưa có thay đổi.')) + '</section>';
}

// ---- Detail -----------------------------------------------------------------
function detail(y) {
  const s = A.status(y, TODAY_ISO), can = editor() && s !== 'Completed', off = holidays(y.country), warn = gapText(y);
  const last=db.history.find(h=>h.year===y.id);
  const stamp=(at,who)=>esc(fmtTime(at))+' <span class="actor">'+esc(who||'—')+'</span>';
  const section=(label,pairs)=>'<details open><summary>'+label+'</summary><dl>'+pairs.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl></details>';
  const info='<section class="s5-info">'+section(tr('Academic year information','Thông tin năm học'),[
    [T.year(),esc(y.name)],[T.country(),esc(y.country)],[T.brand(),esc(y.brand)],[T.start(),dmy(y.from)],[T.end(),dmy(y.to)]
  ])+section(tr('Administration','Thông tin quản trị'),[
    [T.centre(),esc(y.centre||T.allCentres())],[tr('Created at','Ngày tạo'),stamp(y.createdAt,y.createdBy)],
    [tr('Updated at','Ngày cập nhật'),stamp(last?.at||y.createdAt,last?.by||y.createdBy)]
  ])+'</section>';
  const near = db.years.filter(x => x.id !== y.id && x.country === y.country && x.brand === y.brand && x.from <= y.to && x.to >= y.from);
  const own = near.filter(x => x.centre && !y.centre && mayView(x)).map(x => x.centre);
  const notes = [
    y.centre && near.some(x => !x.centre) && tr('This centre follows this schedule instead of the brand schedule.', 'Cơ sở này dùng lịch riêng thay cho lịch chung của thương hiệu.'),
    own.length && tr('These centres follow their own schedule: ', 'Các cơ sở dùng lịch riêng: ') + own.join(', ')
  ].filter(Boolean).map(n => '<div class="note neutral">' + esc(n) + '</div>').join('');
  const list = terms(y), rows = [];
  list.forEach((t, i) => {
    const prev = list[i - 1], lock = A.locked(y, t, TODAY_ISO), count = A.schoolDays(t, off);
    if (prev && A.daysBetween(prev.to, t.from) > 1) {
      const gap = { from: A.addDays(prev.to, 1), to: A.addDays(t.from, -1) };
      rows.push('<tr class="break"><td colspan="' + (can ? 7 : 6) + '">' + tr('Break', 'Nghỉ giữa kỳ') + ' · ' + range(gap) + ' · ' + (A.daysBetween(gap.from, gap.to) + 1) + ' ' + tr('days', 'ngày') + '</td></tr>');
    }
    rows.push('<tr class="term-row"><td><strong>' + esc(t.name) + '</strong></td><td class="date">' + dmy(t.from) + '</td><td class="date">' + dmy(t.to) + '</td><td><div class="hours">' + t.hours.map(hoursLine).join('') + '</div></td>' +
      '<td>' + count.days + (count.off ? '<div class="muted">' + tr('Excludes ' + count.off + ' public holiday day' + (count.off === 1 ? '' : 's'), 'Đã trừ ' + count.off + ' ngày lễ') + '</div>' : '') + '</td>' +
      '<td><span class="badge ' + (lock ? 'off' : 'ok') + '">' + (lock ? tr('Locked', 'Đã khóa') : tr('Open', 'Mở')) + '</span></td>' +
      (can ? '<td>' + menu(t.name + ' ' + y.name, [!lock && [T.edit(), 'edit-term', t.id], !lock && s === 'Upcoming' && [T.del(), 'delete-term', t.id, true]]) + '</td>' : '') + '</tr>');
  });
  const detailTabs=[['overview',tr('Overview','Tổng quan')],['terms',tr('Terms','Học kỳ')+' '+list.length],...(editor()?[['history',T.history()]]:[])];
  if(!detailTabs.some(([key])=>key===detailTab))detailTab='overview';
  return '<nav class="tabs">'+btn('‹ '+T.title(),'back')+detailTabs.map(([k,l])=>btn(l,'detail-tab',k,k===detailTab?'active':'')).join('')+'</nav>'+
    '<header class="head"><div class="title"><h1>'+esc(y.name)+'</h1>'+statusBadge(y)+'</div>'+
    (can&&detailTab==='overview'?'<div class="row">'+btn(T.edit(),'edit-year',y.id)+(s==='Upcoming'?btn(T.del(),'delete-year',y.id,'danger'):'')+'</div>':'')+'</header>'+
    '<div class="state" role="status">'+esc(message)+'</div>'+
    (detailTab==='overview'?notes+info:detailTab==='history'?historyView(y.id):
      (warn ? '<div class="note warn">' + warn + '. ' + (can ? tr('Terms must cover the academic year from its first day to its last.', 'Các học kỳ phải bắt đầu và kết thúc trùng với năm học.') : '') + '</div>' : '') +
      '<div class="head"><h2>' + tr('Terms', 'Học kỳ') + '</h2>' + (can ? btn('＋ ' + tr('Add term', 'Thêm học kỳ'), 'add-term', y.id, 'primary') : '') + '</div>' +
      '<section class="panel term-list">'+(list.length?'<div class="term-search"><input type="search" id="term-search" placeholder="'+tr('Search term...','Tìm học kỳ...')+'" aria-label="'+tr('Search term','Tìm học kỳ')+'"><span class="s5-total">'+tr('Total','Tổng cộng')+' <b>'+list.length+'</b></span></div>':'')+
      table([T.term(), T.start(), T.end(), T.hours(), tr('School days', 'Số ngày học'), tr('Lock status', 'Trạng thái khóa'), ...(can ? [''] : [])], rows, tr('No terms yet.', 'Chưa có học kỳ.')) +
      '<div class="empty" hidden>'+tr('No matching terms.','Không tìm thấy học kỳ phù hợp.')+'</div></section>');
}

// ---- Dialogs ----------------------------------------------------------------
const errorText = ([code, x] = []) => ({
  required: () => tr('This field is required.', 'Vui lòng nhập trường này.'), order: () => tr('End date must be on or after start date.', 'Ngày kết thúc không được trước ngày bắt đầu.'),
  yearOverlap: () => tr('Overlaps academic year ', 'Trùng thời gian với năm học ') + x.name + ' (' + range(x) + ')' + tr(' for the same scope.', ' trong cùng phạm vi.'),
  termOutside: () => tr('These dates do not fit ', 'Ngày này không phù hợp với ') + x.name + '. ' + tr('Change the term first.', 'Hãy sửa học kỳ trước.'),
  duplicate: () => tr('This name is already used in the academic year.', 'Tên học kỳ đã có trong năm học.'), outside: () => tr('Must be within ', 'Phải nằm trong ') + range(x) + '.',
  termOverlap: () => tr('Overlaps ', 'Trùng thời gian với ') + x.name + ' (' + range(x) + ').', ended: () => tr('A term that has ended is locked. Choose a later end date.', 'Học kỳ đã kết thúc sẽ bị khóa. Hãy chọn ngày kết thúc sau hôm nay.'),
  date: () => tr('Enter a date as DD/MM/YYYY.', 'Nhập ngày theo dạng DD/MM/YYYY.'), noHours: () => tr('Add at least one session.', 'Thêm ít nhất một ca học.'), sessionName: () => tr('Enter a session name.', 'Vui lòng nhập tên ca học.'), noDays: () => tr('Select at least one day.', 'Chọn ít nhất một ngày trong tuần.'),
  noTime: () => tr('Enter start and end time as HH:MM.', 'Nhập giờ bắt đầu và kết thúc theo dạng HH:MM.'), timeOrder: () => tr('End time must be after start time.', 'Giờ kết thúc phải sau giờ bắt đầu.'), sessionTwice: () => tr('This session already has hours on one of these days.', 'Ca học này đã có giờ ở một trong các ngày đã chọn.'),
  terms: () => tr('Enter a number from 0 to 12 that fits these dates.', 'Nhập số từ 0 đến 12, phù hợp với thời gian năm học.')
}[code]?.() || '');
const defaultHours = () => [{ name: 'Full day', days: [1, 2, 3, 4, 5], start: '07:00', end: '19:00' }];
const field = (key, label, input, cls = '') => '<label class="field ' + cls + '"><span>' + label + '</span>' + input + '<span class="error" id="err-' + key + '"></span></label>';
const input = (key, type, extra = '') => '<input data-key="' + key + '" type="' + type + '" value="' + esc(dialog.d[key]) + '"' + extra + '>';
// Dates read DD/MM/YYYY and times 24-hour in every browser. The icon opens the native date picker.
const dateInput = (key, label) => { const v = dialog.d[key], ok = A.validDate(v); return '<span class="date-field"><input data-key="' + key + '" class="date-text" type="text" maxlength="10" autocomplete="off" placeholder="DD/MM/YYYY" value="' + esc(ok ? dmy(v) : v) + '"><input type="date" class="picker" value="' + (ok ? v : '') + '" aria-label="' + tr('Choose date', 'Chọn ngày') + ' · ' + label + '"></span>'; };
const readDate = raw => { const m = raw.trim().match(/^(\d\d?)\/(\d\d?)\/(\d{4})$/), v = m && m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); return A.validDate(v) ? v : raw; };
const readTime = raw => { const m = raw.trim().match(/^(\d\d?)[:.h]?(\d\d)$/); return m ? m[1].padStart(2, '0') + ':' + m[2] : raw; };
const timeInput = (i, key, label, value) => '<input data-hour="' + i + '" data-key="' + key + '" class="time" type="text" maxlength="5" autocomplete="off" placeholder="HH:MM" list="times" aria-label="' + label + '" value="' + esc(value) + '">';
const TIMES = Array.from({ length: 31 }, (_, i) => hhmm(360 + i * 30));
const fixed = (label, value) => '<div class="field"><span>' + label + '</span><div class="readonly">' + esc(value) + '</div></div>';
function hourEditor() {
  return '<div class="sub-head"><h3>' + T.hours() + ' *</h3>' + btn('＋ ' + tr('Add session', 'Thêm ca học'), 'add-hour', '', 'small') + '</div><datalist id="sessions"><option>Full day<option>Half day AM<option>Half day PM</datalist><datalist id="times">' + TIMES.map(t => '<option>' + t).join('') + '</datalist>' +
    '<div class="hour-editor">' + (dialog.d.hours.map((h, i) => '<div class="hour-row"><input data-hour="' + i + '" data-key="name" list="sessions" maxlength="60" placeholder="' + T.session() + '" aria-label="' + T.session() + ' ' + (i + 1) + '" value="' + esc(h.name) + '">' +
      '<div class="days" role="group" aria-label="' + tr('School days', 'Ngày học') + '">' + [1, 2, 3, 4, 5, 6, 7].map(d => '<label><input type="checkbox" data-hour="' + i + '" data-day="' + d + '"' + (h.days.includes(d) ? ' checked' : '') + '>' + dayName(d) + '</label>').join('') + '</div>' +
      timeInput(i, 'start', tr('Start time', 'Giờ bắt đầu'), h.start) + timeInput(i, 'end', tr('End time', 'Giờ kết thúc'), h.end) +
      '<button type="button" class="remove" data-action="remove-hour" data-id="' + i + '" aria-label="' + tr('Remove session', 'Bỏ ca học') + ' ' + (i + 1) + '">×</button><span class="error" id="err-hour-' + i + '"></span></div>').join('') || '<div class="empty">' + tr('No sessions.', 'Chưa có ca học.') + '</div>') + '</div><span class="error" id="err-hour-all"></span>';
}
function yearForm() {
  const { d, old } = dialog, started = old && A.status(old, TODAY_ISO) === 'Ongoing';
  const select = (key, list, all) => '<select data-key="' + key + '"'+(key!=='country'&&!list.length?' disabled':'')+'>' + options(list, d[key], all) + '</select>', pick = tr('Select', 'Chọn');
  return '<div class="fields two">' + (started ?
      fixed(T.country(), d.country) + fixed(T.brand(), d.brand) + fixed(T.centre(), d.centre || T.allCentres()) + fixed(tr('Academic year name', 'Tên năm học'), d.name) + fixed(T.start(), dmy(d.from)) :
      field('country', T.country() + ' *', select('country', same(countries), pick)) + field('brand', T.brand() + ' *', select('brand', same(d.country ? orgBrands(d.country) : []), pick)) +
      field('centre', T.centre(), select('centre', same(d.brand ? orgCentres(d.country, d.brand) : []), T.allCentres())+'<small class="muted">'+tr('All centres includes current and future centres of this brand.','Áp dụng cho mọi cơ sở hiện tại và tương lai của thương hiệu khi chọn Tất cả cơ sở.')+'</small>','ay-wide') + field('name', tr('Academic year name', 'Tên năm học') + ' *', input('name', 'text'),'ay-wide') + field('from', T.start() + ' *', dateInput('from', T.start()))) +
    field('to', T.end() + ' *', dateInput('to', T.end())) +
    (old ? '' : field('count', tr('Number of terms', 'Số học kỳ') + ' *', input('count', 'number', ' min="0" max="12"')) + '<div class="field"><span>' + tr('Terms to create', 'Học kỳ sẽ tạo') + '</span><div class="preview" id="preview"></div></div>') +
    '</div>' + (old ? '<div id="year-note"></div>' : '<div id="year-hours">' + hourEditor() + '<p class="muted">' + tr('These hours apply to every new term. You can change each term later.', 'Lịch này áp dụng cho tất cả học kỳ mới. Có thể sửa riêng từng học kỳ sau.') + '</p></div>');
}
function termForm() {
  return '<div class="fields two">' + field('name', tr('Term name', 'Tên học kỳ') + ' *', input('name', 'text'), 'span') + field('from', T.start() + ' *', dateInput('from', T.start())) + field('to', T.end() + ' *', dateInput('to', T.end())) + '</div>' + hourEditor() +
    (dialog.y.terms.some(t => t.id !== dialog.d.id && !A.locked(dialog.y, t, TODAY_ISO)) ? '<label class="all-terms"><input type="checkbox" data-key="all"' + (dialog.d.all ? ' checked' : '') + '>' + tr('Use these school hours for all open terms', 'Dùng lịch học này cho tất cả học kỳ đang mở') + '</label>' : '');
}
function dialogHTML() {
  const { kind, d, y, old } = dialog;
  let head, body, foot = btn(T.cancel(), 'close') + btn(T.save(), 'save', '', 'primary'), size = 'wide';
  if (kind === 'year') { head = old ? tr('Edit academic year', 'Sửa năm học') : tr('Create academic year', 'Tạo năm học'); body = yearForm(); if (old) size = ''; }
  else if (kind === 'term') { head = old ? tr('Edit term', 'Sửa học kỳ') : tr('Add term', 'Thêm học kỳ'); body = '<p class="muted" style="margin-top:0">' + T.year() + ' ' + esc(y.name) + ' · ' + range(y) + '</p>' + termForm(); }
  else {
    size = 'narrow'; head = d ? tr('Delete term', 'Xóa học kỳ') : tr('Delete academic year', 'Xóa năm học');
    body = d ? tr('Delete ', 'Xóa ') + '<strong>' + esc(d.name) + '</strong>' + tr(' and its school hours?', ' cùng lịch học của kỳ này?') :
      tr('Delete academic year ', 'Xóa năm học ') + '<strong>' + esc(y.name) + '</strong> · ' + esc(scopeText(y)) + '?' + (y.terms.length ? '<p>' + tr('These terms will also be deleted: ', 'Các học kỳ sau cũng bị xóa: ') + esc(terms(y).map(t => t.name).join(', ')) + '.</p>' : '');
    foot = btn(T.cancel(), 'close') + btn(T.del(), 'confirm-delete', '', 'primary');
  }
  return '<div class="overlay"><section class="dialog ' + size + '" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div class="dialog-head"><h2 id="dialog-title">' + head + '</h2><button type="button" class="dialog-close" data-action="close" aria-label="' + tr('Close', 'Đóng') + '">×</button></div><div class="dialog-body">' + body + '</div><div class="dialog-foot">' + foot + '</div></section></div>';
}
// Dialog-only redraw, used when a choice changes other fields.
function drawDialog(focus) {
  const top = $('.dialog-body')?.scrollTop || 0;
  $('.overlay')?.remove();
  if (!dialog) return;
  app.insertAdjacentHTML('beforeend', dialogHTML());
  $('.dialog-body').scrollTop = top;
  check();
  (focus && $(focus) || $('.dialog-body [data-key]') || $('.dialog-close')).focus({ preventScroll: true });
}
function problems() {
  const { kind, d, y, old } = dialog, e = {};
  if (kind === 'year') {
    Object.assign(e, A.yearErrors(d, db.years, TODAY_ISO, old));
    if (!old) {
      const n = Number(d.count);
      if (d.count === '' || !Number.isInteger(n) || n < 0 || n > 12 || (n && !e.from && !e.to && !A.split(d.from, d.to, n).length)) e.count = ['terms'];
      if (n > 0) e.hours = A.hourErrors(d.hours);
    }
  } else { Object.assign(e, A.termErrors(d, y, TODAY_ISO)); e.hours = A.hourErrors(d.hours); }
  if (e.hours && !Object.keys(e.hours).length) delete e.hours;
  return e;
}
function check() {
  if (!['year', 'term'].includes(dialog?.kind)) return {};
  const e = problems(), show = dialog.submitted;
  // Before the first save, show only problems with values already entered.
  for (const el of $$('.dialog .error')) {
    const key = el.id.slice(4), field = el.parentElement.querySelector('[data-key="' + key + '"]'), typing = field && field === document.activeElement, err = key.startsWith('hour-') ? e.hours?.[key.slice(5)] : e[key];
    el.textContent = err && (show || err[0] !== 'required' && !(typing && err[0] === 'date') && !key.startsWith('hour-')) ? errorText(err) : '';
    field?.classList.toggle('invalid', !!el.textContent);
  }
  if ($('#preview')) {
    const list = A.split(dialog.d.from, dialog.d.to, Number(dialog.d.count));
    $('#preview').innerHTML = e.from || e.to || !list.length ? '<span class="muted">—</span>' : list.map(t => '<span class="chip">' + t.name + ' · ' + range(t) + '</span>').join('');
    $('#year-hours').hidden = Number(dialog.d.count) === 0;
  }
  if ($('#year-note')) {
    const { d, old } = dialog, moved = e.from || e.to ? [] : A.fitTerms(old, d).filter((t, i) => t.from !== old.terms[i].from || t.to !== old.terms[i].to);
    $('#year-note').innerHTML = (moved.length ? '<div class="note neutral">' + tr('Terms will move with the academic year: ', 'Học kỳ đổi theo năm học: ') + esc(moved.map(t => t.name + ' (' + range(t) + ')').join(', ')) + '</div>' : '') +
      (!e.from && !e.to && d.to < TODAY_ISO ? '<div class="note warn">' + tr('This academic year will become Completed and can no longer be edited.', 'Năm học sẽ chuyển sang Đã kết thúc và không sửa được nữa.') + '</div>' : '');
  }
  return e;
}

// ---- Changes ----------------------------------------------------------------
const log = (y, item, action, extra = {}) => db.history.unshift({ year: y.id, name: y.name, country: y.country, brand: y.brand, centre: y.centre, item, action, by: by(), at: new Date().toISOString(), ...extra });
function logFields(y, item, old, now, term) {
  for (const [field, show] of item === 'Term' ? [['Name', t => t.name], ['Start date', t => dmy(t.from)], ['End date', t => dmy(t.to)], ['School hours', t => hoursText(t.hours)]] :
    [['Scope', scopeText], ['Name', t => t.name], ['Start date', t => dmy(t.from)], ['End date', t => dmy(t.to)]])
    if (show(old) !== show(now)) log(y, item, 'Edited', { term, field, before: show(old), after: show(now) });
}
function commit(text) {
  try { localStorage.setItem(ACADEMIC_KEY, JSON.stringify(db)); revision = read(); message = text; }
  catch { db = load(); message = ''; toast(tr('Unable to save. Check browser storage.', 'Không lưu được. Kiểm tra dung lượng trình duyệt.')); }
  dialog = null; render();
}
const cleanHours = hours => hours.map(h => ({ name: h.name.trim(), days: [...h.days].sort(), start: h.start, end: h.end }));
function saveDialog() {
  dialog.submitted = true;
  if (Object.keys(check()).length) { const bad = $$('.dialog .error').find(x => x.textContent); bad?.scrollIntoView({ block: 'center' }); return; }
  const { kind, d, old, y } = dialog, at = new Date().toISOString();
  if (kind === 'year' && !old) {
    const hours = cleanHours(d.hours);
    const year = { id: 'y' + db.next++, name: d.name.trim(), country: d.country, brand: d.brand, centre: d.centre, from: d.from, to: d.to, createdBy: by(), createdAt: at,
      terms: A.split(d.from, d.to, Number(d.count)).map(t => ({ ...t, id: 't' + db.next++, hours: clone(hours) })) };
    db.years.push(year);
    log(year, 'Academic year', 'Created', { after: scopeText(year) + '\n' + range(year) });
    for (const t of [...year.terms].reverse()) log(year, 'Term', 'Created', { term: t.name, after: range(t) + '\n' + hoursText(t.hours) });
    openId = year.id; detailTab = 'terms';
    commit(tr('Academic year created.', 'Đã tạo năm học.')); return;
  }
  if (kind === 'year') {
    const before = clone(old), now = { ...old, name: d.name.trim(), country: d.country, brand: d.brand, centre: d.centre, from: d.from, to: d.to, terms: A.fitTerms(old, d) };
    Object.assign(old, now);
    logFields(old, 'Academic year', before, now);
    now.terms.forEach((t, i) => logFields(old, 'Term', before.terms[i], t, t.name));
    commit(tr('Changes saved.', 'Đã lưu thay đổi.')); return;
  }
  const term = { id: d.id || 't' + db.next++, name: d.name.trim(), from: d.from, to: d.to, hours: cleanHours(d.hours) };
  if (old) { logFields(y, 'Term', old, term, term.name); y.terms[y.terms.indexOf(old)] = term; }
  else { y.terms.push(term); log(y, 'Term', 'Created', { term: term.name, after: range(term) + '\n' + hoursText(term.hours) }); }
  if (d.all) for (const t of y.terms) if (t !== term && !A.locked(y, t, TODAY_ISO)) {
    const now = { ...t, hours: clone(term.hours) }; logFields(y, 'Term', t, now, t.name); t.hours = now.hours;
  }
  y.terms.sort(A.byDate);
  commit(old ? tr('Changes saved.', 'Đã lưu thay đổi.') : tr('Term added.', 'Đã thêm học kỳ.'));
}
function remove() {
  const { y, d } = dialog;
  if (A.status(y, TODAY_ISO) !== 'Upcoming') return;
  if (d) { y.terms = y.terms.filter(t => t.id !== d.id); log(y, 'Term', 'Deleted', { term: d.name, before: range(d) + '\n' + hoursText(d.hours) }); commit(tr('Term deleted.', 'Đã xóa học kỳ.')); return; }
  db.years = db.years.filter(x => x.id !== y.id); log(y, 'Academic year', 'Deleted', { before: scopeText(y) + '\n' + range(y) });
  openId = null; commit(tr('Academic year deleted.', 'Đã xóa năm học.'));
}

// ---- Screen -----------------------------------------------------------------
function render() {
  const y = openId && find(openId);
  if (!y) openId = null;
  if (!editor() && tab === 'history') tab = 'list';
  const tabs = [['list', tr('Academic years', 'Danh sách năm học')], ['centre', tr('By centre', 'Theo cơ sở')], ...(editor() ? [['history', T.history()]] : [])];
  app.innerHTML = y ? detail(y) : tab==='list'?'<div class="state" role="status">'+esc(message)+'</div>'+listView(): '<header class="head"><div><h1>' + T.title() + '</h1><div class="muted">' + tr('Terms, school days and hours for each centre.', 'Học kỳ, ngày học và khung giờ học của từng cơ sở.') + '</div></div>' +
    '</header>' +
    '<nav class="tabs">' + tabs.map(([k, l]) => btn(l, 'tab', k, k === tab ? 'active' : '')).join('') + '</nav><div class="state" role="status">' + esc(message) + '</div>' +
    (tab === 'centre' ? centreView() : historyView());
  s5Grid.init();
  if(lang==='vi')for(const [selector,label] of Object.entries({'.s5-total span':'Tổng cộng','[data-grid-action=reset]':'Xóa bộ lọc','[data-grid-action=copy]':'Sao chép danh sách','[data-grid-action=filter] span':'Lọc'})){
    const el=app.querySelector(selector);if(el)el.textContent=label;
  }
  if (dialog) drawDialog();
}
app.addEventListener('click', e => {
  if (e.target.matches('.picker')) { e.target.showPicker?.(); return; }
  const el = e.target.closest('[data-action]');
  if (!el || (dialog && !el.closest('.dialog'))) return;
  const { action, id } = el.dataset;
  if (revision !== read()) { db = load(); dialog = null; message = ''; render(); toast(tr('The academic years changed. Review the updated list and try again.', 'Năm học vừa được thay đổi. Vui lòng kiểm tra lại trước khi lưu.')); return; }
  if (!dialog) message = '';
  const plain = { close: () => { dialog = null; drawDialog(); }, back: () => { openId = null; render(); }, tab: () => { tab = id; render(); }, 'detail-tab': () => { detailTab = id; render(); },
    clear: resetGrid, view: () => { if (find(id)) { openId = id; detailTab = 'overview'; render(); scrollTo(0, 0); } } }[action];
  if (plain) { plain(); return; }
  if(action==='save-view'){
    const name=prompt(tr('View name','Tên chế độ xem'))?.trim();
    if(!name)return;
    const views=savedViews();
    if(views.some(v=>v.name===name))return toast(tr('This name is already in use.','Tên này đã được sử dụng.'));
    activeView=String(views.length);
    views.push({name,filters:{...f},query:$('.s5-tools input').value});
    localStorage.setItem(viewKey(),JSON.stringify(views));render();return;
  }
  if (!editor()) return;
  const y = find(['edit-year', 'delete-year', 'add-term'].includes(action) ? id : openId), s = y && A.status(y, TODAY_ISO), t = y?.terms.find(x => x.id === id);
  if (action === 'create') dialog = { kind: 'year', d: { id: '', name: '', country: '', brand: '', centre: '', from: '', to: '', count: '4', hours: defaultHours() } };
  else if (action === 'edit-year' && y && s !== 'Completed') dialog = { kind: 'year', old: y, d: { ...clone(y) } };
  else if (action === 'delete-year' && s === 'Upcoming') dialog = { kind: 'delete', y };
  else if (action === 'add-term' && y && s !== 'Completed') {
    const last = terms(y).at(-1), from = last ? A.addDays(last.to, 1) : y.from;
    dialog = { kind: 'term', y, d: { id: '', name: 'Term ' + (y.terms.length + 1), from: from <= y.to ? from : '', to: from <= y.to ? y.to : '', hours: last ? clone(last.hours) : defaultHours() } };
  } else if (action === 'edit-term' && t && !A.locked(y, t, TODAY_ISO)) dialog = { kind: 'term', y, old: t, d: clone(t) };
  else if (action === 'delete-term' && t && s === 'Upcoming' && !A.locked(y, t, TODAY_ISO)) dialog = { kind: 'delete', y, d: t };
  else if (action === 'add-hour') { dialog.d.hours.push({ name: '', days: [1, 2, 3, 4, 5], start: '', end: '' }); drawDialog('[data-hour="' + (dialog.d.hours.length - 1) + '"]'); return; }
  else if (action === 'remove-hour') { dialog.d.hours.splice(+id, 1); drawDialog('[data-action="add-hour"]'); return; }
  else if (action === 'save') { saveDialog(); return; }
  else if (action === 'confirm-delete') { remove(); return; }
  else return;
  drawDialog();
});
app.addEventListener('input', e => {
  if(e.target.id==='term-search'){
    const q=e.target.value.trim().toLowerCase();
    for(const row of $$('.term-row'))row.hidden=!row.cells[0].textContent.toLowerCase().includes(q);
    for(const row of $$('.term-list .break'))row.hidden=!!q;
    const count=$$('.term-row:not([hidden])').length;
    $('.term-search b').textContent=count;
    $('.term-list>.empty').hidden=!!count;
    return;
  }
  const { key, hour, day } = e.target.dataset;
  if (!dialog?.d || (!key && !day)) return;
  if (e.target.matches('.picker')) return;
  if (day) { const h = dialog.d.hours[hour]; h.days = e.target.checked ? [...h.days, +day] : h.days.filter(x => x !== +day); }
  else if (hour != null) dialog.d.hours[hour][key] = e.target.matches('.time') ? readTime(e.target.value) : e.target.value;
  else if (key === 'all') dialog.d.all = e.target.checked;
  else {
    dialog.d[key] = e.target.value;
    if (e.target.matches('.date-text')) { const v = dialog.d[key] = readDate(e.target.value); e.target.nextElementSibling.value = A.validDate(v) ? v : ''; }
    if (key === 'country') Object.assign(dialog.d, { brand: '', centre: '' });
    if (key === 'brand') dialog.d.centre = '';
    if (['country', 'brand'].includes(key)) { drawDialog('[data-key="' + key + '"]'); return; }
  }
  check();
});
app.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('.picker')) { const text = t.previousElementSibling; if (t.value) text.value = dmy(t.value); text.dispatchEvent(new Event('input', { bubbles: true })); return; }
  if (t.matches('.date-text') && A.validDate(readDate(t.value))) t.value = dmy(readDate(t.value));
  if (dialog) check();
  if (t.matches('.time')) t.value = readTime(t.value);
  if(t.id==='year-view'){
    if(['centre','history'].includes(t.value)){tab=t.value;render();return}
    const v=savedViews()[+t.value];
    if(!t.value||!v)return resetGrid();
    activeView=t.value;f={...v.filters};s5Grid.reset('years');render();
    const q=$('.s5-tools input');q.value=v.query;q.dispatchEvent(new Event('input',{bubbles:true}));return;
  }
  const key = e.target.dataset.filter;
  if (!key || dialog) return;
  if (key === 'calendarYear') calendarYear = +e.target.value;
  else { f[key] = e.target.value; if (key === 'country') f.brand = f.centre = ''; if (key === 'brand') f.centre = ''; }
  message = ''; render(); $('[data-filter="' + key + '"]').focus();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && dialog) { dialog = null; drawDialog(); return; }
  if (e.key !== 'Tab' || !dialog) return;
  const items = $$('.dialog :is(button,input,select):not(:disabled)'), end = e.shiftKey ? items[0] : items.at(-1);
  if (document.activeElement === end) { e.preventDefault(); (e.shiftKey ? items.at(-1) : items[0]).focus(); }
});
onLangChange(render);
// The shell sends the role again when the frame finishes loading. Keep an open dialog if it did not change.
let lastRole = $('#role').value;
$('#role').addEventListener('change', e => { if (e.target.value === lastRole) return; lastRole = e.target.value; dialog = null; message = ''; resetGrid(); });
window.addEventListener('storage', e => { if (e.key === ACADEMIC_KEY && !dialog) { db = load(); render(); } });
// Row menus are fixed so the table can scroll: keep each one beside its trigger.
function placeMenu() {
  const open = $('details.menu[open]');
  if (!open) return;
  const box = open.querySelector('.options'), r = open.getBoundingClientRect();
  box.style.left = Math.max(8, r.right - box.offsetWidth) + 'px'; box.style.right = 'auto';
  box.style.top = (r.bottom + box.offsetHeight + 8 > innerHeight ? r.top - box.offsetHeight - 4 : r.bottom + 4) + 'px';
}
document.addEventListener('toggle', placeMenu, true);
document.addEventListener('scroll', placeMenu, true);
render();
