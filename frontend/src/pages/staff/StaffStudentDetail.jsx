import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { staffApi } from '../../services/api';
import Badge from '../../components/Badge';
import StatCard from '../../components/StatCard';

const statuses = ['present', 'absent', 'late', 'excused'];

function gradeVariant(grade) {
  return { A: 'green', B: 'cyan', C: 'yellow', F: 'red' }[grade] || 'gray';
}

const inputCls = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';

export default function StaffStudentDetail() {
  const { studentProfileId } = useParams();
  const [detail, setDetail] = useState(null);
  const [tab, setTab] = useState('attendance');
  const [loading, setLoading] = useState(true);

  const [attRows, setAttRows] = useState([]);
  const [attAnalytics, setAttAnalytics] = useState(null);
  const [markRows, setMarkRows] = useState([]);
  const [remRows, setRemRows] = useState([]);

  const [attForm, setAttForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    status: 'present',
    note: '',
  });
  const [markForm, setMarkForm] = useState({
    subject: '',
    internalMarks: '',
    assignmentMarks: '',
    examMarks: '',
    semester: '',
  });
  const [remarkForm, setRemarkForm] = useState({ content: '' });

  const loadDetail = useCallback(async () => {
    try {
      const res = await staffApi.student(studentProfileId);
      setDetail(res.studentProfile);
    } catch {
      toast.error('Student not found or not assigned');
      setDetail(null);
    }
  }, [studentProfileId]);

  const loadAttendance = useCallback(async () => {
    try {
      const [attRes, analyticsRes] = await Promise.all([
        staffApi.studentAttendance(studentProfileId, { page: 1, limit: 50 }),
        staffApi.studentAttendanceAnalytics(studentProfileId),
      ]);
      setAttRows(attRes.data);
      setAttAnalytics(analyticsRes);
    } catch {
      toast.error('Failed to load attendance');
    }
  }, [studentProfileId]);

  const loadMarks = useCallback(async () => {
    try {
      const res = await staffApi.studentMarks(studentProfileId, { page: 1, limit: 50 });
      setMarkRows(res.data);
    } catch {
      toast.error('Failed to load marks');
    }
  }, [studentProfileId]);

  const loadRemarks = useCallback(async () => {
    try {
      const res = await staffApi.studentRemarks(studentProfileId, { page: 1, limit: 50 });
      setRemRows(res.data);
    } catch {
      toast.error('Failed to load remarks');
    }
  }, [studentProfileId]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      await loadDetail();
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [loadDetail]);

  useEffect(() => {
    if (!detail) return;
    if (tab === 'attendance') loadAttendance();
    if (tab === 'marks') loadMarks();
    if (tab === 'remarks') loadRemarks();
  }, [tab, detail, loadAttendance, loadMarks, loadRemarks]);

  const submitAttendance = async (e) => {
    e.preventDefault();
    try {
      await staffApi.upsertAttendance({ studentProfileId, ...attForm });
      toast.success('Attendance saved');
      loadAttendance();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const submitMark = async (e) => {
    e.preventDefault();
    try {
      await staffApi.createMark({
        studentProfileId,
        subject: markForm.subject,
        internalMarks: Number(markForm.internalMarks),
        assignmentMarks: Number(markForm.assignmentMarks),
        examMarks: Number(markForm.examMarks),
        semester: markForm.semester,
      });
      toast.success('Mark added');
      setMarkForm({ subject: '', internalMarks: '', assignmentMarks: '', examMarks: '', semester: '' });
      loadMarks();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const submitRemark = async (e) => {
    e.preventDefault();
    try {
      await staffApi.createRemark({ studentProfileId, content: remarkForm.content });
      toast.success('Remark added');
      setRemarkForm({ content: '' });
      loadRemarks();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteMark = async (id) => {
    if (!window.confirm('Delete this mark?')) return;
    try {
      await staffApi.deleteMark(id);
      toast.success('Deleted');
      loadMarks();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteRemark = async (id) => {
    if (!window.confirm('Delete remark?')) return;
    try {
      await staffApi.deleteRemark(id);
      toast.success('Deleted');
      loadRemarks();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (!detail) {
    return (
      <p>
        <Link to="/staff/students" className="text-indigo-600 underline">← Back</Link>
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to="/staff/students" className="text-sm text-indigo-600 hover:underline">
          ← All students
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">{detail.user?.name}</h1>
        <p className="text-gray-500">{detail.rollNumber} · {detail.department}</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-gray-200">
        {['attendance', 'marks', 'remarks'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`border-b-2 px-4 py-2 text-sm font-medium capitalize transition ${
              tab === t ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Attendance tab */}
      {tab === 'attendance' && (
        <div className="space-y-6">
          {attAnalytics && (
            <div className="grid gap-4 sm:grid-cols-4">
              <StatCard label="Attendance %" value={`${attAnalytics.percentage}%`} highlight={attAnalytics.eligible ? 'green' : 'red'} />
              <StatCard label="Present" value={attAnalytics.presentCount} highlight="green" />
              <StatCard label="Absent" value={attAnalytics.absentCount} highlight="red" />
              <StatCard label="Eligibility" value={attAnalytics.eligibilityStatus} highlight={attAnalytics.eligible ? 'green' : 'red'} />
            </div>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={submitAttendance} className="space-y-3 rounded-xl bg-white p-5 shadow-md">
              <h2 className="font-semibold text-gray-800">Mark Attendance</h2>
              <input type="date" className={inputCls} value={attForm.date} onChange={(e) => setAttForm({ ...attForm, date: e.target.value })} />
              <select className={inputCls} value={attForm.status} onChange={(e) => setAttForm({ ...attForm, status: e.target.value })}>
                {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <input placeholder="Note (optional)" className={inputCls} value={attForm.note} onChange={(e) => setAttForm({ ...attForm, note: e.target.value })} />
              <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
                Save
              </button>
            </form>
            <div className="rounded-xl bg-white p-5 shadow-md">
              <h2 className="font-semibold text-gray-800">History</h2>
              <ul className="mt-3 max-h-72 space-y-1 overflow-y-auto text-sm">
                {attRows.map((a) => (
                  <li key={a._id} className="flex justify-between border-b border-gray-100 py-2">
                    <span>{new Date(a.date).toLocaleDateString()}</span>
                    <Badge label={a.status} variant={{ present: 'green', absent: 'red', late: 'yellow', excused: 'cyan' }[a.status]} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Marks tab */}
      {tab === 'marks' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={submitMark} className="space-y-3 rounded-xl bg-white p-5 shadow-md">
            <h2 className="font-semibold text-gray-800">Add Marks</h2>
            <input required placeholder="Subject" className={inputCls} value={markForm.subject} onChange={(e) => setMarkForm({ ...markForm, subject: e.target.value })} />
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs text-gray-500">Internal (30%)</label>
                <input required type="number" min="0" max="100" placeholder="0–100" className={inputCls} value={markForm.internalMarks} onChange={(e) => setMarkForm({ ...markForm, internalMarks: e.target.value })} />
              </div>
              <div>
                <label className="text-xs text-gray-500">Assignment (20%)</label>
                <input required type="number" min="0" max="100" placeholder="0–100" className={inputCls} value={markForm.assignmentMarks} onChange={(e) => setMarkForm({ ...markForm, assignmentMarks: e.target.value })} />
              </div>
              <div>
                <label className="text-xs text-gray-500">Exam (50%)</label>
                <input required type="number" min="0" max="100" placeholder="0–100" className={inputCls} value={markForm.examMarks} onChange={(e) => setMarkForm({ ...markForm, examMarks: e.target.value })} />
              </div>
            </div>
            <input placeholder="Semester (optional)" className={inputCls} value={markForm.semester} onChange={(e) => setMarkForm({ ...markForm, semester: e.target.value })} />
            <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              Add Mark
            </button>
          </form>
          <div className="rounded-xl bg-white p-5 shadow-md">
            <h2 className="font-semibold text-gray-800">Records</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {markRows.map((m) => (
                <li key={m._id} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                  <div>
                    <span className="font-medium">{m.subject}</span>
                    <span className="ml-2 text-gray-500">Total: {m.totalMarks}</span>
                    <span className="ml-2">
                      <Badge label={m.grade} variant={gradeVariant(m.grade)} />
                    </span>
                    <span className="ml-2 text-gray-400">GPA {m.gpa}</span>
                  </div>
                  <button type="button" className="text-xs text-red-500 hover:text-red-700" onClick={() => deleteMark(m._id)}>
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Remarks tab */}
      {tab === 'remarks' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={submitRemark} className="space-y-3 rounded-xl bg-white p-5 shadow-md">
            <h2 className="font-semibold text-gray-800">New Remark</h2>
            <textarea required rows={4} className={inputCls} value={remarkForm.content} onChange={(e) => setRemarkForm({ content: e.target.value })} />
            <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              Save Remark
            </button>
          </form>
          <div className="rounded-xl bg-white p-5 shadow-md">
            <h2 className="font-semibold text-gray-800">Past Remarks</h2>
            <ul className="mt-3 space-y-3 text-sm">
              {remRows.map((r) => (
                <li key={r._id} className="rounded-lg bg-gray-50 px-3 py-2">
                  <p className="text-xs text-gray-400">{new Date(r.createdAt).toLocaleString()}</p>
                  <p className="mt-1 text-gray-800">{r.content}</p>
                  <button type="button" className="mt-1 text-xs text-red-500 hover:text-red-700" onClick={() => deleteRemark(r._id)}>
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
