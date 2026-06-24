import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { staffApi } from '../../services/api';

export default function StaffDashboard() {
  const [count, setCount] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let c = true;
    (async () => {
      try {
        const res = await staffApi.students({ page: 1, limit: 1 });
        if (c) setCount(res.meta?.total ?? 0);
      } catch {
        if (c) toast.error('Could not load summary');
      } finally {
        if (c) setLoading(false);
      }
    })();
    return () => {
      c = false;
    };
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Staff dashboard</h1>
      <p className="text-slate-600">Manage attendance, marks, and remarks for your assigned students.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">Assigned students</p>
          {loading ? (
            <div className="mt-2 h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
          ) : (
            <p className="mt-2 text-4xl font-bold text-brand-700">{count}</p>
          )}
        </div>
        <div className="rounded-xl border border-dashed border-brand-300 bg-brand-50 p-6">
          <p className="font-medium text-brand-900">Quick link</p>
          <Link to="/staff/students" className="mt-2 inline-block text-brand-700 underline">
            Go to my students →
          </Link>
        </div>
      </div>
    </div>
  );
}
