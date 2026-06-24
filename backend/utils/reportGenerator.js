/**
 * Generates a PDF report card and pipes it to an Express response.
 */
const PDFDocument = require('pdfkit');

/**
 * @param {object} res         - Express response object
 * @param {object} student     - { name, email, rollNumber, department, program, yearOfStudy }
 * @param {Array}  marks       - [{ subject, internalMarks, assignmentMarks, examMarks, totalMarks, grade, gpa, semester }]
 * @param {object} attendance  - { total, presentCount, percentage, eligibilityStatus }
 * @param {Array}  remarks     - [{ content, staff: { name } }]
 */
function generateReportCard(res, student, marks, attendance, remarks) {
  const doc = new PDFDocument({ margin: 50, size: 'A4' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="report_${student.rollNumber || 'card'}.pdf"`
  );
  doc.pipe(res);

  // ── Header ──────────────────────────────────────────────────────────────
  doc.fontSize(22).font('Helvetica-Bold').text('ERP — Student Report Card', { align: 'center' });
  doc.moveDown(0.3);
  doc
    .fontSize(10)
    .font('Helvetica')
    .fillColor('#555')
    .text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
  doc.moveDown(1);

  // ── Student Details ──────────────────────────────────────────────────────
  doc.fontSize(13).font('Helvetica-Bold').fillColor('#000').text('Student Details');
  doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#4f46e5').lineWidth(1).stroke();
  doc.moveDown(0.4);

  const details = [
    ['Name', student.name],
    ['Email', student.email],
    ['Roll Number', student.rollNumber],
    ['Department', student.department],
    ['Program', student.program || '—'],
    ['Year of Study', student.yearOfStudy],
  ];
  doc.fontSize(10).font('Helvetica');
  for (const [label, value] of details) {
    doc.text(`${label}: `, { continued: true }).font('Helvetica-Bold').text(String(value));
    doc.font('Helvetica');
  }
  doc.moveDown(1);

  // ── Marks Table ──────────────────────────────────────────────────────────
  doc.fontSize(13).font('Helvetica-Bold').text('Subject-wise Marks');
  doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#4f46e5').lineWidth(1).stroke();
  doc.moveDown(0.4);

  if (marks.length === 0) {
    doc.fontSize(10).font('Helvetica').fillColor('#888').text('No marks recorded.');
  } else {
    // Table header
    const cols = [140, 70, 80, 70, 70, 50, 50];
    const headers = ['Subject', 'Internal', 'Assignment', 'Exam', 'Total', 'Grade', 'GPA'];
    doc.fontSize(9).font('Helvetica-Bold').fillColor('#fff');

    let x = 50;
    const headerY = doc.y;
    doc.rect(50, headerY, 495, 16).fill('#4f46e5');
    for (let i = 0; i < headers.length; i++) {
      doc.fillColor('#fff').text(headers[i], x + 3, headerY + 3, { width: cols[i], lineBreak: false });
      x += cols[i];
    }
    doc.moveDown(0.1);

    // Table rows
    doc.font('Helvetica').fontSize(9).fillColor('#000');
    for (let ri = 0; ri < marks.length; ri++) {
      const m = marks[ri];
      const rowY = doc.y + 4;
      if (ri % 2 === 0) doc.rect(50, rowY - 2, 495, 16).fill('#f5f3ff').stroke('#e0e7ff');
      const cells = [
        m.subject,
        m.internalMarks,
        m.assignmentMarks,
        m.examMarks,
        m.totalMarks,
        m.grade,
        m.gpa,
      ];
      x = 50;
      for (let ci = 0; ci < cells.length; ci++) {
        doc
          .fillColor('#000')
          .text(String(cells[ci]), x + 3, rowY, { width: cols[ci] - 6, lineBreak: false });
        x += cols[ci];
      }
      doc.moveDown(0.6);
    }

    // Overall GPA average
    const avgGPA = marks.length
      ? (marks.reduce((s, m) => s + m.gpa, 0) / marks.length).toFixed(2)
      : 0;
    doc.moveDown(0.3);
    doc.fontSize(10).font('Helvetica-Bold').text(`Overall GPA: ${avgGPA}`, { align: 'right' });
  }
  doc.moveDown(1);

  // ── Attendance Summary ───────────────────────────────────────────────────
  doc.fontSize(13).font('Helvetica-Bold').fillColor('#000').text('Attendance Summary');
  doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#4f46e5').lineWidth(1).stroke();
  doc.moveDown(0.4);
  doc.fontSize(10).font('Helvetica');
  doc.text(`Total Sessions: ${attendance.total}`);
  doc.text(`Present: ${attendance.presentCount}`);
  doc.text(`Attendance %: ${attendance.percentage}%`);

  const statusColor = attendance.eligible ? '#16a34a' : '#dc2626';
  doc
    .fillColor(statusColor)
    .font('Helvetica-Bold')
    .text(`Eligibility: ${attendance.eligibilityStatus}`);
  doc.fillColor('#000').font('Helvetica');
  doc.moveDown(1);

  // ── Staff Remarks ────────────────────────────────────────────────────────
  doc.fontSize(13).font('Helvetica-Bold').text('Staff Remarks');
  doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#4f46e5').lineWidth(1).stroke();
  doc.moveDown(0.4);

  if (remarks.length === 0) {
    doc.fontSize(10).font('Helvetica').fillColor('#888').text('No remarks recorded.');
  } else {
    doc.fontSize(10).font('Helvetica').fillColor('#000');
    for (const r of remarks) {
      doc.text(`• ${r.content}`, { indent: 10 });
      doc
        .fontSize(8)
        .fillColor('#666')
        .text(`  — ${r.staff?.name || 'Staff'}`, { indent: 20 });
      doc.fontSize(10).fillColor('#000').moveDown(0.3);
    }
  }

  // ── Footer ───────────────────────────────────────────────────────────────
  doc.moveDown(2);
  doc
    .fontSize(8)
    .fillColor('#aaa')
    .text('This is a system-generated report. No signature required.', { align: 'center' });

  doc.end();
}

module.exports = { generateReportCard };
