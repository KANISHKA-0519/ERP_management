import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { groupApi } from '../../services/api';
import Card from '../../components/Card';
import Badge from '../../components/Badge';

function CreateGroupForm({ onCreated }) {
  const [form, setForm] = useState({ name: '', description: '', department: '', semester: '' });
  const [saving, setSaving] = useState(false);
  const inp = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await groupApi.create(form);
      toast.success('Group created');
      onCreated(res.group);
      setForm({ name: '', description: '', department: '', semester: '' });
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <h2 className="font-semibold text-gray-800">Create Group</h2>
      <input required placeholder="Group name" className={inp} value={form.name} onChange={set('name')} />
      <input required placeholder="Department" className={inp} value={form.department} onChange={set('department')} />
      <input placeholder="Semester (optional)" className={inp} value={form.semester} onChange={set('semester')} />
      <textarea placeholder="Description (optional)" rows={2} className={inp} value={form.description} onChange={set('description')} />
      <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
        {saving ? 'Creating…' : 'Create Group'}
      </button>
    </form>
  );
}

function MembersModal({ group, onClose, onUpdated }) {
  const [students, setStudents] = useState([]);
  const [members, setMembers] = useState(group.members || []);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    groupApi.students({ department: group.department }).then((r) => {
      setStudents(r.data);
      setLoading(false);
    });
  }, [group.department]);

  async function toggle(userId) {
    const isMember = members.some((m) => (m._id || m) === userId);
    try {
      if (isMember) {
        await groupApi.removeMember(group._id, userId);
        setMembers((m) => m.filter((x) => (x._id || x) !== userId));
        toast.success('Removed');
      } else {
        await groupApi.addMembers(group._id, [userId]);
        setMembers((m) => [...m, { _id: userId }]);
        toast.success('Added');
      }
      onUpdated();
    } catch (err) { toast.error(err.message); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="font-bold text-gray-900">Manage Members — {group.name}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-2">
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            </div>
          ) : students.map((s) => {
            const uid = s.user?._id;
            const isMember = members.some((m) => (m._id || m)?.toString() === uid?.toString());
            return (
              <div key={s._id} className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-2">
                <div>
                  <p className="text-sm font-medium text-gray-800">{s.user?.name}</p>
                  <p className="text-xs text-gray-400">{s.rollNumber} · {s.department}</p>
                </div>
                <button
                  onClick={() => toggle(uid)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${isMember ? 'bg-red-100 text-red-600 hover:bg-red-200' : 'bg-indigo-100 text-indigo-600 hover:bg-indigo-200'}`}
                >
                  {isMember ? 'Remove' : 'Add'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function StaffGroups() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [managing, setManaging] = useState(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await groupApi.list();
      setGroups(r.data);
    } catch { toast.error('Failed to load groups'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function del(id) {
    if (!window.confirm('Delete this group?')) return;
    try {
      await groupApi.delete(id);
      toast.success('Deleted');
      setGroups((g) => g.filter((x) => x._id !== id));
    } catch (err) { toast.error(err.message); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Group Chat</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CreateGroupForm onCreated={(g) => setGroups((prev) => [g, ...prev])} />
        </Card>
        <div className="space-y-3">
          <h2 className="font-semibold text-gray-700">Your Groups</h2>
          {loading ? (
            <div className="flex justify-center py-10">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            </div>
          ) : groups.length === 0 ? (
            <p className="text-gray-400">No groups yet.</p>
          ) : groups.map((g) => (
            <div key={g._id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-gray-800">{g.name}</p>
                  <p className="text-xs text-gray-500">{g.department} {g.semester && `· ${g.semester}`}</p>
                </div>
                {g.unreadCount > 0 && (
                  <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">{g.unreadCount}</span>
                )}
              </div>
              {g.description && <p className="mt-1 text-sm text-gray-500">{g.description}</p>}
              <p className="mt-1 text-xs text-gray-400">{g.members?.length || 0} members</p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => navigate(`/staff/chat/${g._id}`)} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700">
                  Open Chat
                </button>
                <button onClick={() => setManaging(g)} className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold hover:bg-gray-50">
                  Members
                </button>
                <button onClick={() => del(g._id)} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      {managing && (
        <MembersModal group={managing} onClose={() => setManaging(null)} onUpdated={load} />
      )}
    </div>
  );
}
