import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { studentApi } from '../../services/api';
import StatCard from '../../components/StatCard';
import Card from '../../components/Card';
import Badge from '../../components/Badge';

function gradeVariant(grade) {
  return { A: 'green', B: 'cyan', C: 'yellow', F: 'red' }[grade] || 'gray';
}

export default function StudentDashboard() {
  const [profile, setProfile] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [profileRes, analyticsRes, marksRes] = await Promise.all([
          studentApi.profile(),
          studentApi.attendanceAnalytics(),
          studentApi.marks({ limit: 100 }),
        ]);
        if (!active) return;
        setProfile(profileRes);
        setAnalytics(analyticsRes);
        setMarks(marksRes.data || []);
      } catch {
        if (active) toast.error('Could not load dashboard');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  const p = profile?.studentProfile;
  const u = profile?.user;

  // Compute overall GPA average from all marks
  const avgGPA =
    marks.length > 0
      ? (marks.reduce((s, m) => s + (m.gpa || 0), 0) / marks.length).toFixed(2)
      : null;

  // Best grade across subjects
  const gradeOrder = ['A', 'B', 'C', 'F'];
  const bestGrade =
    marks.length > 0
      ? marks.map((m) => m.grade).sort((a, b) => gradeOrder.indexOf(a) - gradeOrder.indexOf(b))[0]
      : null;

  const attendancePct = analytics?.percentage ?? 0;
  const attendanceHighlight = attendancePct >= 75 ? 'green' : 'red';
  const gpaHighlight = avgGPA >= 7 ? 'green' : avgGPA >= 5 ? 'indigo' : 'red';

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">My Dashboard</h1>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Attendance"
          value={`${attendancePct}%`}
          sub={analytics?.eligibilityStatus}
          highlight={attendanceHighlight}
        />
        <StatCard
          label="Overall GPA"
          value={avgGPA ?? '—'}
          sub="out of 10"
          highlight={avgGPA ? gpaHighlight : undefined}
        />
        <StatCard
          label="Best Grade"
          value={bestGrade ?? '—'}
          sub={marks.length ? `across ${marks.length} subject(s)` : 'No marks yet'}
          highlight={bestGrade === 'A' ? 'green' : bestGrade === 'F' ? 'red' : 'indigo'}
        />
        <StatCard
          label="Consecutive Absences"
          value={analytics?.consecutiveAbsences ?? 0}
          sub="recent streak"
          highlight={(analytics?.consecutiveAbsences ?? 0) >= 3 ? 'red' : 'green'}
        />
      </div>

      {/* Profile + Academic info */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Account</h2>
          <p className="mt-2 text-lg font-semibold text-gray-900">{u?.name}</p>
          <p className="text-gray-500">{u?.email}</p>
        </Card>
        <Card>
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Academic</h2>
          <dl className="mt-3 space-y-2 text-sm">
            {[
              ['Roll', p?.rollNumber],
              ['Department', p?.department],
              ['Program', p?.program || '—'],
              ['Year', p?.yearOfStudy],
              ['Assigned Staff', p?.assignedStaff?.name || 'Not assigned'],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between">
                <dt className="text-gray-500">{label}</dt>
                <dd className="font-medium">{val}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      {/* Subject performance summary */}
      {marks.length > 0 && (
        <Card>
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">
            Subject Performance
          </h2>
          <div className="space-y-2">
            {marks.map((m) => (
              <div key={m._id} className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-2">
                <span className="font-medium text-gray-800">{m.subject}</span>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-500">GPA {m.gpa}</span>
                  <Badge label={m.grade} variant={gradeVariant(m.grade)} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Quick links */}
      <div className="flex flex-wrap gap-3">
        <Link
          to="/student/attendance"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          View Attendance
        </Link>
        <Link
          to="/student/marks"
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold hover:bg-gray-50"
        >
          View Marks
        </Link>
        <Link
          to="/student/report"
          className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-600"
        >
          📄 Report Card
        </Link>
      </div>
    </div>
  );
}
