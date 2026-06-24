import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { studentApi } from '../../services/api';

export default function StudentRemarks() {
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ totalPages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentApi.remarks({ page, limit: 15 });
      setRows(res.data);
      setMeta(res.meta);
    } catch {
      toast.error('Failed to load remarks');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <h1 className="text-2xl font-bold">Remarks from staff</h1>
      <p className="text-slate-600">Feedback and performance notes shared by your assigned staff.</p>
      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
          </div>
        ) : rows.length === 0 ? (
          <p className="text-slate-500">No remarks yet.</p>
        ) : (
          rows.map((r) => (
            <article key={r._id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs text-slate-500">{new Date(r.createdAt).toLocaleString()}</p>
              <p className="mt-1 text-sm font-medium text-brand-800">{r.staff?.name}</p>
              <p className="mt-2 text-slate-800">{r.content}</p>
            </article>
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
