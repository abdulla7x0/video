"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { CheckCircle2, Info, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

interface ToastItem {
  id: string;
  message: string;
  kind: "success" | "info";
}

interface ToastContextValue {
  showToast: (message: string, kind?: "success" | "info") => void;
}

const ToastContext = createContext<ToastContextValue>({ showToast: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, kind: "success" | "info" = "success") => {
    const id = Math.random().toString(36).slice(2);
    setItems((prev) => [...prev.slice(-2), { id, message, kind }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 3000);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Top on mobile, bottom-right on desktop */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed left-4 right-4 top-4 z-[60] flex flex-col gap-2 md:bottom-5 md:left-auto md:right-5 md:top-auto md:w-80"
      >
        <AnimatePresence>
          {items.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-border bg-surface-raised/95 px-3.5 py-2.5 text-sm text-foreground shadow-xl backdrop-blur-xl"
            >
              {item.kind === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
              ) : (
                <Info className="h-4 w-4 shrink-0 text-primary" />
              )}
              <span className="flex-1 text-xs font-medium">{item.message}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
