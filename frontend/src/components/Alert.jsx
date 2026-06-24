const styles = {
  success: 'bg-green-50 border-green-400 text-green-800',
  error: 'bg-red-50 border-red-400 text-red-800',
  info: 'bg-indigo-50 border-indigo-400 text-indigo-800',
};

export default function Alert({ type = 'info', message }) {
  if (!message) return null;
  return (
    <div className={`rounded-lg border-l-4 px-4 py-3 text-sm ${styles[type] || styles.info}`}>
      {message}
    </div>
  );
}
