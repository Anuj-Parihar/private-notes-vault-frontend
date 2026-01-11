export default function ToastContainer({ toasts, onClose }) {
  return (
    <div className="fixed inset-x-4 bottom-4 sm:inset-auto sm:right-4 sm:bottom-4 flex flex-col gap-2 z-50 items-center sm:items-end">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`max-w-sm px-4 py-2 rounded shadow-lg text-sm text-white flex items-center justify-between gap-4 ${
            t.type === "error"
              ? "bg-red-600"
              : t.type === "success"
              ? "bg-green-600"
              : "bg-neutral-700"
          }`}
        >
          <div className="flex-1 pr-2">{t.message}</div>
          <button className="opacity-80" onClick={() => onClose(t.id)}>
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
