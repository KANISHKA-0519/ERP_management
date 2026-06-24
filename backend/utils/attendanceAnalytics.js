/**
 * Attendance analytics utilities.
 */

/**
 * Compute analytics from an array of attendance docs.
 * @param {Array} records - Mongoose lean attendance docs sorted by date asc
 */
function computeAttendanceAnalytics(records) {
  const total = records.length;
  const presentCount = records.filter((r) => r.status === 'present' || r.status === 'late').length;
  const absentCount = records.filter((r) => r.status === 'absent').length;
  const percentage = total > 0 ? parseFloat(((presentCount / total) * 100).toFixed(2)) : 0;
  const eligible = percentage >= 75;

  // Consecutive absences (current streak at the end of sorted records)
  let consecutiveAbsences = 0;
  for (let i = records.length - 1; i >= 0; i--) {
    if (records[i].status === 'absent') consecutiveAbsences++;
    else break;
  }

  // Monthly summary: { "2024-01": { present, absent, late, excused, total } }
  const monthly = {};
  for (const r of records) {
    const key = new Date(r.date).toISOString().slice(0, 7); // "YYYY-MM"
    if (!monthly[key]) monthly[key] = { present: 0, absent: 0, late: 0, excused: 0, total: 0 };
    monthly[key][r.status] = (monthly[key][r.status] || 0) + 1;
    monthly[key].total += 1;
  }

  // Convert to sorted array for easy frontend consumption
  const monthlySummary = Object.entries(monthly)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, counts]) => ({ month, ...counts }));

  return {
    total,
    presentCount,
    absentCount,
    percentage,
    eligible,
    eligibilityStatus: eligible ? 'Eligible' : 'Not Eligible',
    consecutiveAbsences,
    monthlySummary,
  };
}

module.exports = { computeAttendanceAnalytics };
