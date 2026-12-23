// Demo Contact store for the Contacts screen and the contact picker of the Relationship form.
'use strict';
const CRM_KEY = 's6-crm-v1';
const norm = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').trim().replace(/\s+/g, ' ').toLowerCase();
const normPhone = v => String(v ?? '').replace(/[^\d+]/g, '');
// For adding a pickup person from an existing Contact (FRS-S6-05 BR-019).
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
  return { contacts, next: { C: 1005 } };
}
// Stores saved by earlier versions keep their contacts; the Lead and Enquiry records are dropped.
const loadCrm = () => {
  const d = store(CRM_KEY, null);
  if (!d) { const s = crmSeed(); save(CRM_KEY, s); return s; }
  for (const c of SAMPLE_CONTACTS) if (!d.contacts.some(x => x.id === c.id)) d.contacts.push(clone(c));
  return { contacts: d.contacts, next: { C: d.next.C } };
};
const saveCrm = d => save(CRM_KEY, d);
