import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import "./Notification.css";

type NotificationType = "success" | "error" | "warning" | "info";

type Toast = {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
};

type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "primary";
};

type NotificationContextType = {
  notify: (
    type: NotificationType,
    title: string,
    message: string
  ) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
};

const NotificationContext =
  createContext<NotificationContextType | null>(null);

export function useNotification() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotification harus digunakan di dalam NotificationProvider."
    );
  }

  return context;
}

export default function NotificationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmOptions, setConfirmOptions] =
    useState<ConfirmOptions | null>(null);

  const resolver = useRef<((value: boolean) => void) | null>(null);
  const nextId = useRef(0);

  const notify = useCallback(
    (
      type: NotificationType,
      title: string,
      message: string
    ) => {
      const id = ++nextId.current;

      setToasts((current) => [
        ...current,
        { id, type, title, message },
      ]);

      window.setTimeout(() => {
        setToasts((current) =>
          current.filter((toast) => toast.id !== id)
        );
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((current) =>
      current.filter((toast) => toast.id !== id)
    );
  }, []);

  const confirm = useCallback(
    (options: ConfirmOptions) => {
      return new Promise<boolean>((resolve) => {
        if (resolver.current) {
          resolver.current(false);
        }

        resolver.current = resolve;
        setConfirmOptions(options);
      });
    },
    []
  );

  function closeConfirm(result: boolean) {
    resolver.current?.(result);
    resolver.current = null;
    setConfirmOptions(null);
  }

  useEffect(() => {
    return () => {
      resolver.current?.(false);
      resolver.current = null;
    };
  }, []);

  return (
    <NotificationContext.Provider value={{ notify, confirm }}>
      {children}

      <div
        className="kt-toast-container"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`kt-toast kt-toast-${toast.type}`}
            role={toast.type === "error" ? "alert" : "status"}
          >
            <div className="kt-toast-icon">
              {toast.type === "success" && "OK"}
              {toast.type === "error" && "!"}
              {toast.type === "warning" && "!"}
              {toast.type === "info" && "i"}
            </div>

            <div className="kt-toast-content">
              <strong>{toast.title}</strong>
              <p>{toast.message}</p>
            </div>

            <button
              type="button"
              className="kt-toast-close"
              onClick={() => dismissToast(toast.id)}
              aria-label="Tutup notifikasi"
            >
              x
            </button>
          </div>
        ))}
      </div>

      {confirmOptions && (
        <div
          className="kt-confirm-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeConfirm(false);
            }
          }}
        >
          <section
            className="kt-confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="kt-confirm-title"
            aria-describedby="kt-confirm-message"
          >
            <div
              className={`kt-confirm-icon ${
                confirmOptions.variant === "danger"
                  ? "danger"
                  : "primary"
              }`}
            >
              {confirmOptions.variant === "danger" ? "!" : "?"}
            </div>

            <h2 id="kt-confirm-title">
              {confirmOptions.title}
            </h2>

            <p id="kt-confirm-message">
              {confirmOptions.message}
            </p>

            <div className="kt-confirm-actions">
              <button
                type="button"
                className="kt-confirm-cancel"
                onClick={() => closeConfirm(false)}
              >
                {confirmOptions.cancelLabel ?? "Batal"}
              </button>

              <button
                type="button"
                className={`kt-confirm-submit ${
                  confirmOptions.variant === "danger"
                    ? "danger"
                    : ""
                }`}
                onClick={() => closeConfirm(true)}
              >
                {confirmOptions.confirmLabel ?? "Ya, lanjutkan"}
              </button>
            </div>
          </section>
        </div>
      )}
    </NotificationContext.Provider>
  );
}
