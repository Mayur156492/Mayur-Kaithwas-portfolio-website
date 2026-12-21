import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, m } from 'motion/react';
import { X } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  accentColor?: string;
  durationMs?: number;
}

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  accentColor: string;
}

interface ToastContextValue {
  toast: (input: ToastInput) => string;
  dismiss: (id: string) => void;
}

const MAX_VISIBLE_TOASTS = 3;
const DEFAULT_DURATION_MS = 3500;

const VARIANT_ACCENT: Record<ToastVariant, string> = {
  success: '#34D399',
  error: '#F87171',
  info: '#6C8CFF',
};

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());
  const counterRef = useRef<number>(0);
  const isReducedMotion = useReducedMotion();

  const clearTimer = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const dismiss = useCallback(
    (id: string) => {
      clearTimer(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    },
    [clearTimer]
  );

  const toast = useCallback(
    (input: ToastInput): string => {
      const id = `toast-${++counterRef.current}`;
      const variant: ToastVariant = input.variant ?? 'info';
      const durationMs = input.durationMs ?? DEFAULT_DURATION_MS;
      const item: ToastItem = {
        id,
        title: input.title,
        description: input.description,
        variant,
        accentColor: input.accentColor || VARIANT_ACCENT[variant],
      };

      setToasts((prev) => {
        const next = [...prev, item];
        return next.length > MAX_VISIBLE_TOASTS
          ? next.slice(-MAX_VISIBLE_TOASTS)
          : next;
      });

      const timer = window.setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, durationMs);
      timersRef.current.set(id, timer);

      return id;
    },
    []
  );

  // Clean up timers for any toasts evicted by the MAX_VISIBLE_TOASTS cap
  useEffect(() => {
    const activeIds = new Set(toasts.map((t) => t.id));
    timersRef.current.forEach((_, id) => {
      if (!activeIds.has(id)) {
        clearTimer(id);
      }
    });
  }, [toasts, clearTimer]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const contextValue = useMemo<ToastContextValue>(
    () => ({ toast, dismiss }),
    [toast, dismiss]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      {/* Architectural Toast Stack Viewport — persistent polite live region, clears SpatialChapterRail on xl+ */}
      <div
        id="toast-viewport"
        aria-label="System notifications"
        aria-live="polite"
        aria-relevant="additions"
        className="pointer-events-none fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 xl:right-16 z-50 flex flex-col gap-2 sm:w-[340px] max-w-full"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => {
            const isAlert = item.variant === 'error';
            return (
              <m.div
                key={item.id}
                role={isAlert ? 'alert' : 'status'}
                aria-atomic="true"
                initial={isReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={isReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                transition={
                  isReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }
                }
                style={{ borderLeftColor: item.accentColor }}
                className="pointer-events-auto border border-[#222428] border-l-2 bg-[#0E1015]/95 backdrop-blur-sm px-3.5 py-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 font-telemetry text-[11px] font-medium uppercase tracking-[0.12em] text-[#F4F5F8]">
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.accentColor }}
                    />
                    <span className="truncate">{item.title}</span>
                  </div>
                  {item.description && (
                    <p className="font-mono text-[11px] text-[#A1A8B8] mt-1 truncate">
                      {item.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label={`Dismiss ${item.title} notification`}
                  className="shrink-0 w-7 h-7 -mr-1 -mt-1 inline-flex items-center justify-center text-[#858999] hover:text-[#F4F5F8] transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </m.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      toast: () => '',
      dismiss: () => {},
    };
  }
  return ctx;
}
