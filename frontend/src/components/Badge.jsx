const variants = {
  green: 'bg-green-100 text-green-700',
  red: 'bg-red-100 text-red-700',
  yellow: 'bg-yellow-100 text-yellow-700',
  indigo: 'bg-indigo-100 text-indigo-700',
  cyan: 'bg-cyan-100 text-cyan-700',
  gray: 'bg-gray-100 text-gray-600',
};

export default function Badge({ label, variant = 'gray' }) {
  return (
    <span className={`inline-block rounded-full px-3 py-0.5 text-xs font-semibold ${variants[variant] || variants.gray}`}>
      {label}
    </span>
  );
}
