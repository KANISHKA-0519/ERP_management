/**
 * Normalize a Date to UTC start of day (for attendance uniqueness per day).
 */
function startOfUtcDay(d) {
  const x = new Date(d);
  return new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()));
}

module.exports = { startOfUtcDay };
