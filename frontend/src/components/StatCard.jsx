export default function StatCard({ label, value, sub, highlight }) {
  // highlight: 'green' | 'red' | 'indigo' | undefined
  const ring = {
    green: 'border-l-4 border-green-500',
    red: 'border-l-4 border-red-500',
    indigo: 'border-l-4 border-indigo-600',
  }[highlight] || '';

  const valueColor = {
    green: 'text-green-600',
    red: 'text-red-600',
    indigo: 'text-indigo-600',
  }[highlight] || 'text-gray-900';

  return (
    <div className={`bg-white rounded-xl shadow-md p-5 ${ring}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
      <p className={`mt-1 text-3xl font-bold ${valueColor}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-gray-400">{sub}</p>}
    </div>
  );
}
