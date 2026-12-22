// Acceptance scenarios of FRS BBA-167 (AC-001..AC-013 + BR-010, BR-006 threshold).
// Each scenario runs in a sandbox copy of the demo data and never changes the saved stores.
'use strict';
function sandbox(baseCal) {
  const cal = clone(baseCal), crm = crmSeed();
  return { cal, crm, source: 'Scenario' };
}
// A future Available slot of the centre with the given capacity, emptied of visits.
function pickSlot(ctx, centre, cap = 2, skip = 0) {
  for (let i = 2; i < API_HORIZON_DAYS; i++) {
    const date = iso(addDays(TODAY, i));
    const list = slotsOn(ctx.cal, date).filter(s => s.centre === centre && s.status !== 'Canceled' && s.status !== 'Pending approve' && !s.excluded && s.cap === cap && !ctx.cal.slots[s.id]);
    for (const s of list) {
      if (skip-- > 0) continue;
      ctx.cal.visits = ctx.cal.visits.filter(v => v.slot !== s.id);
      return slotsOn(ctx.cal, date).find(x => x.id === s.id);
    }
  }
  throw new Error('No free slot for ' + centre);
}
const fillSlot = (ctx, s, n) => { for (let i = 0; i < n; i++) ctx.cal.visits.push({ id: 'fx' + i + s.id, slot: s.id, type: s.type, date: s.date, start: s.start, end: s.end, centre: s.centre, host: s.host, parent: 'Fixture', enquiry: 'E-0', status: 'Confirmed' }); };
const remaining = (ctx, s) => { const x = slotsOn(ctx.cal, s.date).find(y => y.id === s.id); return x.cap - x.booked; };
const booking = (slot, over = {}) => ({
  slotId: publicSlotId(slot),
  parent: { fullName: 'Anna Tan', phone: '+6581112222', email: 'anna.tan@example.com', idType: '', idNumber: '', ...(over.parent || {}) },
  child: { firstName: 'Mia', lastName: 'Tan', dateOfBirth: '10/03/2023', ...(over.child || {}) },
  preferences: { level: 'K1', session: 'Full Day', startDate: '01/02/2027', ...(over.preferences || {}) },
  notes: over.notes ?? 'Booked from the website', campaign: 'Website'
});
const counts = ctx => ({ contacts: ctx.crm.contacts.length, leads: ctx.crm.leads.length, enquiries: ctx.crm.enquiries.length, visits: ctx.cal.visits.length, relationships: ctx.crm.relationships.length });
// Apply a call result to the sandbox, as the live screens do.
const call = (ctx, fn, arg, opts) => { const r = fn(ctx, arg, opts); if (r.cal) ctx.cal = r.cal; if (r.crm) ctx.crm = r.crm; return r; };
const T = 'Small Wonder Tampines', B = 'Small Wonder Bukit Timah';
const addLead = (ctx, o) => { const l = { id: 'L-9' + ctx.crm.leads.length, firstName: 'Mia', lastName: 'Tan', dob: '2023-03-10', email: 'tan.home@example.com', status: 'In progress', centre: B, centres: [B], createdAt: '2026-06-01T09:00:00.000Z', ...o }; ctx.crm.leads.push(l); return l; };

