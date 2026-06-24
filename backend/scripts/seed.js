/**
 * Seed sample users, student profiles, attendance, marks, and remarks.
 * Run: npm run seed  (from backend folder)
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Attendance = require('../models/Attendance');
const Marks = require('../models/Marks');
const Remarks = require('../models/Remarks');
const { startOfUtcDay } = require('../utils/date');
const { calculateAll } = require('../utils/markCalculator');

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('Set MONGODB_URI in backend/.env');
    process.exit(1);
  }
  await mongoose.connect(uri);
  console.log('Connected. Clearing collections...');
  await Promise.all([
    Remarks.deleteMany({}),
    Marks.deleteMany({}),
    Attendance.deleteMany({}),
    StudentProfile.deleteMany({}),
    User.deleteMany({}),
  ]);

  const admin = await User.create({
    name: 'System Admin',
    email: 'admin@erp.local',
    password: 'admin123',
    role: 'admin',
  });

  const staff1 = await User.create({
    name: 'Dr. Jane Mentor',
    email: 'staff@erp.local',
    password: 'staff123',
    role: 'staff',
  });

  const staff2 = await User.create({
    name: 'Prof. Alex Tutor',
    email: 'staff2@erp.local',
    password: 'staff123',
    role: 'staff',
  });

  const studUser1 = await User.create({
    name: 'Alice Student',
    email: 'student@erp.local',
    password: 'student123',
    role: 'student',
  });

  const studUser2 = await User.create({
    name: 'Bob Learner',
    email: 'student2@erp.local',
    password: 'student123',
    role: 'student',
  });

  const studUser3 = await User.create({
    name: 'Carol Scholar',
    email: 'student3@erp.local',
    password: 'student123',
    role: 'student',
  });

  const p1 = await StudentProfile.create({
    user: studUser1._id,
    rollNumber: 'CS2024-001',
    department: 'Computer Science',
    program: 'B.Tech',
    yearOfStudy: 2,
    assignedStaff: staff1._id,
    phone: '555-0101',
  });

  const p2 = await StudentProfile.create({
    user: studUser2._id,
    rollNumber: 'CS2024-002',
    department: 'Computer Science',
    program: 'B.Tech',
    yearOfStudy: 2,
    assignedStaff: staff1._id,
    phone: '555-0102',
  });

  const p3 = await StudentProfile.create({
    user: studUser3._id,
    rollNumber: 'EE2024-010',
    department: 'Electrical Engineering',
    program: 'B.Tech',
    yearOfStudy: 1,
    assignedStaff: staff2._id,
    phone: '555-0103',
  });

  const yesterday = startOfUtcDay(new Date(Date.now() - 86400000));
  const today = startOfUtcDay(new Date());

  await Attendance.create([
    { student: p1._id, date: yesterday, status: 'present', recordedBy: staff1._id },
    { student: p1._id, date: today, status: 'present', recordedBy: staff1._id },
    { student: p2._id, date: yesterday, status: 'absent', recordedBy: staff1._id },
    { student: p2._id, date: today, status: 'late', recordedBy: staff1._id },
    { student: p3._id, date: today, status: 'present', recordedBy: staff2._id },
  ]);

  // Helper to build a mark doc with calculated fields
  function mkMark(student, subject, internal, assignment, exam, semester, recordedBy) {
    const { total, grade, gpa } = calculateAll(internal, assignment, exam);
    return { student, subject, internalMarks: internal, assignmentMarks: assignment, examMarks: exam, totalMarks: total, grade, gpa, semester, recordedBy };
  }

  await Marks.create([
    mkMark(p1._id, 'Data Structures', 80, 75, 88, 'Fall 2026', staff1._id),
    mkMark(p1._id, 'Algorithms', 70, 65, 72, 'Fall 2026', staff1._id),
    mkMark(p2._id, 'Data Structures', 55, 60, 48, 'Fall 2026', staff1._id),
    mkMark(p3._id, 'Circuit Theory', 90, 85, 92, 'Fall 2026', staff2._id),
  ]);

  await Remarks.create([
    {
      student: p1._id,
      staff: staff1._id,
      content: 'Excellent participation in lab sessions. Keep it up!',
    },
    {
      student: p2._id,
      staff: staff1._id,
      content: 'Please submit pending assignments before the deadline.',
    },
  ]);

  console.log('\n--- Seed complete ---');
  console.log('Admin:    admin@erp.local    / admin123');
  console.log('Staff:    staff@erp.local    / staff123  (Alice, Bob assigned)');
  console.log('Staff2:   staff2@erp.local   / staff123  (Carol assigned)');
  console.log('Student:  student@erp.local  / student123 (Alice)');
  console.log('Student2: student2@erp.local / student123 (Bob)');
  console.log('Student3: student3@erp.local / student123 (Carol)');
  console.log('---------------------\n');
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
