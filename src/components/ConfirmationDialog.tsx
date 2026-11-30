import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  tone?: 'primary' | 'danger';
  extraContent?: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  tone = 'primary',
  extraContent,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/15 dark:border-white/10 p-6 shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              tone === 'danger'
                ? 'bg-[#D93636]/15 text-[#D93636]'
                : 'bg-[#F5F1FC] dark:bg-[#2E234E] text-[#4B1F91] dark:text-[#D9C8FF]'
            }`}
          >
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 id="confirm-dialog-title" className="text-xl font-bold text-[#171526] dark:text-white">
              {title}
            </h2>
            <p className="text-base text-[#68647B] dark:text-[#C4BED9] leading-relaxed">{message}</p>
          </div>
        </div>

        {extraContent}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[48px] px-5 py-3 rounded-2xl border border-[#4B1F91]/25 dark:border-white/20 text-[#171526] dark:text-white font-semibold hover:bg-[#F5F1FC] dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 min-h-[48px] px-5 py-3 rounded-2xl font-semibold text-white transition-colors cursor-pointer ${
              tone === 'danger'
                ? 'bg-[#D93636] hover:bg-[#B82828]'
                : 'bg-[#4B1F91] hover:bg-[#3A1773]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
