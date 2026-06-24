import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const empty = {};

export default function Register() {
  const { register, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    rollNumber: '',
    department: '',
    program: '',
    yearOfStudy: 1,
    phone: '',
  });
  const [errors, setErrors] = useState(empty);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      const path = user.role === 'admin' ? '/admin' : user.role === 'staff' ? '/staff' : '/student';
      navigate(path, { replace: true });
    }
  }, [user, navigate]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name required';
    if (!form.email.trim()) e.email = 'Email required';
    if (form.password.length < 6) e.password = 'Min 6 characters';
    if (form.role === 'student') {
      if (!form.rollNumber.trim()) e.rollNumber = 'Roll number required';
      if (!form.department.trim()) e.department = 'Department required';
    }
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;

    setSubmitting(true);
    try {
      const body = {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      };
      if (form.role === 'student') {
        body.rollNumber = form.rollNumber.trim();
        body.department = form.department.trim();
        body.program = form.program.trim();
        body.yearOfStudy = Number(form.yearOfStudy) || 1;
        body.phone = form.phone.trim();
      }
      await register(body);
      toast.success('Account created');
      const path = form.role === 'admin' ? '/admin' : form.role === 'staff' ? '/staff' : '/student';
      navigate(path, { replace: true });
    } catch (err) {
      toast.error(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 to-slate-100 px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-xl ring-1 ring-slate-200">
        <h1 className="text-center text-2xl font-bold text-slate-900">Create account</h1>
        <p className="mt-1 text-center text-sm text-slate-500">
          Register as student, staff, or admin. To disable public admin signup, set{' '}
          <code className="rounded bg-slate-100 px-1">DISABLE_ADMIN_REGISTER=true</code> in the backend{' '}
          <code className="rounded bg-slate-100 px-1">.env</code>.
        </p>
        <form onSubmit={handleSubmit} className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700">Full name</label>
            <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-brand-500" value={form.name} onChange={set('name')} />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700">Email</label>
            <input type="email" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-brand-500" value={form.email} onChange={set('email')} />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700">Password</label>
            <input type="password" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-brand-500" value={form.password} onChange={set('password')} />
            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Role</label>
            <select className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-brand-500" value={form.role} onChange={set('role')}>
              <option value="student">Student</option>
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          {form.role === 'student' && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700">Roll number</label>
                <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-brand-500" value={form.rollNumber} onChange={set('rollNumber')} />
                {errors.rollNumber && <p className="mt-1 text-xs text-red-600">{errors.rollNumber}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Department</label>
                <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-brand-500" value={form.department} onChange={set('department')} />
                {errors.department && <p className="mt-1 text-xs text-red-600">{errors.department}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Program</label>
                <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-brand-500" value={form.program} onChange={set('program')} placeholder="e.g. B.Tech" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Year of study</label>
                <input type="number" min={1} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-brand-500" value={form.yearOfStudy} onChange={set('yearOfStudy')} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700">Phone (optional)</label>
                <input className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:ring-2 focus:ring-brand-500" value={form.phone} onChange={set('phone')} />
              </div>
            </>
          )}
          <div className="sm:col-span-2">
            <button type="submit" disabled={submitting} className="w-full rounded-lg bg-brand-600 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
              {submitting ? 'Creating…' : 'Register'}
            </button>
          </div>
        </form>
        <p className="mt-4 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
