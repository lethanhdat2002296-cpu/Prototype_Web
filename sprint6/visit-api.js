// Mock EMS endpoints for FRS BBA-167 (website self-booking). Runs in the browser on the demo stores.
//   GET  /v1/visit-slots?country=SG&centre=TAM      Flow 1, EMS -> website (US-001)
//   POST /v1/visit-bookings                         Flow 2, website -> EMS (US-002)
// Every call returns { status, body, trace } and writes one API log row. A booking either saves all of
// its records or none of them (BR-010): the handlers work on copies and commit only on success.
'use strict';
const API_HORIZON_DAYS = 28;
const publicSlotId = s => CENTRE_CODES[s.centre] + '-' + s.date.replace(/-/g, '') + '-' + s.start.replace(':', '');
function slotFromPublicId(cal, id) {
  const m = /^([A-Z]{3})-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})$/.exec(String(id || '').trim().toUpperCase());
  if (!m) return null;
  const centre = centreByCode(m[1]), date = m[2] + '-' + m[3] + '-' + m[4], start = m[5] + ':' + m[6];
  if (!centre || !toIso(m[4]+'/'+m[3]+'/'+m[2])) return null;
  return slotsOn(cal, date).find(s => s.centre === centre && s.start === start) || null;
}
// BR-002: Slot of the centre, Available, not excluded, not passed, with at least one place left.
const bookable = s => s && s.status === 'Available' && !s.excluded && s.booked < s.cap && !slotPassed(s);
const slotJson = s => ({ slotId: publicSlotId(s), centre: { code: CENTRE_CODES[s.centre], name: s.centre }, date: dmy(s.date), start: s.start, end: s.end, visitType: VISIT_TYPES[s.type], remaining: s.cap - s.booked });
const apiError = (status, errorCode, message, fields) => ({ status, body: fields ? { errorCode, message, fields } : { errorCode, message } });

function logCall(crm, entry) {
  crm.apiLog.unshift({ id: 'A-' + crm.next.A++, at: new Date().toISOString(), ...entry });
  crm.apiLog = crm.apiLog.slice(0, 200);
}

// ---- Flow 1 -----------------------------------------------------------------
function apiGetSlots(ctx, query) {
  const q = query || {}, trace = [];
  const centre = centreByCode(q.centre), country = q.country ? countryByCode(q.country) : '';
  let res;
  if (!q.centre || !centre || (q.country && (!country || CENTRE_INFO[centre].country !== country))) {
    res = apiError(400, 'INVALID_CENTRE', 'Centre không hợp lệ.');
    trace.push('VAL-001: Centre thiếu, không tồn tại hoặc không thuộc Country.');
  } else {
    const slots = [];
    for (let i = 0; i < API_HORIZON_DAYS; i++) {
      const date = iso(addDays(TODAY, i));
      slots.push(...slotsOn(ctx.cal, date).filter(s => s.centre === centre && bookable(s)));
    }
    slots.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    res = { status: 200, body: { country: COUNTRY_CODES[CENTRE_INFO[centre].country], centre: { code: CENTRE_CODES[centre], name: centre }, slots: slots.map(slotJson) } };
    trace.push('BR-002: ' + slots.length + ' khung giờ còn trống trong ' + API_HORIZON_DAYS + ' ngày tới.');
    if (q.country) trace.push('BR-001: Country chỉ dùng kiểm tra Centre, không lưu.');
  }
  logCall(ctx.crm, { method: 'GET', path: '/v1/visit-slots', request: q, status: res.status, response: res.body, trace, source: ctx.source || 'Console' });
  return { ...res, trace };
}

