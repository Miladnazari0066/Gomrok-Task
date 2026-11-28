import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertTriangle, Info, XCircle } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'ok' | 'err' | 'info';
  text: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  return (
    <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-6 inset-x-3 sm:inset-x-auto sm:left-6 z-50 flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl border text-xs sm:text-sm shadow-lg glass-panel ${
              t.type === 'ok'
                ? 'border-emerald-500/35 text-[#17201B] dark:text-slate-100'
                : t.type === 'err'
                ? 'border-rose-500/35 text-[#17201B] dark:text-slate-100'
                : 'border-teal-500/35 text-[#17201B] dark:text-slate-100'
            }`}
          >
            {t.type === 'ok' && <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
            {t.type === 'err' && <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />}
            {t.type === 'info' && <Info className="w-5 h-5 text-teal-600 dark:text-cyan-400 shrink-0" />}
            <span className="flex-1 leading-relaxed font-medium">{t.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#5D6E64] dark:text-slate-400 hover:text-[#17201B] dark:hover:text-slate-100 transition-colors cursor-pointer"
              aria-label="بستن اعلان"
            >
              ×
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
