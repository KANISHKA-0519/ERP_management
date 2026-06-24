import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { studentApi } from '../../services/api';
import Table from '../../components/Table';
import Badge from '../../components/Badge';
import StatCard from '../../components/StatCard';
import Alert from '../../components/Alert';

const statusVariant = { present: 'green', absent: 'red', late: 'yellow', excused: 'cyan' };

export default function StudentAttendance() {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ totalPages: 1 });
  const [page, setPage] = useState(1);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [attRes, analyticsRes] = await Promise.all([
        studentApi.attendance({ page, limit: 15 }),
        page === 1 ? studentApi.attendanceAnalytics() : Promise.resolve(analytics),
      ]);
      setRows(attRes.data);
      setMeta(attRes.meta);
      if (page === 1) setAnalytics(analyticsRes);
    } catch {
      toast.error('Failed to load attendance');
    } finally {
      setLoading(false);
    }
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  const pct = analytics?.percentage ?? 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">My Attendance</h1>

      {/* Analytics summary */}
      {analytics && (
        <>
          {pct < 75 && (
            <Alert
              type="error"
              message={`⚠️ Your attendance is ${pct}% — below the 75% eligibility threshold.`}
            />
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Attendance %" value={`${pct}%`} highlight={pct >= 75 ? 'green' : 'red'} />
            <StatCard label="Present" value={analytics.presentCount} highlight="green" />
            <StatCard label="Absent" value={analytics.absentCount} highlight="red" />
            <StatCard
              label="Eligibility"
              value={analytics.eligibilityStatus}
              highlight={analytics.eligible ? 'green' : 'red'}
            />
          </div>

          {/* Monthly summary */}
          {analytics.monthlySummary?.length > 0 && (
            <div className="rounded-xl border border-gray-200 bg-white shadow-md overflow-x-auto">
              <div className="px-4 py-3 border-b">
                <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wide">
                  Monthly Summary
                </h2>
              </div>
              <table className="min-w-full text-sm text-left">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    {['Month', 'Present', 'Absent', 'Late', 'Excused', 'Total'].map((h) => (
                      <th key={h} className="px-4 py-2 font-semibold text-gray-600">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {analytics.monthlySummary.map((m) => (
                    <tr key={m.month} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-4 py-2 font-medium">{m.month}</td>
                      <td className="px-4 py-2 text-green-600">{m.present || 0}</td>
                      <td className="px-4 py-2 text-red-600">{m.absent || 0}</td>
                      <td className="px-4 py-2 text-yellow-600">{m.late || 0}</td>
                      <td className="px-4 py-2 text-cyan-600">{m.excused || 0}</td>
                      <td className="px-4 py-2">{m.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Attendance records */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        </div>
      ) : (
        <Table headers={['Date', 'Status', 'Note']}>
          {rows.map((r) => (
            <tr key={r._id} className="border-b border-gray-100 hover:bg-gray-50">
              <td className="px-4 py-3">{new Date(r.date).toLocaleDateString()}</td>
              <td className="px-4 py-3">
                <Badge label={r.status} variant={statusVariant[r.status] || 'gray'} />
              </td>
              <td className="px-4 py-3 text-gray-500">{r.note || '—'}</td>
            </tr>
          ))}
        </Table>
      )}

      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>Page {meta.page} / {meta.totalPages}</span>
        <div className="space-x-2">
          <button
            type="button"
            disabled={page <= 1}
            className="rounded border px-3 py-1 disabled:opacity-40 hover:bg-gray-50"
            onClick={() => setPage((p) => p - 1)}
          >
            Prev
          </button>
          <button
            type="button"
            disabled={page >= meta.totalPages}
            className="rounded border px-3 py-1 disabled:opacity-40 hover:bg-gray-50"
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