// ---- Flow 2 -----------------------------------------------------------------
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, PHONE_RE = /^\+?\d{8,15}$/;
function validateBooking(b) {
  const f = [], p = b.parent || {}, c = b.child || {}, pr = b.preferences || {};
  // Console JSON is not guaranteed to contain text fields like the simulator does.
  for(const [prefix,object,keys] of [
    ['',b,['slotId','notes','campaign']],
    ['parent.',p,['fullName','relation','phone','email','idType','idNumber']],
    ['child.',c,['firstName','lastName','dateOfBirth']],
    ['preferences.',pr,['level','session','startDate']]
  ]){
    if(typeof object!=='object'||Array.isArray(object)){
      f.push({field:prefix.slice(0,-1)||'body',error:'object expected'});continue;
    }
    for(const key of keys)if(object[key]!=null&&typeof object[key]!=='string')
      f.push({field:prefix+key,error:'text expected'});
  }
  if(f.length)return f;
  const need = (v, name) => { if (!String(v ?? '').trim()) f.push({ field: name, error: 'required' }); };
  need(b.slotId, 'slotId'); need(p.fullName, 'parent.fullName'); need(p.phone, 'parent.phone');
  need(c.firstName, 'child.firstName'); need(c.lastName, 'child.lastName');
  if (p.phone && (/[^\d+().\s-]/.test(p.phone)||!PHONE_RE.test(normPhone(p.phone)))) f.push({ field: 'parent.phone', error: 'format' });
  if (p.email && !EMAIL_RE.test(String(p.email).trim())) f.push({ field: 'parent.email', error: 'format' });
  if (c.dateOfBirth && !toIso(c.dateOfBirth)) f.push({ field: 'child.dateOfBirth', error: 'format dd/mm/yyyy' });
  if (pr.startDate && !toIso(pr.startDate)) f.push({ field: 'preferences.startDate', error: 'format dd/mm/yyyy' });
  if (pr.level && !LEVELS.includes(pr.level)) f.push({ field: 'preferences.level', error: 'not in list' });
  if (pr.session && !SESSIONS.includes(pr.session)) f.push({ field: 'preferences.session', error: 'not in list' });
  return f;
}
// BR-006: same child full name and (same email or same date of birth). Inactive leads and leads
// closed more than EXCLUDE_YEARS ago are not compared.
function findLead(crm, name, email, dob, now) {
  const limit = yearsAgo(EXCLUDE_YEARS, now);
  return crm.leads.filter(l => l.status !== 'Inactive' && !(l.status === 'Closed' && (l.closedAt || '') < limit))
    .filter(l => norm(leadName(l)) === norm(name) && ((email && norm(l.email) === norm(email)) || (dob && l.dob === dob)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
// BR-007: if both records carry an ID number compare it; otherwise full name, phone and email together.
function findContact(crm, p) {
  return crm.contacts.filter(c => (c.idNumber && p.idNumber)
    ? norm(c.idNumber) === norm(p.idNumber)
    : norm(c.fullName) === norm(p.fullName) && normPhone(c.phone) === normPhone(p.phone) && !!p.email && norm(c.email) === norm(p.email));
}
// BR-008: same lead and all of Brand, Centre, Level, Start Date, Session equal; empty never matches.
function findEnquiry(crm, leadId, e) {
  const keys = ['brand', 'centre', 'level', 'startDate', 'session'];
  return crm.enquiries.find(x => x.leadId === leadId && !['Closed', 'Inactive'].includes(x.status) && keys.every(k => x[k] && e[k] && x[k] === e[k]));
}

function apiBook(ctx, body, opts = {}) {
  const trace = [], now = opts.now || new Date(), stamp = now.toISOString();
  const b = body && typeof body === 'object' ? body : {};
  let res, cal = ctx.cal, crm = ctx.crm;
  const fields = validateBooking(b);
  if (fields.length) {
    res = apiError(400, 'INVALID_INPUT', 'Dữ liệu không hợp lệ.', fields);
    trace.push('VAL-002: ' + fields.map(x => x.field).join(', ') + '. Không tạo bản ghi.');
  } else {
    const slot = slotFromPublicId(cal, b.slotId);
    if (!bookable(slot)) {
      res = apiError(409, 'SLOT_UNAVAILABLE', 'Khung giờ đã hết chỗ, vui lòng chọn khung giờ khác.');
      trace.push('VAL-003: Slot ' + b.slotId + (slot ? ' ở trạng thái ' + slot.status + (slot.excluded ? ' (ngày nghỉ)' : '') + ', còn ' + (slot.cap - slot.booked) + ' chỗ.' : ' không tồn tại.'));
    } else {
      // Work on copies; nothing is kept unless every step succeeds (BR-010).
      const c2 = clone(crm), cal2 = clone(cal), p = b.parent, ch = b.child, pr = b.preferences || {};
      const centre = slot.centre, childName = (ch.firstName.trim() + ' ' + ch.lastName.trim());
      const dob = ch.dateOfBirth ? toIso(ch.dateOfBirth) : '', email = (p.email || '').trim();
      trace.push('Bước 1 · Slot ' + b.slotId + ' còn ' + (slot.cap - slot.booked) + ' chỗ (BR-005).');
      // Lead
      let lead = findLead(c2, childName, email, dob, now)[0], leadAction;
      if (lead) {
        leadAction = 'reused';
        if (lead.status === 'Closed') { lead.status = 'New'; delete lead.closedAt; trace.push('Bước 2 · Lead ' + lead.id + ' trùng, Closed chưa quá ' + EXCLUDE_YEARS + ' năm → New (BR-006).'); }
        else trace.push('Bước 2 · Lead ' + lead.id + ' trùng, giữ trạng thái ' + lead.status + ' (BR-006).');
        c2.refLogs.unshift({ id: 'R-' + c2.next.R++, leadId: lead.id, source: 'Website form', campaign: b.campaign || '', centre, at: stamp, note: 'Website self-booking ' + b.slotId });
        if (!lead.centres.includes(centre)) { lead.centres.push(centre); trace.push('Bước 2 · Thêm ' + centre + ' vào Centre Sharing của Lead.'); }
      } else {
        leadAction = 'created';
        lead = { id: 'L-' + c2.next.L++, firstName: ch.firstName.trim(), lastName: ch.lastName.trim(), dob, email, status: 'New', centre, centres: [centre], createdAt: stamp, source: 'Website form' };
        c2.leads.unshift(lead); trace.push('Bước 2 · Không trùng Lead → tạo ' + lead.id + '.');
      }
      // Contact
      let contact = findContact(c2, {...p,email,idNumber:(p.idNumber||'').trim()})[0], contactAction;
      if (contact) {
        contactAction = 'reused';
        trace.push('Bước 3 · Contact ' + contact.id + ' trùng, không cập nhật thông tin (BR-007).');
        if (!contact.centres.includes(centre)) { contact.centres.push(centre); trace.push('Bước 3 · Thêm ' + centre + ' vào Centre Sharing của Contact.'); }
      } else {
        contactAction = 'created';
        contact = { id: 'C-' + c2.next.C++, fullName: p.fullName.trim(), phone: normPhone(p.phone), email, idType: p.idType || '', idNumber: (p.idNumber || '').trim(), centres: [centre], createdAt: stamp, source: 'Website form' };
        c2.contacts.unshift(contact); trace.push('Bước 3 · Không trùng Contact → tạo ' + contact.id + '.');
      }
      // Relationship
      if (!c2.relationships.some(r => r.contactId === contact.id && r.leadId === lead.id)) {
        c2.relationships.push({ contactId: contact.id, leadId: lead.id, type: 'Parent/guardian', relation: (p.relation || '').trim() });
        trace.push('Bước 4 · Tạo Relationship Parent/guardian ' + contact.id + ' – ' + lead.id + '.');
      } else trace.push('Bước 4 · Relationship đã có.');
      // Enquiry
      const want = { brand: CENTRE_INFO[centre].brand, centre, level: pr.level || '', startDate: pr.startDate ? toIso(pr.startDate) : '', session: pr.session || '' };
      let enquiry = findEnquiry(c2, lead.id, want), enquiryAction;
      if (enquiry) { enquiryAction = 'reused'; trace.push('Bước 5 · Enquiry ' + enquiry.id + ' trùng đủ 5 trường → dùng lại (BR-008).'); }
      else {
        enquiryAction = 'created';
        enquiry = { id: 'E-' + c2.next.E++, leadId: lead.id, ...want, status: 'New', source: 'Website form', channel: 'Website', owner: slot.host, notes: (b.notes || '').trim(), createdAt: stamp };
        c2.enquiries.unshift(enquiry); trace.push('Bước 5 · Tạo Enquiry ' + enquiry.id + ' New, Source Website form, Channel Website.');
      }
      if (opts.failAt === 'visit') {
        res = { status: 500, body: { errorCode: 'INTERNAL_ERROR', message: 'Không lưu được lượt tham quan.' } };
        trace.push('Bước 6 · Lỗi khi lưu lượt tham quan → huỷ toàn bộ bản ghi của yêu cầu (BR-010).');
      } else {
        const visit = { id: 'v' + c2.next.V++, slot: slot.id, type: slot.type, date: slot.date, start: slot.start, end: slot.end, centre, host: slot.host, parent: contact.fullName, child: leadName(lead), enquiry: enquiry.id, status: 'Confirmed', source: 'Website self-booking', at: stamp };
        cal2.visits.push(visit);
        const after = slotsOn(cal2, slot.date).find(s => s.id === slot.id);
        trace.push('Bước 6 · Tạo lượt tham quan ' + visit.id + '; Slot còn ' + (after.cap - after.booked) + ' chỗ (BR-009).');
        res = { status: 201, body: { result: 'success', enquiryId: enquiry.id, centre: { code: CENTRE_CODES[centre], name: centre }, date: dmy(slot.date), start: slot.start, end: slot.end } };
        cal = cal2; crm = c2;
        crm.lastBooking = { lead: leadAction, contact: contactAction, enquiry: enquiryAction, leadId: lead.id, contactId: contact.id, enquiryId: enquiry.id, visitId: visit.id };
      }
    }
  }
  logCall(crm, { method: 'POST', path: '/v1/visit-bookings', request: b, status: res.status, response: res.body, trace, source: ctx.source || 'Console', outcome: res.status === 201 ? crm.lastBooking : null });
  return { ...res, trace, cal, crm };
}
// Run against the saved demo data and keep the result.
function callLive(fn, arg, source, opts) {
  const ctx = { cal: loadCal(), crm: loadCrm(), source };
  const r = fn(ctx, arg, opts);
  try {
    // A GET or failed booking only appends a log. Never write a stale calendar back.
    commitDemo(r.crm || ctx.crm, r.status===201 ? r.cal : null);
  } catch {
    return {...apiError(500,'INTERNAL_ERROR','Không lưu được dữ liệu. Vui lòng kiểm tra bộ nhớ trình duyệt.'),trace:['BR-010: Không ghi nhận đặt lịch.']};
  }
  return r;
}

// Web Locks serialize writers, but another window can still have a stale localStorage
// cache on hand-off. IndexedDB holds only the commit token, never a second calendar.
let syncDb, committedRevision;
function openSyncDb(){
  return syncDb ||= new Promise((resolve,reject)=>{
    const request=indexedDB.open('s6-visit-sync',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('sync');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
function revision(db,token){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('sync',token?'readwrite':'readonly');
    const store=tx.objectStore('sync');
    const request=token?store.put({token,at:Date.now()},'last'):store.get('last');
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=()=>reject(tx.error);
  });
}
async function withDemoLock(work){
  const locks=globalThis.navigator?.locks;
  if(!locks)return work();
  return locks.request('s6-visit-bookings',async()=>{
    const db=await openSyncDb().catch(()=>null);
    const last=db&&await revision(db);
    // A full demo reset can also clear localStorage independently of IndexedDB.
    if(last && Date.now()-last.at<10000){
      const ready=()=>[CRM_KEY,CAL_KEY].every(key=>store(key,null)?.bookingRevision===last.token);
      for(let i=0;i<50&&!ready();i++)await new Promise(resolve=>setTimeout(resolve,20));
      if(!ready()){
        if(localStorage.getItem(CRM_KEY)&&localStorage.getItem(CAL_KEY)){
          toast('Calendar data is still syncing. Please refresh and try again.');
          return;
        }
      }
    }
    committedRevision=null;
    const result=work();
    if(committedRevision){
      if(db)await revision(db,committedRevision);
      else await new Promise(resolve=>setTimeout(resolve,60));
    }
    return result;
  });
}
function commitDemo(crm,cal){
  const before=localStorage.getItem(CRM_KEY);
  if(cal)crm.bookingRevision=cal.bookingRevision=crypto.randomUUID();
  localStorage.setItem(CRM_KEY, JSON.stringify(crm));
  if(!cal)return;
  try { localStorage.setItem(CAL_KEY,JSON.stringify(cal)); committedRevision=cal.bookingRevision; }
  catch (error) {
    if(before===null)localStorage.removeItem(CRM_KEY);
    else localStorage.setItem(CRM_KEY,before);
    throw error;
  }
}