const VISIT_API_SCENARIOS = [
  { id: 'AC-001', rules: 'FR-001, FR-002, BR-002', title: 'Chỉ trả Slot còn chỗ',
    given: 'Ngày D: Slot A sức chứa 2 chưa đặt; Slot B sức chứa 2 đã đủ 2 lượt.', when: 'GET country=SG, centre=TAM.', then: 'Có A với remaining 2; không có B.',
    run(ctx, ck) {
      const a = pickSlot(ctx, T), b = pickSlot(ctx, T, 2, 1); fillSlot(ctx, b, 2);
      const r = call(ctx, apiGetSlots, { country: 'SG', centre: 'TAM' });
      const ids = r.body.slots.map(s => s.slotId);
      ck('HTTP 200', r.status === 200, r.status);
      ck('Slot A có trong danh sách, remaining = 2', r.body.slots.find(s => s.slotId === publicSlotId(a))?.remaining === 2, publicSlotId(a));
      ck('Slot B (hết chỗ) không có', !ids.includes(publicSlotId(b)), publicSlotId(b));
      ck('Sắp theo ngày, giờ bắt đầu', ids.join() === [...r.body.slots].sort((x, y) => (toIso(x.date) + x.start).localeCompare(toIso(y.date) + y.start)).map(s => s.slotId).join());
      return [r];
    } },
  { id: 'AC-002', rules: 'BR-002', title: 'Không trả Slot Canceled, Pending approve',
    given: 'Slot X Canceled, Slot Y Pending approve.', when: 'GET centre=TAM.', then: 'X, Y không có trong danh sách.',
    run(ctx, ck) {
      const x = pickSlot(ctx, T), y = pickSlot(ctx, T, 2, 1);
      ctx.cal.slots[x.id] = { ...slotSnapshot(x), status: 'Canceled' }; ctx.cal.slots[y.id] = { ...slotSnapshot(y), status: 'Pending approve' };
      const r = call(ctx, apiGetSlots, { centre: 'TAM' }), ids = r.body.slots.map(s => s.slotId);
      ck('Slot Canceled không có', !ids.includes(publicSlotId(x)), publicSlotId(x));
      ck('Slot Pending approve không có', !ids.includes(publicSlotId(y)), publicSlotId(y));
      return [r];
    } },
  { id: 'AC-003', rules: 'BR-001, VAL-001', title: 'Centre không thuộc Country',
    given: 'TAM thuộc Singapore.', when: 'GET country=MY, centre=TAM.', then: 'Lỗi "Centre không hợp lệ.", không có danh sách.',
    run(ctx, ck) {
      const r = call(ctx, apiGetSlots, { country: 'MY', centre: 'TAM' });
      ck('HTTP 400, INVALID_CENTRE', r.status === 400 && r.body.errorCode === 'INVALID_CENTRE', r.status + ' ' + r.body.errorCode);
      ck('Nội dung "Centre không hợp lệ."', r.body.message === 'Centre không hợp lệ.');
      ck('Không trả danh sách', !('slots' in r.body));
      return [r];
    } },
  { id: 'AC-004', rules: 'FR-001, BR-003', title: 'Centre hết khung giờ',
    given: 'Mọi Slot của LVW trong 28 ngày tới đã đủ chỗ.', when: 'GET centre=LVW.', then: 'Danh sách rỗng, HTTP 200.',
    run(ctx, ck) {
      for (let i = 0; i < API_HORIZON_DAYS; i++) for (const s of slotsOn(ctx.cal, iso(addDays(TODAY, i)))) if (s.centre === 'Learning Vision Woodlands') fillSlot(ctx, s, s.cap);
      const r = call(ctx, apiGetSlots, { centre: 'LVW' });
      ck('HTTP 200', r.status === 200, r.status);
      ck('slots rỗng', Array.isArray(r.body.slots) && r.body.slots.length === 0, r.body.slots?.length);
      return [r];
    } },
  { id: 'AC-005', rules: 'FR-003..006, BR-006..009, DATA-002', title: 'Đặt lịch mới, tạo đủ bản ghi',
    given: 'Slot S1 sức chứa 2 chưa đặt. Chưa có Anna Tan, Mia Tan.', when: 'POST đặt S1 cho Anna Tan, trẻ Mia Tan.', then: 'Tạo Contact, Lead, Relationship, Enquiry New tại TAM, lượt tham quan; S1 còn 1; trả mã Enquiry.',
    run(ctx, ck) {
      const s = pickSlot(ctx, T), before = counts(ctx);
      const r = call(ctx, apiBook, booking(s)), after = counts(ctx), o = ctx.crm.lastBooking;
      ck('HTTP 201, có enquiryId', r.status === 201 && /^E-/.test(r.body.enquiryId), r.status + ' ' + r.body.enquiryId);
      ck('Tạo 1 Contact, 1 Lead, 1 Relationship, 1 Enquiry, 1 lượt tham quan', after.contacts - before.contacts === 1 && after.leads - before.leads === 1 && after.relationships - before.relationships === 1 && after.enquiries - before.enquiries === 1 && after.visits - before.visits === 1);
      const e = enquiryById(ctx.crm, r.body.enquiryId);
      ck('Enquiry New tại TAM, Source Website form, Channel Website', e?.status === 'New' && e.centre === T && e.source === 'Website form' && e.channel === 'Website');
      ck('Lead có Centre là TAM', leadById(ctx.crm, o.leadId)?.centre === T);
      ck('S1 còn 1 chỗ', remaining(ctx, s) === 1, remaining(ctx, s));
      ck('Lượt tham quan hiện trên Calender (cùng Slot, Enquiry)', ctx.cal.visits.some(v => v.slot === s.id && v.enquiry === e?.id));
      return [r];
    } },
  { id: 'AC-006', rules: 'BR-002, BR-009', title: 'Đặt chỗ cuối, Slot hết chỗ',
    given: 'Như AC-005 sau khi đặt (S1 còn 1).', when: 'Phụ huynh khác đặt S1 cho Leo Lim.', then: 'Thành công; S1 hết chỗ; GET không còn S1.',
    run(ctx, ck) {
      const s = pickSlot(ctx, T);
      const r1 = call(ctx, apiBook, booking(s));
      const r2 = call(ctx, apiBook, booking(s, { parent: { fullName: 'Ken Lim', phone: '+6583334444', email: 'ken.lim@example.com' }, child: { firstName: 'Leo', lastName: 'Lim', dateOfBirth: '02/07/2023' } }));
      ck('Lần 2 HTTP 201', r2.status === 201, r2.status);
      ck('S1 còn 0 chỗ', remaining(ctx, s) === 0);
      const g = call(ctx, apiGetSlots, { centre: 'TAM' });
      ck('GET không còn S1', !g.body.slots.some(x => x.slotId === publicSlotId(s)));
      return [r1, r2, g];
    } },
  { id: 'AC-007', rules: 'BR-005, BR-010, VAL-003', title: 'Hai yêu cầu cùng giành chỗ cuối',
    given: 'S1 còn 1 chỗ.', when: 'Hai yêu cầu đặt S1 đến gần như cùng lúc.', then: 'Yêu cầu đến trước thành công; yêu cầu sau lỗi hết chỗ, không tạo bản ghi.',
    run(ctx, ck) {
      const s = pickSlot(ctx, T); fillSlot(ctx, s, 1);
      const r1 = call(ctx, apiBook, booking(s));
      const mid = counts(ctx);
      const r2 = call(ctx, apiBook, booking(s, { parent: { fullName: 'Ken Lim', phone: '+6583334444', email: 'ken.lim@example.com' }, child: { firstName: 'Leo', lastName: 'Lim' } }));
      ck('Yêu cầu 1 HTTP 201', r1.status === 201, r1.status);
      ck('Yêu cầu 2 HTTP 409 SLOT_UNAVAILABLE', r2.status === 409 && r2.body.errorCode === 'SLOT_UNAVAILABLE', r2.status);
      ck('Nội dung "Khung giờ đã hết chỗ, vui lòng chọn khung giờ khác."', r2.body.message === 'Khung giờ đã hết chỗ, vui lòng chọn khung giờ khác.');
      ck('Yêu cầu 2 không tạo bản ghi nào', JSON.stringify(counts(ctx)) === JSON.stringify(mid));
      ck('Không có số chỗ âm', remaining(ctx, s) === 0, remaining(ctx, s));
      return [r1, r2];
    } },
  { id: 'AC-008', rules: 'FR-004, BR-006', title: 'Lead trùng đang In progress',
    given: 'Lead Mia Tan, ngày sinh 10/03/2023, In progress, Centre Sharing BKT.', when: 'Đặt Slot của TAM cho Mia Tan, ngày sinh 10/03/2023.', then: 'Không tạo Lead; ghi Reference Log; thêm TAM vào Centre Sharing; giữ In progress.',
    run(ctx, ck) {
      const l = addLead(ctx, {}), s = pickSlot(ctx, T), n = ctx.crm.leads.length;
      const r = call(ctx, apiBook, booking(s));
      const x = leadById(ctx.crm, l.id);
      ck('HTTP 201', r.status === 201, r.status);
      ck('Không tạo Lead mới', ctx.crm.leads.length === n);
      ck('Có Reference Log cho Lead', ctx.crm.refLogs.some(g => g.leadId === l.id && g.centre === T));
      ck('Centre Sharing có TAM', x.centres.includes(T), x.centres.join(', '));
      ck('Trạng thái giữ In progress', x.status === 'In progress', x.status);
      return [r];
    } },
  { id: 'AC-009', rules: 'BR-006', title: 'Lead Closed chưa quá 3 năm mở lại',
    given: 'Lead Mia Tan Closed 1 năm trước.', when: 'Đặt lịch cho Mia Tan khớp Lead.', then: 'Dùng Lead hiện có, chuyển New, ghi Reference Log.',
    run(ctx, ck) {
      const l = addLead(ctx, { status: 'Closed', closedAt: yearsAgo(1) }), s = pickSlot(ctx, T), n = ctx.crm.leads.length;
      const r = call(ctx, apiBook, booking(s));
      ck('Không tạo Lead mới', ctx.crm.leads.length === n);
      ck('Lead chuyển New', leadById(ctx.crm, l.id).status === 'New', leadById(ctx.crm, l.id).status);
      ck('Có Reference Log', ctx.crm.refLogs.some(g => g.leadId === l.id));
      return [r];
    } },
  { id: 'AC-009b', rules: 'BR-006', title: 'Lead Closed quá 3 năm không đối chiếu',
    given: 'Lead Mia Tan Closed 4 năm trước.', when: 'Đặt lịch cho Mia Tan.', then: 'Tạo Lead mới; Lead cũ giữ Closed.',
    run(ctx, ck) {
      const l = addLead(ctx, { status: 'Closed', closedAt: yearsAgo(4) }), s = pickSlot(ctx, T), n = ctx.crm.leads.length;
      const r = call(ctx, apiBook, booking(s));
      ck('Tạo Lead mới', ctx.crm.leads.length === n + 1);
      ck('Lead cũ giữ Closed', leadById(ctx.crm, l.id).status === 'Closed');
      return [r];
    } },
  { id: 'AC-010', rules: 'FR-004, BR-007', title: 'Contact trùng họ tên, điện thoại, email',
    given: 'Contact Anna Tan cùng họ tên, điện thoại, email; chưa có mã định danh; Centre Sharing BKT.', when: 'Đặt Slot của TAM với thông tin Anna Tan giống hệt.', then: 'Không tạo Contact; không đổi thông tin; thêm TAM; tạo Relationship nếu chưa có.',
    run(ctx, ck) {
      const c = { id: 'C-9001', fullName: 'Anna Tan', phone: '+6581112222', email: 'anna.tan@example.com', idType: '', idNumber: '', centres: [B], createdAt: '2026-05-01T09:00:00.000Z', source: 'Phone' };
      ctx.crm.contacts.push(c); const snap = JSON.stringify({ ...c, centres: 0 });
      const s = pickSlot(ctx, T), n = ctx.crm.contacts.length;
      const r = call(ctx, apiBook, booking(s, { parent: { fullName: '  anna TAN ', phone: '+65 8111 2222' } }));
      const x = contactById(ctx.crm, 'C-9001');
      ck('Không tạo Contact mới', ctx.crm.contacts.length === n);
      ck('Không đổi thông tin cá nhân', JSON.stringify({ ...x, centres: 0 }) === snap);
      ck('Centre Sharing có TAM', x.centres.includes(T), x.centres.join(', '));
      ck('Có Relationship với Lead', ctx.crm.relationships.some(rel => rel.contactId === 'C-9001' && rel.leadId === ctx.crm.lastBooking.leadId));
      return [r];
    } },
  { id: 'AC-011', rules: 'FR-004, FR-005, BR-008, BR-009', title: 'Enquiry trùng đủ 5 trường',
    given: 'Lead Mia Tan có Enquiry New tại TAM, K1, 01/02/2027, Full Day.', when: 'Đặt Slot của TAM với cùng Level, Start Date, Session.', then: 'Không tạo Enquiry; lượt tham quan gắn Enquiry cũ; Slot giảm 1.',
    run(ctx, ck) {
      const l = addLead(ctx, { centres: [T] }), s = pickSlot(ctx, T);
      ctx.crm.enquiries.push({ id: 'E-9001', leadId: l.id, brand: 'Small Wonder', centre: T, level: 'K1', session: 'Full Day', startDate: '2027-02-01', status: 'New', source: 'Phone', channel: 'Offline', owner: '', notes: '', createdAt: '2026-06-01T09:00:00.000Z' });
      const n = ctx.crm.enquiries.length, r = call(ctx, apiBook, booking(s));
      ck('Không tạo Enquiry mới', ctx.crm.enquiries.length === n);
      ck('Trả mã Enquiry cũ E-9001', r.body.enquiryId === 'E-9001', r.body.enquiryId);
      ck('Lượt tham quan gắn E-9001', ctx.cal.visits.some(v => v.slot === s.id && v.enquiry === 'E-9001'));
      ck('Slot giảm 1 chỗ', remaining(ctx, s) === 1);
      return [r];
    } },
  { id: 'AC-012', rules: 'BR-008', title: 'Khác Session → Enquiry mới',
    given: 'Như AC-011.', when: 'Đặt lịch với Session Half Day (AM).', then: 'Tạo Enquiry mới; Slot giảm 1.',
    run(ctx, ck) {
      const l = addLead(ctx, { centres: [T] }), s = pickSlot(ctx, T);
      ctx.crm.enquiries.push({ id: 'E-9001', leadId: l.id, brand: 'Small Wonder', centre: T, level: 'K1', session: 'Full Day', startDate: '2027-02-01', status: 'New', source: 'Phone', channel: 'Offline', owner: '', notes: '', createdAt: '2026-06-01T09:00:00.000Z' });
      const n = ctx.crm.enquiries.length, r = call(ctx, apiBook, booking(s, { preferences: { session: 'Half Day (AM)' } }));
      ck('Tạo Enquiry mới', ctx.crm.enquiries.length === n + 1 && r.body.enquiryId !== 'E-9001', r.body.enquiryId);
      ck('Slot giảm 1 chỗ', remaining(ctx, s) === 1);
      return [r];
    } },
  { id: 'AC-013', rules: 'VAL-002, BR-004, BR-010', title: 'Thiếu số điện thoại phụ huynh',
    given: '—', when: 'POST thiếu parent.phone.', then: 'Lỗi kèm trường số điện thoại; không tạo bản ghi; số chỗ không đổi.',
    run(ctx, ck) {
      const s = pickSlot(ctx, T), before = counts(ctx);
      const r = call(ctx, apiBook, booking(s, { parent: { phone: '' } }));
      ck('HTTP 400 INVALID_INPUT', r.status === 400 && r.body.errorCode === 'INVALID_INPUT', r.status);
      ck('Trường lỗi parent.phone', r.body.fields?.some(f => f.field === 'parent.phone'));
      ck('Không tạo bản ghi', JSON.stringify(counts(ctx)) === JSON.stringify(before));
      ck('Số chỗ không đổi', remaining(ctx, s) === 2);
      return [r];
    } },
  { id: 'BR-010', rules: 'BR-010', title: 'Lỗi giữa chừng → không giữ bản ghi nào',
    given: 'Slot S1 còn 2 chỗ; giả lập lỗi khi lưu lượt tham quan.', when: 'POST đặt S1.', then: 'HTTP 500; không có Contact, Lead, Enquiry mới; số chỗ không đổi.',
    run(ctx, ck) {
      const s = pickSlot(ctx, T), before = counts(ctx);
      const r = call(ctx, apiBook, booking(s), { failAt: 'visit' });
      ck('HTTP 500', r.status === 500, r.status);
      ck('Không giữ bản ghi nào', JSON.stringify(counts(ctx)) === JSON.stringify(before));
      ck('Số chỗ không đổi', remaining(ctx, s) === 2);
      return [r];
    } }
];
function runScenario(sc, baseCal) {
  const ctx = sandbox(baseCal), checks = [];
  const ck = (label, ok, detail) => checks.push({ label, ok: !!ok, detail: detail === undefined ? '' : String(detail) });
  let calls = [], error = '';
  try { calls = sc.run(ctx, ck) || []; } catch (e) { error = e.message; checks.push({ label: 'Lỗi khi chạy kịch bản', ok: false, detail: e.message }); }
  return { id: sc.id, pass: !error && checks.length > 0 && checks.every(c => c.ok), checks, calls: calls.map(c => ({ status: c.status, body: c.body, trace: c.trace })), log: ctx.crm.apiLog };
}
