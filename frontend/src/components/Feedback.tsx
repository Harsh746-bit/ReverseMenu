import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { AlertCircle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import { Button } from "@/components/Button";
import { cn } from "@/utils/cn";

export function LoadingSpinner({
  size = "md",
  label = "Loading...",
}: {
  size?: "sm" | "md" | "lg";
  label?: string;
}) {
  const sizeClass = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-8 w-8" : "h-6 w-6";
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 text-[#71717A]" role="status">
      <Loader2 className={cn("animate-spin text-[#FC8019]", sizeClass)} aria-hidden="true" />
      {label && <span className="text-sm font-medium">{label}</span>}
    </div>
  );
}

export function LoadingSkeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-zinc-200/80", className)} aria-hidden="true" />;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E5E7EB] bg-white p-8 text-center">
      {icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF3E8] text-[#FC8019]">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-[#18181B]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#71717A]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 p-6 text-center"
      role="alert"
    >
      <AlertCircle className="h-8 w-8 text-[#DC2626]" aria-hidden="true" />
      <h3 className="mt-2.5 text-base font-semibold text-[#18181B]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#71717A]">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          Try again
        </Button>
      )}
    </div>
  );
}

export interface ToastItem {
  id: string;
  type: "success" | "error" | "info";
  title: string;
  description?: string;
}

interface ToastContextValue {
  pushToast: (toast: Omit<ToastItem, "id">) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.filter(item => item.type !== toast.type || item.title !== toast.title || item.description !== toast.description), { ...toast, id }]);
      setTimeout(() => removeToast(id), 4500);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              "flex items-start gap-3 rounded-xl border bg-white p-3.5 shadow-elevated",
              toast.type === "error" && "border-red-200",
              toast.type === "success" && "border-green-200",
              toast.type === "info" && "border-[#E5E7EB]"
            )}
          >
            {toast.type === "success" && <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16A34A]" />}
            {toast.type === "error" && <AlertCircle className="h-5 w-5 shrink-0 text-[#DC2626]" />}
            {toast.type === "info" && <Info className="h-5 w-5 shrink-0 text-[#FC8019]" />}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#18181B]">{toast.title}</p>
              {toast.description && <p className="mt-0.5 text-xs text-[#71717A]">{toast.description}</p>}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-[#71717A] hover:bg-zinc-100 hover:text-[#18181B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
