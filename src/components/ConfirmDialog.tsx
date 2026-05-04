import { AnimatePresence, motion } from "framer-motion";
import { ShieldAlert } from "lucide-react";

type ConfirmState = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "danger" | "normal";
  onConfirm: () => void;
};

type ConfirmDialogProps = {
  state: ConfirmState | null;
  onCancel: () => void;
};

export type { ConfirmState };

export function ConfirmDialog({ state, onCancel }: ConfirmDialogProps) {
  return (
    <AnimatePresence>
      {state?.open && (
        <div className="dialogLayer">
          <motion.button
            aria-label="Cancel confirmation"
            className="scrim dialogScrim"
            onClick={onCancel}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.section
            className="confirmCard"
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
          >
            <div className={`confirmIcon ${state.tone === "danger" ? "danger" : ""}`}>
              <ShieldAlert size={24} />
            </div>
            <h2 id="confirm-title">{state.title}</h2>
            <p>{state.description}</p>
            <div className="dialogActions">
              <button type="button" className="ghostButton" onClick={onCancel}>Keep safe</button>
              <button
                type="button"
                className={state.tone === "danger" ? "dangerButton" : "primaryButton"}
                onClick={() => { state.onConfirm(); onCancel(); }}
              >
                {state.confirmLabel}
              </button>
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}
