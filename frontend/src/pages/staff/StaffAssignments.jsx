import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { assignmentApi } from '../../services/api';
import Card from '../../components/Card';
import Badge from '../../components/Badge';

const statusVariant = { submitted: 'cyan', graded: 'green', late: 'yellow' };

function AssignmentForm({ onCreated }) {
  const [form, setForm] = useState({
    title: '', description: '', subject: '', dueDate: '', department: '', semester: '',
  });
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const inp = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (file) fd.append('file', file);
      const res = await assignmentApi.create(fd);
      toast.success('Assignment created');
      onCreated(res.assignment);
      setForm({ title: '', description: '', subject: '', dueDate: '', department: '', semester: '' });
      setFile(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <h2 className="font-semibold text-gray-800">Create Assignment</h2>
      <input required placeholder="Title" className={inp} value={form.title} onChange={set('title')} />
      <textarea placeholder="Description" rows={2} className={inp} value={form.description} onChange={set('description')} />
      <div className="grid grid-cols-2 gap-2">
        <input required placeholder="Subject" className={inp} value={form.subject} onChange={set('subject')} />
        <input required placeholder="Department" className={inp} value={form.department} onChange={set('department')} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-gray-500">Due Date</label>
          <input required type="datetime-local" className={inp} value={form.dueDate} onChange={set('dueDate')} />
        </div>
        <input placeholder="Semester (optional)" className={inp} value={form.semester} onChange={set('semester')} />
      </div>
      <div>
        <label className="text-xs text-gray-500">Attach file (PDF/DOC/Image, max 10MB)</label>
        <input type="file" accept=".pdf,.doc,.docx,image/*" className="mt-1 w-full text-sm" onChange={(e) => setFile(e.target.files[0])} />
      </div>
      <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
        {saving ? 'Creating…' : 'Create'}
      </button>
    </form>
  );
}

function SubmissionsModal({ assignment, onClose }) {
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [grading, setGrading] = useState(null); // submissionId being graded
  const [gradeForm, setGradeForm] = useState({ grade: '', marks: '', feedback: '' });

  useEffect(() => {
    assignmentApi.submissions(assignment._id, {}).then((r) => {
      setSubs(r.data);
      setLoading(false);
    });
  }, [assignment._id]);

  async function submitGrade(subId) {
    try {
      await assignmentApi.grade(assignment._id, subId, {
        grade: gradeForm.grade,
        marks: Number(gradeForm.marks),
        feedback: gradeForm.feedback,
      });
      toast.success('Graded');
      setGrading(null);
      const r = await assignmentApi.submissions(assignment._id, {});
      setSubs(r.data);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="font-bold text-gray-900">Submissions — {assignment.title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-6 space-y-3">
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            </div>
          ) : subs.length === 0 ? (
            <p className="text-gray-400 text-center py-8">No submissions yet.</p>
          ) : subs.map((s) => (
            <div key={s._id} className="rounded-xl border border-gray-200 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-800">{s.student?.user?.name}</p>
                  <p className="text-xs text-gray-400">{s.student?.user?.email}</p>
                </div>
                <Badge label={s.status} variant={statusVariant[s.status]} />
              </div>
              <div className="flex items-center gap-3 text-sm">
                <a
                  href={`${import.meta.env.VITE_API_URL || ''}/uploads/${s.fileUrl.split('/uploads/')[1]}`}
                  target="_blank" rel="noreferrer"
                  className="text-indigo-600 hover:underline"
                >
                  📎 {s.fileName}
                </a>
                <span className="text-gray-400">{new Date(s.createdAt).toLocaleDateString()}</span>
              </div>
              {s.status === 'graded' && (
                <p className="text-sm text-green-700">Grade: {s.grade} | Marks: {s.marks} | {s.feedback}</p>
              )}
              {grading === s._id ? (
                <div className="space-y-2 pt-2 border-t">
                  <div className="grid grid-cols-2 gap-2">
                    <input placeholder="Grade (A/B/C/F)" className="rounded border px-2 py-1 text-sm" value={gradeForm.grade} onChange={(e) => setGradeForm((f) => ({ ...f, grade: e.target.value }))} />
                    <input type="number" placeholder="Marks" className="rounded border px-2 py-1 text-sm" value={gradeForm.marks} onChange={(e) => setGradeForm((f) => ({ ...f, marks: e.target.value }))} />
                  </div>
                  <input placeholder="Feedback" className="w-full rounded border px-2 py-1 text-sm" value={gradeForm.feedback} onChange={(e) => setGradeForm((f) => ({ ...f, feedback: e.target.value }))} />
                  <div className="flex gap-2">
                    <button onClick={() => submitGrade(s._id)} className="rounded bg-green-600 px-3 py-1 text-xs text-white">Save</button>
                    <button onClick={() => setGrading(null)} className="rounded border px-3 py-1 text-xs">Cancel</button>
                  </div>
                </div>
              ) : (
                <button onClick={() => { setGrading(s._id); setGradeForm({ grade: s.grade || '', marks: s.marks || '', feedback: s.feedback || '' }); }} className="text-xs text-indigo-600 hover:underline">
                  {s.status === 'graded' ? 'Edit grade' : 'Grade'}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function StaffAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await assignmentApi.list({ limit: 50 });
      setAssignments(r.data);
    } catch { toast.error('Failed to load assignments'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function del(id) {
    if (!window.confirm('Delete this assignment?')) return;
    try {
      await assignmentApi.delete(id);
      toast.success('Deleted');
      setAssignments((a) => a.filter((x) => x._id !== id));
    } catch (err) { toast.error(err.message); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Assignments</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card><AssignmentForm onCreated={(a) => setAssignments((prev) => [a, ...prev])} /></Card>
        <div className="space-y-3">
          <h2 className="font-semibold text-gray-700">Your Assignments</h2>
          {loading ? (
            <div className="flex justify-center py-10">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            </div>
          ) : assignments.length === 0 ? (
            <p className="text-gray-400">No assignments yet.</p>
          ) : assignments.map((a) => (
            <div key={a._id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-1">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-gray-800">{a.title}</p>
                  <p className="text-xs text-gray-500">{a.subject} · {a.department}</p>
                </div>
                <Badge label={new Date(a.dueDate) < new Date() ? 'Closed' : 'Open'} variant={new Date(a.dueDate) < new Date() ? 'red' : 'green'} />
              </div>
              <p className="text-xs text-gray-400">Due: {new Date(a.dueDate).toLocaleString()}</p>
              {a.description && <p className="text-sm text-gray-600">{a.description}</p>}
              <div className="flex gap-3 pt-1">
                <button onClick={() => setSelected(a)} className="text-xs text-indigo-600 hover:underline">View Submissions</button>
                <button onClick={() => del(a._id)} className="text-xs text-red-500 hover:underline">Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>
      {selected && <SubmissionsModal assignment={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
