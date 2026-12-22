// Demo CRM store for the Visit booking API (FRS BBA-167): Contact, Lead, Enquiry, Relationship,
// Reference Log and the API log. Slots and visits stay in the calendar store (calendar-data.js),
// so a booking made through the API shows on the Calender screen as well.
'use strict';
const CRM_KEY = 's6-crm-v1';
const CENTRE_CODES = {
  'Small Wonder Tampines': 'TAM', 'Small Wonder Bukit Timah': 'BKT', 'Agape Little Uni': 'ALU',
  'Learning Vision Woodlands': 'LVW', 'Small Wonder Kuala Lumpur': 'SKL'
};
const COUNTRY_CODES = { Singapore: 'SG', Malaysia: 'MY' };
const centreByCode = code => Object.keys(CENTRE_CODES).find(c => CENTRE_CODES[c] === String(code || '').toUpperCase()) || '';
const countryByCode = code => Object.keys(COUNTRY_CODES).find(c => COUNTRY_CODES[c] === String(code || '').toUpperCase()) || '';
const LEVELS = ['Infant Care', 'Playgroup', 'Pre-Nursery', 'Nursery', 'K1', 'K2'];
const SESSIONS = ['Full Day', 'Half Day (AM)', 'Half Day (PM)', 'Extended Full Day', 'Flexi Care 3', 'Emergency Care'];
const LEAD_STATUSES = ['New', 'In progress', 'Enrolled', 'Closed', 'Inactive'];
const ENQUIRY_STATUSES = ['New', 'In progress', 'Closed', 'Inactive'];
const EXCLUDE_YEARS = 3;
// Dates in the API and on screen are dd/mm/yyyy; the store keeps ISO.
const toIso = dmyText => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(dmyText || '').trim()); if (!m) return null; const d = new Date(+m[3], +m[2] - 1, +m[1]); return d.getDate() === +m[1] && d.getMonth() === +m[2] - 1 ? m[3] + '-' + m[2] + '-' + m[1] : null; };
const norm = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').trim().replace(/\s+/g, ' ').toLowerCase();
const normPhone = v => String(v ?? '').replace(/[^\d+]/g, '');
const yearsAgo = (n, from = new Date()) => { const d = new Date(from); d.setFullYear(d.getFullYear() - n); return d.toISOString(); };

