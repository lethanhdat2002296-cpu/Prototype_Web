// EN / VI for Sprint 6 screens. Screens are written in English; Vietnamese is applied to the rendered page.
// Each screen adds its words with i18nAdd(dict, parts). The choice is shared by every screen (localStorage 's6-lang').
'use strict';
const I18N_KEY = 's6-lang';
let lang = (() => { try { return localStorage.getItem(I18N_KEY) === 'vi' ? 'vi' : 'en'; } catch { return 'en'; } })();
S6_LOCALE = lang === 'vi' ? 'vi-VN' : 'en-GB';
document.documentElement.lang = lang;
const I18N = { dict: {}, parts: [] };
function i18nAdd(dict, parts = []) { Object.assign(I18N.dict, dict); I18N.parts.push(...parts); }
// Exact text first, then the phrase rules in order.
function viText(str) {
  const core = String(str).trim();
  if (!core) return str;
  let out = I18N.dict[core];
  if (out === undefined) { out = core; for (const [re, rep] of I18N.parts) out = out.replace(re, rep); }
  const terms = {administration:'Quản trị',holiday:'ngày nghỉ',holidays:'ngày nghỉ',country:'quốc gia',centre:'cơ sở',brand:'thương hiệu',host:'người phụ trách',trial:'học thử',event:'sự kiện','open day':'ngày hội trải nghiệm','slot visit':'khung giờ tham quan','enrolment staff':'nhân viên tuyển sinh','hq admin':'quản trị viên trụ sở','centre director':'giám đốc cơ sở'};
  out=out.replace(/\b(Administration|Holidays?|Country|Centre Director|Centre|Brand|Host|Trial|Event|Open Day|Slot visit|Enrolment staff|HQ Admin)\b/gi,(word,match,index)=>{
    const label=terms[word.toLowerCase()];
    return index===0?label[0].toUpperCase()+label.slice(1):label;
  });
  return String(str).replace(core, out);
}
// Translate a sentence-by-sentence message (state lines, toasts).
const viMessage = text => viText(text).split(/(?<=[.!?]) (?=[A-Z“0-9])/).map(viText).join(' ');
const L = text => lang === 'vi' ? viMessage(text) : text;
function translate(root) {
  if (lang !== 'vi' || !root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.parentElement && n.parentElement.closest('[data-no-i18n]')) continue;
    const v = n.parentElement && n.parentElement.closest('.state, .toast') ? viMessage(n.nodeValue) : viText(n.nodeValue);
    if (v !== n.nodeValue) n.nodeValue = v;
  }
  root.querySelectorAll('[title],[placeholder],[aria-label]').forEach(el => ['title', 'placeholder', 'aria-label'].forEach(a => {
    if (el.hasAttribute(a)) el.setAttribute(a, el.getAttribute(a).split('\n').map(viText).join('\n'));
  }));
}
const langToggle = () => ''; // Shared toolbar in language.js
function setLang(next) {
  lang = next === 'vi' ? 'vi' : 'en';
  S6_LOCALE = lang === 'vi' ? 'vi-VN' : 'en-GB';
  document.documentElement.lang = lang;
  try { localStorage.setItem(I18N_KEY, lang); } catch {}
}
// Another screen changed the language: follow it.
function onLangChange(rerender) { window.addEventListener('storage', e => { if (e.key === I18N_KEY) { setLang(e.newValue); rerender(); } }); }
const baseToast = toast;
toast = text => baseToast(L(text));
// Words shared by both calendar screens.
i18nAdd({
  'Close': 'Đóng', 'Cancel': 'Huỷ', 'Save': 'Lưu', 'Back': 'Quay lại', 'Yes': 'Có', 'No': 'Không', 'View': 'Xem', 'Edit': 'Sửa', 'Delete': 'Xoá',
  'Clear filters': 'Xoá bộ lọc', 'History': 'Lịch sử', 'Actions': 'Thao tác', 'Status': 'Trạng thái', 'Action': 'Thao tác', 'By': 'Người thực hiện',
  'When': 'Thời gian', 'Details': 'Chi tiết', 'No changes yet.': 'Chưa có thay đổi.', 'Fields marked * are required.': 'Trường có dấu * là bắt buộc.',
  'Date and time': 'Ngày giờ', 'Visit type': 'Loại visit', 'Available': 'Còn trống', 'Canceled': 'Đã huỷ', 'Restore': 'Khôi phục', 'Can restore': 'Khôi phục được',
  'Show to parents': 'Hiển thị cho phụ huynh', 'Note': 'Ghi chú', 'Level': 'Cấp áp dụng', 'Applies to': 'Áp dụng cho', 'Created by': 'Người tạo',
  'Do you want to keep these visit slots?': 'Bạn có muốn giữ các slot visit này lại không?',
  'Slots to restore': 'Slot chờ khôi phục', 'Slot time has passed': 'Giờ của Slot đã qua', 'Visit Slot Schedule is no longer Active': 'Visit Slot Schedule không còn Active',
  'Date is excluded by another holiday or event': 'Ngày bị Holiday hoặc sự kiện khác loại trừ', 'Overlaps another slot': 'Trùng giờ với Slot khác',
  'Canceled visit slots': 'Huỷ Slot visit', 'Kept visit slots': 'Giữ Slot visit', 'Restored visit slots': 'Khôi phục Slot visit', 'Visit slots': 'Slot visit'
}, [
  [/^Actions for /, 'Thao tác cho '], [/^Restore slot /, 'Khôi phục Slot '], [/^🔒 (.+)$/, (m, r) => '🔒 ' + viText(r)],
  [/(\d+) visit slots? canceled\. The slot creator and the event creator were notified\./g, 'Đã huỷ $1 Slot visit. Người tạo Slot visit và người tạo sự kiện đã được thông báo.'],
  [/(\d+) visit slots? canceled\. The slot creator and the holiday creator were notified\./g, 'Đã huỷ $1 Slot visit. Người tạo Slot visit và người tạo Holiday đã được thông báo.'],
  [/(\d+) visit slots? canceled\. The slot creator and the person importing were notified\./g, 'Đã huỷ $1 Slot visit. Người tạo Slot visit và người nhập file đã được thông báo.'],
  [/(\d+) visit slots? kept on the calendar\./g, 'Giữ $1 Slot visit trên lịch.'],
  [/(\d+) slots? restored to Available\. The slot creator was notified\./g, 'Đã khôi phục $1 Slot về Available. Người tạo Slot visit đã được thông báo.'],
  [/(\d+) slots? restored to Available; the slot creator was notified\./g, 'Đã khôi phục $1 Slot về Available; người tạo Slot visit đã được thông báo.']
]);
