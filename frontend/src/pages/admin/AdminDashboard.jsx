import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/api';

function StatCard({ label, value, accent }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${accent}`}>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await adminApi.analytics();
        if (!cancelled) setData(res);
      } catch {
        if (!cancelled) toast.error('Failed to load analytics');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
      </div>
    );
  }

  const att = data?.attendanceByStatus || {};

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Admin dashboard</h1>
      <p className="text-slate-600">Overview of users and attendance across the system.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Students" value={data?.totalStudents ?? 0} />
        <StatCard label="Staff" value={data?.totalStaff ?? 0} />
        <StatCard label="Admins" value={data?.totalAdmins ?? 0} />
        <StatCard label="Attendance rows" value={data?.totalAttendanceRecords ?? 0} />
      </div>
      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Attendance by status</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {['present', 'absent', 'late', 'excused'].map((k) => (
            <li key={k} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm capitalize">
              <span>{k}</span>
              <span className="font-semibold">{att[k] ?? 0}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
