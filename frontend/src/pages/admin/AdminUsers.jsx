import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/api';

const initialForm = {
  name: '',
  email: '',
  password: '',
  role: 'student',
  rollNumber: '',
  department: '',
  program: '',
  yearOfStudy: 1,
  phone: '',
};

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = { page, limit: 8, search, role: roleFilter };
      const res = await adminApi.users(q);
      setUsers(res.data);
      setMeta(res.meta);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setModal('create');
    setForm(initialForm);
  };

  const submitCreate = async (e) => {
    e.preventDefault();
    try {
      const body = {
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
      };
      if (form.role === 'student') {
        body.rollNumber = form.rollNumber;
        body.department = form.department;
        body.program = form.program;
        body.yearOfStudy = Number(form.yearOfStudy);
        body.phone = form.phone;
      }
      await adminApi.createUser(body);
      toast.success('User created');
      setModal(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openEdit = (u) => {
    setEditId(u._id);
    setEditForm({ name: u.name, email: u.email, isActive: u.isActive });
    setModal('edit');
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    try {
      const payload = { name: editForm.name, email: editForm.email, isActive: editForm.isActive };
      if (editForm.password && editForm.password.length >= 6) payload.password = editForm.password;
      await adminApi.updateUser(editId, payload);
      toast.success('User updated');
      setModal(null);
      setEditId(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this user and related student data?')) return;
    try {
      await adminApi.deleteUser(id);
      toast.success('Deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Users</h1>
          <p className="text-slate-600">Manage admin, staff, and student accounts.</p>
        </div>
        <button type="button" onClick={openCreate} className="rounded-lg bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700">
          Add user
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          placeholder="Search name or email"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All roles</option>
          <option value="admin">Admin</option>
          <option value="staff">Staff</option>
          <option value="student">Student</option>
        </select>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
          </div>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Active</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3">{u.name}</td>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3 capitalize">{u.role}</td>
                  <td className="px-4 py-3">{u.isActive ? 'Yes' : 'No'}</td>
                  <td className="px-4 py-3 space-x-2">
                    <button type="button" className="text-brand-600 hover:underline" onClick={() => openEdit(u)}>
                      Edit
                    </button>
                    {u.role !== 'admin' && (
                      <button type="button" className="text-red-600 hover:underline" onClick={() => remove(u._id)}>
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-slate-600">
          Page {meta.page} of {meta.totalPages}
        </span>
        <div className="space-x-2">
          <button
            type="button"
            disabled={page <= 1}
            className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Prev
          </button>
          <button
            type="button"
            disabled={page >= meta.totalPages}
            className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40"
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>

      {modal === 'create' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold">Create user</h2>
            <form onSubmit={submitCreate} className="mt-4 grid gap-3">
              <input required placeholder="Name" className="rounded border px-3 py-2" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input required type="email" placeholder="Email" className="rounded border px-3 py-2" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <input required type="password" placeholder="Password" className="rounded border px-3 py-2" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <select className="rounded border px-3 py-2" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="admin">Admin</option>
                <option value="staff">Staff</option>
                <option value="student">Student</option>
              </select>
              {form.role === 'student' && (
                <>
                  <input required placeholder="Roll number" className="rounded border px-3 py-2" value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} />
                  <input required placeholder="Department" className="rounded border px-3 py-2" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
                  <input placeholder="Program" className="rounded border px-3 py-2" value={form.program} onChange={(e) => setForm({ ...form, program: e.target.value })} />
                </>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" className="rounded border px-4 py-2" onClick={() => setModal(null)}>
                  Cancel
                </button>
                <button type="submit" className="rounded bg-brand-600 px-4 py-2 text-white">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal === 'edit' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold">Edit user</h2>
            <form onSubmit={submitEdit} className="mt-4 grid gap-3">
              <input className="rounded border px-3 py-2" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              <input className="rounded border px-3 py-2" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!editForm.isActive} onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })} />
                Active
              </label>
              <input type="password" placeholder="New password (optional)" className="rounded border px-3 py-2" onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" className="rounded border px-4 py-2" onClick={() => setModal(null)}>
                  Cancel
                </button>
                <button type="submit" className="rounded bg-brand-600 px-4 py-2 text-white">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
