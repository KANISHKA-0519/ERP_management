import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { staffApi } from '../../services/api';

export default function StaffStudents() {
  const [list, setList] = useState([]);
  const [meta, setMeta] = useState({ totalPages: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [dept, setDept] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = { page, limit: 10, search, department: dept };
      const res = await staffApi.students(q);
      setList(res.data);
      setMeta(res.meta);
    } catch {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [page, search, dept]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">My students</h1>
      <p className="text-slate-600">Only students assigned to you by an admin appear here.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <input
          placeholder="Search name / roll"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <input
          placeholder="Department filter"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={dept}
          onChange={(e) => {
            setDept(e.target.value);
            setPage(1);
          }}
        />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <div className="col-span-full flex justify-center py-12">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
          </div>
        ) : list.length === 0 ? (
          <p className="text-slate-500">No assigned students yet.</p>
        ) : (
          list.map((s) => (
            <Link
              key={s._id}
              to={`/staff/students/${s._id}`}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-400 hover:shadow-md"
            >
              <p className="font-semibold text-slate-900">{s.user?.name}</p>
              <p className="mt-1 font-mono text-xs text-slate-500">{s.rollNumber}</p>
              <p className="mt-2 text-sm text-slate-600">{s.department}</p>
            </Link>
          ))
        )}
      </div>
      <div className="mt-6 flex justify-between text-sm">
        <span>
          Page {meta.page} / {meta.totalPages}
        </span>
        <div className="space-x-2">
          <button type="button" disabled={page <= 1} className="rounded border px-3 py-1 disabled:opacity-40" onClick={() => setPage((p) => p - 1)}>
            Prev
          </button>
          <button type="button" disabled={page >= meta.totalPages} className="rounded border px-3 py-1 disabled:opacity-40" onClick={() => setPage((p) => p + 1)}>
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
