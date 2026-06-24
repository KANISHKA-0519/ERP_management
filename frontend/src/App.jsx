import { useEffect } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/DashboardLayout';
import { useAuth } from './context/AuthContext';
import { connectSocket, disconnectSocket } from './socket';

import Login from './pages/Login';
import Register from './pages/Register';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminAssign from './pages/admin/AdminAssign';
import AdminRecords from './pages/admin/AdminRecords';

import StaffDashboard from './pages/staff/StaffDashboard';
import StaffStudents from './pages/staff/StaffStudents';
import StaffStudentDetail from './pages/staff/StaffStudentDetail';
import StaffAssignments from './pages/staff/StaffAssignments';
import StaffGroups from './pages/staff/StaffGroups';
import StaffChatRoom from './pages/staff/StaffChatRoom';

import StudentDashboard from './pages/student/StudentDashboard';
import StudentAttendance from './pages/student/StudentAttendance';
import StudentMarks from './pages/student/StudentMarks';
import StudentRemarks from './pages/student/StudentRemarks';
import StudentReport from './pages/student/StudentReport';
import StudentAssignments from './pages/student/StudentAssignments';
import StudentGroups from './pages/student/StudentGroups';
import StudentChatRoom from './pages/student/StudentChatRoom';

function Home() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }
  if (user) {
    const p = user.role === 'admin' ? '/admin' : user.role === 'staff' ? '/staff' : '/student';
    return <Navigate to={p} replace />;
  }
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-indigo-50 to-gray-100 px-4">
      <h1 className="text-4xl font-bold text-gray-900">ERP</h1>
      <p className="mt-2 text-center text-gray-600">Enterprise Resource Planning — attendance, marks & more</p>
      <div className="mt-8 flex gap-4">
        <Link to="/login" className="rounded-lg bg-indigo-600 px-6 py-2.5 font-semibold text-white shadow hover:bg-indigo-700">
          Sign in
        </Link>
        <Link to="/register" className="rounded-lg border border-gray-300 bg-white px-6 py-2.5 font-semibold text-gray-800 hover:bg-gray-50">
          Register
        </Link>
      </div>
    </div>
  );
}

// Connect / disconnect socket based on auth state
function SocketManager() {
  const { user } = useAuth();
  useEffect(() => {
    if (user) connectSocket();
    else disconnectSocket();
  }, [user]);
  return null;
}

const adminNav = [
  { to: '/admin', label: 'Dashboard', icon: '📊', end: true },
  { to: '/admin/users', label: 'Users', icon: '👥' },
  { to: '/admin/assign', label: 'Assign staff', icon: '🔗' },
  { to: '/admin/records', label: 'All records', icon: '📁' },
];

const staffNav = [
  { to: '/staff', label: 'Dashboard', icon: '📊', end: true },
  { to: '/staff/students', label: 'My students', icon: '🎓' },
  { to: '/staff/assignments', label: 'Assignments', icon: '📋' },
  { to: '/staff/groups', label: 'Group Chat', icon: '💬' },
];

const studentNav = [
  { to: '/student', label: 'Profile', icon: '👤', end: true },
  { to: '/student/attendance', label: 'Attendance', icon: '✓' },
  { to: '/student/marks', label: 'Marks', icon: '📝' },
  { to: '/student/remarks', label: 'Remarks', icon: '💬' },
  { to: '/student/assignments', label: 'Assignments', icon: '📋' },
  { to: '/student/groups', label: 'Group Chat', icon: '🗨️' },
  { to: '/student/report', label: 'Report Card', icon: '📄' },
];

export default function App() {
  return (
    <>
      <SocketManager />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Admin */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <DashboardLayout title="ERP Admin" navItems={adminNav} />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="assign" element={<AdminAssign />} />
          <Route path="records" element={<AdminRecords />} />
        </Route>

        {/* Staff */}
        <Route
          path="/staff"
          element={
            <ProtectedRoute roles={['staff']}>
              <DashboardLayout title="ERP Staff" navItems={staffNav} />
            </ProtectedRoute>
          }
        >
          <Route index element={<StaffDashboard />} />
          <Route path="students" element={<StaffStudents />} />
          <Route path="students/:studentProfileId" element={<StaffStudentDetail />} />
          <Route path="assignments" element={<StaffAssignments />} />
          <Route path="groups" element={<StaffGroups />} />
          <Route path="chat/:groupId" element={<StaffChatRoom />} />
        </Route>

        {/* Student */}
        <Route
          path="/student"
          element={
            <ProtectedRoute roles={['student']}>
              <DashboardLayout title="ERP Student" navItems={studentNav} />
            </ProtectedRoute>
          }
        >
          <Route index element={<StudentDashboard />} />
          <Route path="attendance" element={<StudentAttendance />} />
          <Route path="marks" element={<StudentMarks />} />
          <Route path="remarks" element={<StudentRemarks />} />
          <Route path="assignments" element={<StudentAssignments />} />
          <Route path="groups" element={<StudentGroups />} />
          <Route path="chat/:groupId" element={<StudentChatRoom />} />
          <Route path="report" element={<StudentReport />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
