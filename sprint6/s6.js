// Shared helpers for the Sprint 6 screens. Row actions follow the Rating scales ⋯ menu.
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = x => structuredClone(x);
const btn = (label, act, id = '', cls = '', extra = '') =>
  '<button type="button" class="btn ' + cls + '" data-action="' + act + '" data-id="' + esc(id) + '"' + extra + '>' + esc(label) + '</button>';
// items: [[label, action, id, danger?]]. Returns '' when no action applies, so the trigger is omitted.
function rowMenu(rowName, items) {
  const list = items.filter(Boolean);
  if (!list.length) return '';
  return '<details class="menu"><summary aria-label="Actions for ' + esc(rowName) + '">⋯</summary><div class="options">' +
    list.map(([label, act, id, danger]) => btn(label, act, id, danger ? 'danger' : '')).join('') + '</div></details>';
}
function closeMenus(except) { $$('details.menu[open],details.ddl[open]').forEach(d => { if (d !== except) d.open = false; }); }
document.addEventListener('toggle', e => {
  const d = e.target;
  if (!(d instanceof HTMLDetailsElement) || !d.open || !(d.classList.contains('menu') || d.classList.contains('ddl'))) return;
  closeMenus(d);
  const options = d.querySelector('.options');
  if (!options) return;
  options.classList.remove('up');
  const r = options.getBoundingClientRect();
  if (r.bottom > window.innerHeight - 6 && d.getBoundingClientRect().top > r.height + 10) options.classList.add('up');
}, true);
document.addEventListener('click', e => {
  const inMenu = e.target.closest('details.menu,details.ddl');
  if (inMenu && e.target.closest('summary')) closeMenus(inMenu);
  if (!inMenu) closeMenus();
  else if (inMenu.classList.contains('menu') && e.target.closest('.options [data-action]')) inMenu.open = false;
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const open = $('details.menu[open],details.ddl[open]');
  if (open) { e.preventDefault(); e.stopImmediatePropagation(); open.open = false; open.querySelector('summary').focus(); }
}, true);
let toastTimer;
function toast(text) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = text; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 4200);
}
function download(name, text, type = 'text/csv') {
  const blob = new Blob(['﻿' + text], { type: type + ';charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
const csv = rows => rows.map(r => r.map(v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\n');
function store(key, seed) {
  let data;
  try { data = JSON.parse(localStorage.getItem(key) || 'null'); } catch { data = null; }
  return data || clone(seed);
}
function save(key, data) { try { localStorage.setItem(key, JSON.stringify(data)); } catch {} }
let S6_LOCALE = 'en-GB';
const fmtDate = iso => iso ? new Date(iso + (iso.length === 10 ? 'T00:00:00' : '')).toLocaleDateString(S6_LOCALE, { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const fmtTime = iso => iso ? new Date(iso).toLocaleString(S6_LOCALE, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const initials = name => String(name).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const maskId = v => v ? '•••' + String(v).slice(-4) : '—';
const money = (n, cur = 'SGD') => cur + ' ' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Keep the focused text input when a screen re-renders on each keystroke.
function keepFocus(id, fn) {
  const el = document.getElementById(id), at = el?.selectionStart;
  fn();
  const again = document.getElementById(id);
  if (again) { again.focus(); try { again.setSelectionRange(at, at); } catch {} }
}

// The demo toolbar asks the active frame for a preview. Write only after
// confirmation, and reject a stale preview if another window saved meanwhile.
function previewFreshData() {
  const calendar = typeof CAL_KEY !== 'undefined';
  const key = calendar ? CAL_KEY : KEY;
  const raw = localStorage.getItem(key);
  const data = raw ? JSON.parse(raw) : clone(db);
  const rows = [];
  if (calendar) {
    const holidays = data.holidays.length, events = data.events.length;
    cleanCalendar(data);
    rows.push(['Holidays', holidays-data.holidays.length], ['Events', events-data.events.length]);
    addReviewExamples(data);
  } else {
    for (const [kind,list] of Object.entries(data.categories)) {
      data.categories[kind] = list.filter(c=>!/^c\d+$/.test(c.id));
      for(const c of data.categories[kind])if(c.parent && !data.categories[kind].some(p=>p.id===c.parent))c.parent='';
      rows.push([kind==='inquiry'?'Inquiry':'Announcement',list.length-data.categories[kind].length]);
    }
  }
  return {rows, commit() {
    if (raw!==localStorage.getItem(key)) throw new Error('Dữ liệu đã thay đổi. Hãy mở lại Fresh Data.');
    localStorage.setItem(key, JSON.stringify(data));
    db = calendar ? loadCal() : data;
    dialog = null;

    message = 'Đã dọn dữ liệu thử nghiệm.';
    render();
  }};
}