// Brand and enquiry owner of the seeded centres, so the child record can read contacts without the calendar.
const SEED_CENTRES = { 'Small Wonder Tampines': ['Small Wonder', 'Rachel Goh'], 'Small Wonder Bukit Timah': ['Small Wonder', 'Kumar Sela'], 'Agape Little Uni': ['Agape', 'Siti Rahim'] };
// Contacts without a Lead, for adding a pickup person from an existing Contact (FRS-S6-05 BR-019).
const SAMPLE_CONTACTS = [
  { id: 'C-0901', fullName: 'Wong Jun Hao', phone: '+6591112233', email: 'junhao.wong@example.com', idType: 'NRIC', idNumber: 'S8634521C', centres: ['Small Wonder Tampines'], createdAt: '2026-07-06T01:00:00.000Z', source: 'Walk-in' },
  { id: 'C-0902', fullName: 'Nurul Huda', phone: '+6582223344', email: 'nurul.huda@example.com', idType: '', idNumber: '', centres: ['Small Wonder Tampines'], createdAt: '2026-07-13T01:00:00.000Z', source: 'Phone' },
  { id: 'C-0903', fullName: 'Tan Bee Hoon', phone: '+6583334455', email: 'beehoon.tan@example.com', idType: 'NRIC', idNumber: 'S7423456F', centres: ['Agape Little Uni'], createdAt: '2026-07-20T01:00:00.000Z', source: 'Event' },
  { id: 'C-0904', fullName: 'Lim Chee Keong', phone: '+60134445566', email: 'cheekeong.lim@example.com', idType: 'MyKad', idNumber: '850612-10-5543', centres: ['Small Wonder Kuala Lumpur'], createdAt: '2026-07-27T01:00:00.000Z', source: 'Walk-in' }
];
function crmSeed() {
  const at = (y, m, d) => new Date(y, m - 1, d, 9, 0).toISOString();
  const contacts = [
    { id: 'C-1001', fullName: 'Grace Lee', phone: '+6591234567', email: 'grace.lee@example.com', idType: 'NRIC', idNumber: 'S8812345A', centres: ['Small Wonder Tampines'], createdAt: at(2026, 9, 2), source: 'Walk-in' },
    { id: 'C-1002', fullName: 'Jason Ong', phone: '+6598765432', email: 'jason.ong@example.com', idType: '', idNumber: '', centres: ['Small Wonder Bukit Timah'], createdAt: at(2026, 10, 14), source: 'Phone' },
    { id: 'C-1003', fullName: 'Priya Menon', phone: '+6590011223', email: 'priya.menon@example.com', idType: '', idNumber: '', centres: ['Agape Little Uni'], createdAt: at(2026, 11, 3), source: 'Website form' },
    { id: 'C-1004', fullName: 'Farah Rahman', phone: '+60123456789', email: 'farah.rahman@example.com', idType: 'MyKad', idNumber: '900101-14-5678', centres: ['Small Wonder Kuala Lumpur'], createdAt: at(2026, 8, 21), source: 'Event' },
    ...clone(SAMPLE_CONTACTS)
  ];
  const leads = [
    { id: 'L-3001', firstName: 'Ethan', lastName: 'Lee', dob: '2023-04-18', email: 'grace.lee@example.com', status: 'In progress', centre: 'Small Wonder Tampines', centres: ['Small Wonder Tampines'], createdAt: at(2026, 9, 2) },
    { id: 'L-3002', firstName: 'Chloe', lastName: 'Ong', dob: '2022-11-05', email: 'jason.ong@example.com', status: 'Closed', closedAt: at(2026, 1, 10), centre: 'Small Wonder Bukit Timah', centres: ['Small Wonder Bukit Timah'], createdAt: at(2025, 10, 14) },
    { id: 'L-3003', firstName: 'Arjun', lastName: 'Menon', dob: '2023-08-30', email: 'priya.menon@example.com', status: 'New', centre: 'Agape Little Uni', centres: ['Agape Little Uni'], createdAt: at(2026, 11, 3) },
    { id: 'L-3004', firstName: 'Aisyah', lastName: 'Rahman', dob: '2022-02-14', email: 'farah.rahman@example.com', status: 'Closed', closedAt: at(2022, 6, 1), centre: 'Small Wonder Kuala Lumpur', centres: ['Small Wonder Kuala Lumpur'], createdAt: at(2021, 8, 21) },
    { id: 'L-3005', firstName: 'Noah', lastName: 'Teo', dob: '2023-01-09', email: 'teo.family@example.com', status: 'Inactive', centre: 'Small Wonder Tampines', centres: ['Small Wonder Tampines'], createdAt: at(2025, 3, 2) }
  ];
  const relationships = [
    { contactId: 'C-1001', leadId: 'L-3001', type: 'Parent/guardian', relation: 'Mother' },
    { contactId: 'C-1002', leadId: 'L-3002', type: 'Parent/guardian', relation: 'Father' },
    { contactId: 'C-1003', leadId: 'L-3003', type: 'Parent/guardian', relation: 'Mother' },
    { contactId: 'C-1004', leadId: 'L-3004', type: 'Parent/guardian', relation: 'Mother' }
  ];
  const E = (id, leadId, centre, level, session, startDate, status, source, createdAt) =>
    ({ id, leadId, brand: SEED_CENTRES[centre][0], centre, level, session, startDate, status, source, channel: source === 'Website form' ? 'Website' : 'Offline', owner: SEED_CENTRES[centre][1], notes: '', createdAt });
  const enquiries = [
    E('E-5001', 'L-3001', 'Small Wonder Tampines', 'Nursery', 'Full Day', '2027-01-04', 'In progress', 'Walk-in', at(2026, 9, 2)),
    E('E-5002', 'L-3002', 'Small Wonder Bukit Timah', 'K1', 'Half Day (AM)', '2026-01-05', 'Closed', 'Phone', at(2025, 10, 14)),
    E('E-5003', 'L-3003', 'Agape Little Uni', 'Pre-Nursery', 'Full Day', '2027-02-01', 'New', 'Website form', at(2026, 11, 3))
  ];
  return { contacts, leads, relationships, enquiries, refLogs: [], apiLog: [], next: { C: 1005, L: 3006, E: 5004, R: 1, A: 1, V: 9001 } };
}
const loadCrm = () => { const d = store(CRM_KEY, null); if (d) { for (const c of SAMPLE_CONTACTS) if (!d.contacts.some(x => x.id === c.id)) d.contacts.push(clone(c)); return d; } const s = crmSeed(); save(CRM_KEY, s); return s; };
const saveCrm = d => save(CRM_KEY, d);
const leadName = l => (l.firstName + ' ' + l.lastName).trim();
const leadById = (crm, id) => crm.leads.find(l => l.id === id);
const contactById = (crm, id) => crm.contacts.find(c => c.id === id);
const enquiryById = (crm, id) => crm.enquiries.find(e => e.id === id);
const contactsOfLead = (crm, leadId) => crm.relationships.filter(r => r.leadId === leadId).map(r => ({ ...contactById(crm, r.contactId), relation: r.relation, type: r.type })).filter(c => c.id);
const leadsOfContact = (crm, contactId) => crm.relationships.filter(r => r.contactId === contactId).map(r => leadById(crm, r.leadId)).filter(Boolean);
const visitsOfEnquiry = (cal, id) => cal.visits.filter(v => v.enquiry === id);
