import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { groupApi } from '../../services/api';

export default function StudentGroups() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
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

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">My Groups</h1>
      {groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center text-gray-400">
          You haven't been added to any group yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <button
              key={g._id}
              onClick={() => navigate(`/student/chat/${g._id}`)}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-md text-left hover:shadow-lg hover:border-indigo-300 transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 font-bold text-lg">
                    {g.name[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{g.name}</p>
                    <p className="text-xs text-gray-500">{g.department}</p>
                  </div>
                </div>
                {g.unreadCount > 0 && (
                  <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">
                    {g.unreadCount}
                  </span>
                )}
              </div>
              {g.description && (
                <p className="mt-3 text-sm text-gray-500 line-clamp-2">{g.description}</p>
              )}
              <p className="mt-2 text-xs text-gray-400">{g.members?.length || 0} members</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
