import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { studentApi } from '../../services/api';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import StatCard from '../../components/StatCard';
import Alert from '../../components/Alert';

function gradeVariant(grade) {
  return { A: 'green', B: 'cyan', C: 'yellow', F: 'red' }[grade] || 'gray';
}

export default function StudentReport() {
  const [profile, setProfile] = useState(null);
  const [marks, setMarks] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [remarks, setRemarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [profileRes, marksRes, analyticsRes, remarksRes] = await Promise.all([
          studentApi.profile(),
          studentApi.marks({ limit: 100 }),
          studentApi.attendanceAnalytics(),
          studentApi.remarks({ limit: 50 }),
        ]);
        if (!active) return;
        setProfile(profileRes);
        setMarks(marksRes.data || []);
        setAnalytics(analyticsRes);
        setRemarks(remarksRes.data || []);
      } catch {
        if (active) toast.error('Failed to load report data');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  async function handleDownload() {
    setDownloading(true);
    try {
      const token = localStorage.getItem('erp_token');
      const res = await fetch(studentApi.reportUrl(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to generate report');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report_${profile?.studentProfile?.rollNumber || 'card'}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Report downloaded!');
    } catch {
      toast.error('Could not download report');
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  const p = profile?.studentProfile;
  const u = profile?.user;
  const avgGPA =
    marks.length > 0
      ? (marks.reduce((s, m) => s + (m.gpa || 0), 0) / marks.length).toFixed(2)
      : '—';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Report Card</h1>
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="flex items-center gap-2 rounded-lg bg-cyan-500 px-5 py-2 text-sm font-semibold text-white hover:bg-cyan-600 disabled:opacity-60"
        >
          {downloading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            '⬇'
          )}
          Download PDF
        </button>
      </div>

      {/* Student info */}
      <Card>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Student Details
        </h2>
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          {[
            ['Name', u?.name],
            ['Email', u?.email],
            ['Roll Number', p?.rollNumber],
            ['Department', p?.department],
            ['Program', p?.program || '—'],
            ['Year of Study', p?.yearOfStudy],
          ].map(([label, val]) => (
            <div key={label} className="flex justify-between border-b border-gray-100 pb-1">
              <span className="text-gray-500">{label}</span>
              <span className="font-medium">{val}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Attendance */}
      {analytics && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Attendance %"
            value={`${analytics.percentage}%`}
            highlight={analytics.eligible ? 'green' : 'red'}
          />
          <StatCard label="Present" value={analytics.presentCount} highlight="green" />
          <StatCard
            label="Eligibility"
            value={analytics.eligibilityStatus}
            highlight={analytics.eligible ? 'green' : 'red'}
          />
        </div>
      )}

      {analytics && !analytics.eligible && (
        <Alert type="error" message="Attendance below 75% — student is NOT eligible." />
      )}

      {/* Marks table */}
      <Card>
        <h2 className="mb-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
          Subject-wise Marks
        </h2>
        {marks.length === 0 ? (
          <p className="text-sm text-gray-400">No marks recorded.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="border-b bg-gray-50">
                  <tr>
                    {['Subject', 'Internal', 'Assignment', 'Exam', 'Total', 'Grade', 'GPA'].map(
                      (h) => (
                        <th key={h} className="px-3 py-2 text-left font-semibold text-gray-600">
                          {h}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {marks.map((m) => (
                    <tr key={m._id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-3 py-2 font-medium">{m.subject}</td>
                      <td className="px-3 py-2">{m.internalMarks}</td>
                      <td className="px-3 py-2">{m.assignmentMarks}</td>
                      <td className="px-3 py-2">{m.examMarks}</td>
                      <td className="px-3 py-2 font-semibold">{m.totalMarks}</td>
                      <td className="px-3 py-2">
                        <Badge label={m.grade} variant={gradeVariant(m.grade)} />
                      </td>
                      <td className="px-3 py-2">{m.gpa}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-right text-sm font-semibold text-indigo-600">
              Overall GPA: {avgGPA}
            </p>
          </>
        )}
      </Card>

      {/* Remarks */}
      {remarks.length > 0 && (
        <Card>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
            Staff Remarks
          </h2>
          <ul className="space-y-2">
            {remarks.map((r) => (
              <li key={r._id} className="rounded-lg bg-gray-50 px-4 py-2 text-sm">
                <p className="text-gray-800">{r.content}</p>
                <p className="mt-0.5 text-xs text-gray-400">— {r.staff?.name}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
