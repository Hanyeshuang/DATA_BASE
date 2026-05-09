import { useUIStore } from "../../store/uiStore";

const TOAST_STYLES: Record<string, string> = {
  success: "border-green-500/50 bg-green-900/30 text-green-300",
  error: "border-red-500/50 bg-red-900/30 text-red-300",
  info: "border-blue-500/50 bg-blue-900/30 text-blue-300",
};

export default function Toast() {
  const { toasts, removeToast } = useUIStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast-enter flex items-center gap-3 px-4 py-3 rounded-lg border text-sm shadow-lg backdrop-blur-sm ${TOAST_STYLES[toast.type]}`}
        >
          <span>
            {toast.type === "success" ? "✓" : toast.type === "error" ? "✕" : "ℹ"}
          </span>
          <span>{toast.message}</span>
          <button
            onClick={() => removeToast(toast.id)}
            className="ml-2 opacity-50 hover:opacity-100 transition-opacity"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
