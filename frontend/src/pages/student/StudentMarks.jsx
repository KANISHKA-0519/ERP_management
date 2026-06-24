import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { studentApi } from '../../services/api';
import Table from '../../components/Table';
import Badge from '../../components/Badge';
import StatCard from '../../components/StatCard';

function gradeVariant(grade) {
  return { A: 'green', B: 'cyan', C: 'yellow', F: 'red' }[grade] || 'gray';
}

export default function StudentMarks() {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ totalPages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentApi.marks({ page, limit: 15 });
      setRows(res.data);
      setMeta(res.meta);
    } catch {
      toast.error('Failed to load marks');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const avgGPA =
    rows.length > 0
      ? (rows.reduce((s, r) => s + (r.gpa || 0), 0) / rows.length).toFixed(2)
      : null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">My Marks & Performance</h1>

      {/* Summary stats */}
      {rows.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Subjects" value={meta.total ?? rows.length} highlight="indigo" />
          <StatCard label="Avg GPA" value={avgGPA} sub="out of 10" highlight={avgGPA >= 7 ? 'green' : avgGPA >= 5 ? 'indigo' : 'red'} />
          <StatCard
            label="Top Grade"
            value={rows.map((r) => r.grade).sort((a, b) => ['A','B','C','F'].indexOf(a) - ['A','B','C','F'].indexOf(b))[0] || '—'}
            highlight="green"
          />
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        </div>
      ) : (
        <Table headers={['Subject', 'Internal', 'Assignment', 'Exam', 'Total', 'Grade', 'GPA', 'Semester', 'By']}>
          {rows.map((r) => (
            <tr key={r._id} className="border-b border-gray-100 hover:bg-gray-50">
              <td className="px-4 py-3 font-medium text-gray-800">{r.subject}</td>
              <td className="px-4 py-3">{r.internalMarks}</td>
              <td className="px-4 py-3">{r.assignmentMarks}</td>
              <td className="px-4 py-3">{r.examMarks}</td>
              <td className="px-4 py-3 font-semibold">{r.totalMarks}</td>
              <td className="px-4 py-3">
                <Badge label={r.grade} variant={gradeVariant(r.grade)} />
              </td>
              <td className="px-4 py-3">{r.gpa}</td>
              <td className="px-4 py-3 text-gray-500">{r.semester || '—'}</td>
              <td className="px-4 py-3 text-gray-500">{r.recordedBy?.name}</td>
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
