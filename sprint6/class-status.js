'use strict';
// Status of a child in a class (FRS CRUD Class, BR-CLS-13), shared by the Enrolment and Enrichment tabs.
const CLASS_STATUS = { 'Not Start':'info', 'In Process':'ok', 'Withdrawn':'bad', 'Temporary withdrawal':'pending', 'Finished':'off' };
// left: why the child is no longer in the class. Only a child who leaves is Withdrawn; moving on to
// another class, or the class itself ending, is Finished.
const LEFT_STATUS = { withdrawn:'Withdrawn', finished:'Finished' };
const pausedOn = (pauses, day) => (pauses || []).find(p => p.from <= day && (!p.to || p.to >= day));
function classStatus(row, pauses, day) {
  if (row.left && (!row.last || row.last < day)) return LEFT_STATUS[row.left];
  if (row.start > day) return 'Not Start';
  return pausedOn(pauses, day) ? 'Temporary withdrawal' : 'In Process';
}
const isCurrentStatus = s => s !== 'Withdrawn' && s !== 'Finished';
// One row per class the child joined, newest first. A temporary or full withdrawal changes the status
// of the row; it never adds one.
function enrolmentRows(c, day) {
  const base = { type:'Enrolment', centre:c.centre, klass:c.klass, level:c.level, ...c.enrol };
  return (c.classes || [{}]).map(r => ({ ...base, ...r }))
    .map(r => ({ ...r, pauses:(c.pauses || []).filter(p => p.from >= r.start && (!r.last || p.from <= r.last)) }))
    .map(r => ({ ...r, status:classStatus(r, r.pauses, day) }))
    .sort((a, b) => b.start.localeCompare(a.start) || b.enrolled.localeCompare(a.enrolled));
}
const classBadge = s => '<span class="badge ' + CLASS_STATUS[s] + '">' + s + '</span>';
