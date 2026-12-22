'use strict';

function attendanceDays(child, today) {
  return (child.days || []).filter(day => !day.void && day.date <= today &&
    !(child.breaks || []).some(([from, to]) => from <= day.date && day.date <= to));
}

function attendanceTotals(days, years, today) {
  // During a break, show the last completed term rather than the next, unstarted one.
  const term = years.flatMap(year => year.terms)
    .filter(t => t.from <= today).sort(Academic.byDate).at(-1);
  const present = new Set(), absent = new Set();
  for (const day of days) {
    if (day.status === 'Present') present.add(day.date);
    if (day.status === 'Absent') absent.add(day.date);
  }
  const dates = [...present];
  return {
    month: dates.filter(date => date.startsWith(today.slice(0, 7))).length,
    term: term ? dates.filter(date => term.from <= date && date <= term.to).length : null,
    period: term,
    absences: absent.size
  };
}

function attendanceSummary(child, days, today) {
  const country = child.country === 'MY' ? 'Malaysia' : 'Singapore';
  const years = Academic.yearsOf(child.brand || 'Small Wonder', child.centre, country);
  const { month, term, period, absences } = attendanceTotals(days, years, today);
  const range = period ? ' title="' + esc(period.name + ' · ' + chDate(period.from) + ' – ' + chDate(period.to)) + '"' : '';
  return '<section class="panel attendance-summary" aria-labelledby="days-attended">' +
    '<h2 id="days-attended">Days attended</h2><div>' +
    '<span><strong>' + month + '</strong> <span>this month</span></span>' +
    '<span' + range + '><strong>' + (term ?? '—') + '</strong> <span>' +
      (period && period.to < today ? 'last term' : 'this term') + '</span></span>' +
    '<span><strong>' + absences + '</strong> <span>' +
      (absences === 1 ? 'absence recorded' : 'absences recorded') + '</span></span>' +
    '</div></section>';
}
