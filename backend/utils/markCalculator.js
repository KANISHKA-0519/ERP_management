/**
 * Mark calculation utilities.
 * Weighted total: 30% internal + 20% assignment + 50% exam (all inputs on 0-100 scale).
 */

/** Calculate weighted total out of 100 */
function calcTotal(internalMarks, assignmentMarks, examMarks) {
  return parseFloat(
    (internalMarks * 0.3 + assignmentMarks * 0.2 + examMarks * 0.5).toFixed(2)
  );
}

/** Grade thresholds */
function calcGrade(total) {
  if (total >= 85) return 'A';
  if (total >= 70) return 'B';
  if (total >= 50) return 'C';
  return 'F';
}

/** GPA on a 10-point scale (total / 10) */
function calcGPA(total) {
  return parseFloat((total / 10).toFixed(2));
}

/** Returns { total, grade, gpa } */
function calculateAll(internalMarks, assignmentMarks, examMarks) {
  const total = calcTotal(internalMarks, assignmentMarks, examMarks);
  return { total, grade: calcGrade(total), gpa: calcGPA(total) };
}

module.exports = { calculateAll, calcTotal, calcGrade, calcGPA };
