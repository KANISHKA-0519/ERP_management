import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/api';

const tabs = [
  { id: 'attendance', label: 'Attendance' },
  { id: 'marks', label: 'Marks' },
  { id: 'remarks', label: 'Remarks' },
];

export default function AdminRecords() {
  const [tab, setTab] = useState('attendance');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ totalPages: 1 });
  const [filter, setFilter] = useState({ studentId: '', subject: '', status: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = { page, limit: 8 };
      if (filter.studentId) q.studentId = filter.studentId;
      let res;
      if (tab === 'attendance') {
        if (filter.status) q.status = filter.status;
        res = await adminApi.attendance(q);
      } else if (tab === 'marks') {
        if (filter.subject) q.subject = filter.subject;
        res = await adminApi.marks(q);
      } else {
        res = await adminApi.remarks(q);
      }
      setRows(res.data);
      setMeta(res.meta);
    } catch {
      toast.error('Failed to load records');
    } finally {
      setLoading(false);
    }
  }, [tab, page, filter.studentId, filter.subject, filter.status]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [tab]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">All records</h1>
      <p className="text-slate-600">Attendance, marks, and remarks (paginated).</p>

      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-4 py-2 text-sm font-medium ${
              tab === t.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <input
          placeholder="Filter by student profile MongoId (optional)"
          className="min-w-[200px] flex-1 rounded border px-3 py-2 text-xs font-mono"
          value={filter.studentId}
          onChange={(e) => setFilter({ ...filter, studentId: e.target.value })}
        />
        {tab === 'attendance' && (
          <select className="rounded border px-3 py-2 text-sm" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })}>
            <option value="">All statuses</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="late">Late</option>
            <option value="excused">Excused</option>
          </select>
        )}
        {tab === 'marks' && (
          <input
            placeholder="Subject contains"
            className="rounded border px-3 py-2 text-sm"
            value={filter.subject}
            onChange={(e) => setFilter({ ...filter, subject: e.target.value })}
          />
        )}
        <button type="button" className="rounded bg-slate-800 px-3 py-2 text-sm text-white" onClick={() => setPage(1)}>
          Apply filters
        </button>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
          </div>
        ) : tab === 'attendance' ? (
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-slate-50">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Student</th>
                <th className="px-3 py-2">By</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id} className="border-b border-slate-100">
                  <td className="px-3 py-2">{new Date(r.date).toLocaleDateString()}</td>
                  <td className="px-3 py-2 capitalize">{r.status}</td>
                  <td className="px-3 py-2 font-mono text-xs">{r.student?.rollNumber}</td>
                  <td className="px-3 py-2">{r.recordedBy?.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : tab === 'marks' ? (
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-slate-50">
              <tr>
                <th className="px-3 py-2">Subject</th>
                <th className="px-3 py-2">Score</th>
                <th className="px-3 py-2">Student</th>
                <th className="px-3 py-2">Type</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id} className="border-b border-slate-100">
                  <td className="px-3 py-2">{r.subject}</td>
                  <td className="px-3 py-2">
                    {r.score}/{r.maxScore}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{r.student?.rollNumber}</td>
                  <td className="px-3 py-2">{r.examType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-slate-50">
              <tr>
                <th className="px-3 py-2">When</th>
                <th className="px-3 py-2">Staff</th>
                <th className="px-3 py-2">Student</th>
                <th className="px-3 py-2">Note</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r._id} className="border-b border-slate-100">
                  <td className="px-3 py-2">{new Date(r.createdAt).toLocaleString()}</td>
                  <td className="px-3 py-2">{r.staff?.name}</td>
                  <td className="px-3 py-2 font-mono text-xs">{r.student?.rollNumber}</td>
                  <td className="px-3 py-2 max-w-md truncate">{r.content}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-4 flex justify-between text-sm">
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
