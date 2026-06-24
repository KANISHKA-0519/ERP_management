/**
 * Thin fetch wrapper: attaches JWT, parses JSON, throws on error.
 * Uses Vite proxy `/api` in development, or VITE_API_URL when set.
 */
const base = import.meta.env.VITE_API_URL || '';

function getToken() {
  let t = localStorage.getItem('erp_token');
  const legacy = localStorage.getItem('arp_token');
  if (!t && legacy) {
    localStorage.setItem('erp_token', legacy);
    localStorage.removeItem('arp_token');
    t = legacy;
  }
  return t;
}

export async function api(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${base}${path}`, { ...options, headers });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text || 'Invalid response' };
  }
  if (!res.ok) {
    const err = new Error(data?.message || res.statusText || 'Request failed');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const authApi = {
  login: (body) => api('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body) => api('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  me: () => api('/api/auth/me'),
};

export const adminApi = {
  users: (q) => api(`/api/admin/users?${new URLSearchParams(q)}`),
  createUser: (body) => api('/api/admin/users', { method: 'POST', body: JSON.stringify(body) }),
  updateUser: (id, body) =>
    api(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteUser: (id) => api(`/api/admin/users/${id}`, { method: 'DELETE' }),
  assign: (body) => api('/api/admin/assign-student', { method: 'POST', body: JSON.stringify(body) }),
  analytics: () => api('/api/admin/analytics'),
  studentProfiles: (q) => api(`/api/admin/student-profiles?${new URLSearchParams(q)}`),
  attendance: (q) => api(`/api/admin/attendance?${new URLSearchParams(q)}`),
  marks: (q) => api(`/api/admin/marks?${new URLSearchParams(q)}`),
  remarks: (q) => api(`/api/admin/remarks?${new URLSearchParams(q)}`),
};

export const staffApi = {
  students: (q) => api(`/api/staff/students?${new URLSearchParams(q)}`),
  student: (id) => api(`/api/staff/students/${id}`),
  upsertAttendance: (body) => api('/api/staff/attendance', { method: 'POST', body: JSON.stringify(body) }),
  studentAttendance: (id, q) =>
    api(`/api/staff/students/${id}/attendance?${new URLSearchParams(q)}`),
  studentAttendanceAnalytics: (id) => api(`/api/staff/students/${id}/attendance/analytics`),
  createMark: (body) => api('/api/staff/marks', { method: 'POST', body: JSON.stringify(body) }),
  updateMark: (id, body) =>
    api(`/api/staff/marks/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteMark: (id) => api(`/api/staff/marks/${id}`, { method: 'DELETE' }),
  studentMarks: (id, q) => api(`/api/staff/students/${id}/marks?${new URLSearchParams(q)}`),
  createRemark: (body) => api('/api/staff/remarks', { method: 'POST', body: JSON.stringify(body) }),
  updateRemark: (id, body) =>
    api(`/api/staff/remarks/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteRemark: (id) => api(`/api/staff/remarks/${id}`, { method: 'DELETE' }),
  studentRemarks: (id, q) => api(`/api/staff/students/${id}/remarks?${new URLSearchParams(q)}`),
};

export const studentApi = {
  profile: () => api('/api/student/profile'),
  attendance: (q) => api(`/api/student/attendance?${new URLSearchParams(q)}`),
  attendanceAnalytics: () => api('/api/student/attendance/analytics'),
  marks: (q) => api(`/api/student/marks?${new URLSearchParams(q)}`),
  remarks: (q) => api(`/api/student/remarks?${new URLSearchParams(q)}`),
  // Returns a blob URL — caller must handle as binary
  reportUrl: () => `${base}/api/student/report`,
};

// ── File upload helper (multipart/form-data) ──────────────────────────────────
export async function apiUpload(path, formData) {
  const token = getToken();
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${base}${path}`, { method: 'POST', headers, body: formData });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { message: text }; }
  if (!res.ok) {
    const err = new Error(data?.message || 'Upload failed');
    err.status = res.status;
    throw err;
  }
  return data;
}

export const assignmentApi = {
  // Staff / Admin
  create: (formData) => apiUpload('/api/assignments', formData),
  list: (q) => api(`/api/assignments?${new URLSearchParams(q)}`),
  get: (id) => api(`/api/assignments/${id}`),
  update: (id, formData) => {
    const token = getToken();
    return fetch(`${base}/api/assignments/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    }).then((r) => r.json());
  },
  delete: (id) => api(`/api/assignments/${id}`, { method: 'DELETE' }),
  submissions: (id, q) => api(`/api/assignments/${id}/submissions?${new URLSearchParams(q)}`),
  grade: (assignmentId, submissionId, body) =>
    api(`/api/assignments/${assignmentId}/grade/${submissionId}`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  downloadUrl: (filename) => `${base}/uploads/${filename}`,
  // Student
  studentList: (q) => api(`/api/assignments/student/list?${new URLSearchParams(q)}`),
  submit: (assignmentId, formData) => apiUpload(`/api/assignments/student/submit/${assignmentId}`, formData),
  mySubmissions: () => api('/api/assignments/student/submissions'),
};

export const groupApi = {
  create: (body) => api('/api/groups', { method: 'POST', body: JSON.stringify(body) }),
  list: () => api('/api/groups'),
  get: (id) => api(`/api/groups/${id}`),
  addMembers: (id, userIds) =>
    api(`/api/groups/${id}/members`, { method: 'POST', body: JSON.stringify({ userIds }) }),
  removeMember: (id, userId) => api(`/api/groups/${id}/members/${userId}`, { method: 'DELETE' }),
  delete: (id) => api(`/api/groups/${id}`, { method: 'DELETE' }),
  messages: (id, q) => api(`/api/groups/${id}/messages?${new URLSearchParams(q)}`),
  sendMessage: (id, formData) => apiUpload(`/api/groups/${id}/messages`, formData),
  deleteMessage: (groupId, msgId) =>
    api(`/api/groups/${groupId}/messages/${msgId}`, { method: 'DELETE' }),
  students: (q) => api(`/api/groups/students?${new URLSearchParams(q)}`),
};
