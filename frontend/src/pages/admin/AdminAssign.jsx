import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/api';

export default function AdminAssign() {
  const [profiles, setProfiles] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState({});

  const loadStaff = useCallback(async () => {
    try {
      const res = await adminApi.users({ role: 'staff', limit: 100 });
      setStaffList(res.data);
    } catch {
      toast.error('Failed to load staff');
    }
  }, []);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.studentProfiles({ page, limit: 10, search });
      setProfiles(res.data);
      setMeta(res.meta);
    } catch {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  const assign = async (studentProfileId, staffId) => {
    setAssigning((a) => ({ ...a, [studentProfileId]: true }));
    try {
      await adminApi.assign({ studentProfileId, staffId });
      toast.success('Staff assigned');
      loadProfiles();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAssigning((a) => ({ ...a, [studentProfileId]: false }));
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Assign students to staff</h1>
      <p className="text-slate-600">Each student profile can be linked to one staff mentor.</p>

      <input
        placeholder="Search roll / name"
        className="mt-6 rounded-lg border border-slate-300 px-3 py-2 text-sm"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
      />

      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
          </div>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-slate-50">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Roll</th>
                <th className="px-4 py-3">Dept</th>
                <th className="px-4 py-3">Current staff</th>
                <th className="px-4 py-3">Reassign</th>
              </tr>
            </thead>
            <tbody>
              {profiles.map((p) => (
                <tr key={p._id} className="border-b border-slate-100">
                  <td className="px-4 py-3">{p.user?.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{p.rollNumber}</td>
                  <td className="px-4 py-3">{p.department}</td>
                  <td className="px-4 py-3">{p.assignedStaff?.name || '—'}</td>
                  <td className="px-4 py-3">
                    <select
                      className="rounded border border-slate-300 px-2 py-1 text-xs"
                      disabled={assigning[p._id]}
                      defaultValue=""
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v) assign(p._id, v);
                        e.target.value = '';
                      }}
                    >
                      <option value="">Select staff…</option>
                      {staffList.map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </td>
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
          <button
            type="button"
            disabled={page >= meta.totalPages}
            className="rounded border px-3 py-1 disabled:opacity-40"
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
