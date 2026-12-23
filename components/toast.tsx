"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
} from "react";
import {
  CircleCheck,
  CircleExclamationPoint,
  Info,
  X,
  type LucideIcon,
} from "lucide-react";

export type ToastTone = "success" | "error" | "info";

export interface ToastInput {
  tone: ToastTone;
  title: string;
  description?: string;
  /** Auto-dismiss delay in milliseconds. Defaults to a tone-specific value. */
  duration?: number;
}

interface ToastItem extends ToastInput {
  id: number;
}

interface ToastStyle {
  icon: LucideIcon;
  iconClassName: string;
}

const TOAST_STYLES: Record<ToastTone, ToastStyle> = {
  success: {
    icon: CircleCheck,
    iconClassName: "bg-emerald-50 text-emerald-600",
  },
  error: {
    icon: CircleExclamationPoint,
    iconClassName: "bg-rose-50 text-rose-600",
  },
  info: {
    icon: Info,
    iconClassName: "bg-indigo-50 text-indigo-600",
  },
};

const DEFAULT_DURATIONS: Record<ToastTone, number> = {
  success: 4000,
  info: 4500,
  error: 6500,
};

const MAX_VISIBLE_TOASTS = 4;

export function useToastQueue() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(0);

  const dismissToast = useCallback((id: number) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback((toast: ToastInput) => {
    nextIdRef.current += 1;
    const id = nextIdRef.current;
    setToasts((previous) => [
      ...previous.slice(-(MAX_VISIBLE_TOASTS - 1)),
      { ...toast, id },
    ]);
    return id;
  }, []);

  return { toasts, pushToast, dismissToast };
}

interface ToastCardProps {
  toast: ToastItem;
  onDismiss: (id: number) => void;
}

function ToastCard({ toast, onDismiss }: ToastCardProps) {
  const style = TOAST_STYLES[toast.tone];
  const Icon = style.icon;
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(
    toast.duration ?? DEFAULT_DURATIONS[toast.tone],
  );
  const startedAtRef = useRef(0);

  useEffect(() => {
    if (paused) {
      return;
    }
    if (remainingRef.current <= 0) {
      return;
    }

    startedAtRef.current = Date.now();
    const timer = window.setTimeout(() => {
      onDismiss(toast.id);
    }, remainingRef.current);

    return () => {
      window.clearTimeout(timer);
      remainingRef.current = Math.max(
        0,
        remainingRef.current - (Date.now() - startedAtRef.current),
      );
    };
  }, [paused, onDismiss, toast.id]);

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setPaused(false);
    }
  }

  return (
    <div
      role={toast.tone === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={handleBlur}
      className="animate-toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-xl shadow-slate-950/[0.08]"
    >
      <span
        className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg ${style.iconClassName}`}
        aria-hidden="true"
      >
        <Icon className="size-4" strokeWidth={2.1} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold leading-5 text-slate-900">
          {toast.title}
        </p>
        {toast.description ? (
          <p className="mt-0.5 break-words text-xs leading-relaxed text-slate-500">
            {toast.description}
          </p>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="-m-1 shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  return (
    <section
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-4 bottom-20 z-[70] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:items-end"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </section>
  );
}
