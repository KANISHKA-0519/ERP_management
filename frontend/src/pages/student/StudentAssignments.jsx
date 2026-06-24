import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { assignmentApi } from '../../services/api';
import Badge from '../../components/Badge';
import Alert from '../../components/Alert';

const statusVariant = { submitted: 'cyan', graded: 'green', late: 'yellow' };

function SubmitModal({ assignment, existing, onClose, onSubmitted }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!file) return toast.error('Please select a file');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await assignmentApi.submit(assignment._id, fd);
      toast.success(res.message);
      onSubmitted();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  }

  const isLate = new Date() > new Date(assignment.dueDate);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="font-bold text-gray-900">Submit — {assignment.title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <div className="p-6 space-y-4">
          {isLate && <Alert type="error" message="⚠️ Due date has passed. This will be marked as late." />}
          <div className="text-sm text-gray-600 space-y-1">
            <p><span className="font-medium">Subject:</span> {assignment.subject}</p>
            <p><span className="font-medium">Due:</span> {new Date(assignment.dueDate).toLocaleString()}</p>
            {assignment.description && <p>{assignment.description}</p>}
          </div>
          {existing && (
            <Alert type="info" message={`Already submitted: ${existing.fileName}. Re-uploading will replace it.`} />
          )}
          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="text-xs text-gray-500">Upload file (PDF/DOC/Image, max 10MB)</label>
              <input required type="file" accept=".pdf,.doc,.docx,image/*" className="mt-1 w-full text-sm" onChange={(e) => setFile(e.target.files[0])} />
            </div>
            <button type="submit" disabled={uploading} className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              {uploading ? 'Uploading…' : 'Submit Assignment'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function StudentAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(null); // assignment being submitted
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ totalPages: 1 });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await assignmentApi.studentList({ page, limit: 10 });
      setAssignments(r.data);
      setMeta(r.meta);
    } catch { toast.error('Failed to load assignments'); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">My Assignments</h1>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        </div>
      ) : assignments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center text-gray-400">
          No assignments for your department yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {assignments.map((a) => {
            const sub = a.submission;
            const isLate = new Date() > new Date(a.dueDate);
            return (
              <div key={a._id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-md space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">{a.title}</p>
                    <p className="text-xs text-gray-500">{a.subject} · {a.department}</p>
                  </div>
                  {sub ? (
                    <Badge label={sub.status} variant={statusVariant[sub.status]} />
                  ) : (
                    <Badge label={isLate ? 'Overdue' : 'Pending'} variant={isLate ? 'red' : 'indigo'} />
                  )}
                </div>

                {a.description && <p className="text-sm text-gray-600">{a.description}</p>}

                <div className="text-xs text-gray-400 space-y-0.5">
                  <p>Due: {new Date(a.dueDate).toLocaleString()}</p>
                  {a.fileName && (
                    <a href={`${import.meta.env.VITE_API_URL || ''}/uploads/${a.fileUrl?.split('/uploads/')[1]}`} target="_blank" rel="noreferrer" className="text-indigo-500 hover:underline">
                      📎 Download question paper
                    </a>
                  )}
                </div>

                {/* Grade display */}
                {sub?.status === 'graded' && (
                  <div className="rounded-lg bg-green-50 p-3 text-sm space-y-0.5">
                    <p className="font-semibold text-green-700">Grade: {sub.grade} | Marks: {sub.marks}</p>
                    {sub.feedback && <p className="text-green-600">{sub.feedback}</p>}
                  </div>
                )}

                <button
                  onClick={() => setSubmitting(a)}
                  className="w-full rounded-lg bg-cyan-500 py-2 text-sm font-semibold text-white hover:bg-cyan-600"
                >
                  {sub ? 'Re-submit' : 'Submit'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>Page {meta.page} / {meta.totalPages}</span>
        <div className="space-x-2">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Prev</button>
          <button disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button>
        </div>
      </div>

      {submitting && (
        <SubmitModal
          assignment={submitting}
          existing={submitting.submission}
          onClose={() => setSubmitting(null)}
          onSubmitted={load}
        />
      )}
    </div>
  );
}
