import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HelpCircle, Trash2 } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  text: string;
  okLabel?: string;
  cancelLabel?: string;
  isDeleteConfirmation?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  text,
  okLabel = 'تأیید',
  cancelLabel = 'انصراف',
  isDeleteConfirmation = false,
  onConfirm,
  onCancel,
}) => {
  const handleConfirmClick = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    onConfirm();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/75 backdrop-blur-2xl"
          onClick={onCancel}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md ios-glass-modal p-6 sm:p-7 shadow-[0_30px_90px_rgba(0,0,0,0.9)] rounded-3xl border ${
              isDeleteConfirmation ? 'border-rose-500/35' : 'border-[#CFDCD5] dark:border-white/20'
            }`}
          >
            <div className="flex items-center gap-3 mb-3">
              <div
                className={`p-2.5 rounded-2xl border shadow-lg backdrop-blur-xl ${
                  isDeleteConfirmation
                    ? 'bg-rose-500/20 border-rose-400/40 text-rose-700 dark:text-rose-300 shadow-rose-500/15'
                    : 'bg-amber-500/20 border-amber-400/40 text-amber-700 dark:text-amber-300 shadow-amber-500/15'
                }`}
              >
                {isDeleteConfirmation ? (
                  <Trash2 className="w-5 h-5" />
                ) : (
                  <HelpCircle className="w-5 h-5" />
                )}
              </div>
              <h3 className="font-lalezar text-2xl font-normal text-[#17201B] dark:text-slate-100">
                {title}
              </h3>
            </div>

            <p className="text-xs sm:text-sm text-[#3B4B42] dark:text-slate-300 leading-relaxed mb-5">
              {text}
            </p>

            <form onSubmit={handleConfirmClick} className="space-y-4">
              <div className="flex gap-3 pt-1">
                <button
                  type="submit"
                  className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm cursor-pointer shadow-lg transition-all ${
                    isDeleteConfirmation
                      ? 'bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white shadow-rose-500/25'
                      : 'ios-glass-btn-primary shadow-amber-500/20'
                  }`}
                >
                  {okLabel}
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="flex-1 py-3 px-4 rounded-xl ios-glass-btn text-[#3B4B42] dark:text-slate-300 hover:text-[#17201B] dark:hover:text-slate-100 text-sm font-semibold cursor-pointer"
                >
                  {cancelLabel}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
