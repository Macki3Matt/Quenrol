import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import type { ToastMessage } from "../types";

type ToastHostProps = {
  toasts: ToastMessage[];
  dismiss: (id: string) => void;
};

const iconMap = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  warning: TriangleAlert
};

export function ToastHost({ toasts, dismiss }: ToastHostProps) {
  return (
    <div className="toastHost" aria-live="polite" aria-atomic="true">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = iconMap[toast.tone || "info"];
          return (
            <motion.section
              key={toast.id}
              className={`toast ${toast.tone || "info"}`}
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
            >
              <Icon size={20} />
              <div className="toastBody">
                <strong>{toast.title}</strong>
                {toast.description && <span>{toast.description}</span>}
                {toast.actionLabel && toast.onAction && (
                  <button type="button" className="linkButton" onClick={() => { toast.onAction?.(); dismiss(toast.id); }}>
                    {toast.actionLabel}
                  </button>
                )}
              </div>
              <button className="iconButton mini" type="button" onClick={() => dismiss(toast.id)} aria-label="Dismiss notification"><X size={16} /></button>
            </motion.section>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
