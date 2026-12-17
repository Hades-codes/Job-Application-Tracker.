import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const TYPE_STYLES = {
  success: {
    container:
      'border-[#BBF7D0] bg-white text-[#1B1B24] dark:border-[#15803D]/60 dark:bg-[#1F1F28] dark:text-[#E4E1EE]',
    icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />,
  },
  error: {
    container:
      'border-[#FFB4AB] bg-white text-[#1B1B24] dark:border-[#93000A] dark:bg-[#1F1F28] dark:text-[#E4E1EE]',
    icon: (
      <AlertCircle className="h-4 w-4 shrink-0 text-[#BA1A1A] dark:text-[#FFB4AB]" />
    ),
  },
  info: {
    container:
      'border-[#C7C4D8] bg-white text-[#1B1B24] dark:border-[#464555] dark:bg-[#1F1F28] dark:text-[#E4E1EE]',
    icon: (
      <Info className="h-4 w-4 shrink-0 text-[#3525CD] dark:text-[#C3C0FF]" />
    ),
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (type, message) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 4200);
    },
    [dismiss]
  );

  const value = useMemo(
    () => ({
      notifySuccess: (msg) => pushToast('success', msg),
      notifyError: (msg) => pushToast('error', msg),
      notifyInfo: (msg) => pushToast('info', msg),
    }),
    [pushToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div
        className="pointer-events-none fixed right-4 bottom-20 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:top-4 sm:bottom-auto"
        aria-live="polite"
      >
        {toasts.map((toast) => {
          const style = TYPE_STYLES[toast.type] || TYPE_STYLES.info;
          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${style.container}`}
            >
              <div className="mt-0.5">{style.icon}</div>
              <p className="flex-1 text-sm font-medium leading-snug">
                {toast.message}
              </p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="rounded p-0.5 text-[#777587] transition hover:bg-[#F5F2FF] hover:text-[#1B1B24] dark:text-[#C7C4D8] dark:hover:bg-[#2A2933] dark:hover:text-[#E4E1EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
