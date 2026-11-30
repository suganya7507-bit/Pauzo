import React from 'react';
import { CheckCircle2, Clock, Mic, XCircle } from 'lucide-react';
import { SafetyCheckStatus } from '../types/pauzo';
import { usePauzo } from '../context/PauzoContext';

interface PaymentCheckProps {
  stepNumber: number;
  title: string;
  prompt: string;
  status: SafetyCheckStatus;
  children?: React.ReactNode;
}

export const PaymentCheck: React.FC<PaymentCheckProps> = ({
  stepNumber,
  title,
  prompt,
  status,
  children,
}) => {
  const { t } = usePauzo();

  const statusMeta: Record<
    SafetyCheckStatus,
    { label: string; badgeClass: string; cardClass: string; Icon: React.ComponentType<{ className?: string }> }
  > = {
    waiting: {
      label: t('payment_check_status_waiting'),
      badgeClass: 'text-[#68647B] dark:text-[#B9B3CF]',
      cardClass: 'bg-white/75 dark:bg-[#19132B]/80 border-[#4B1F91]/12 dark:border-white/10 opacity-85',
      Icon: Clock,
    },
    active: {
      label: t('payment_check_status_active'),
      badgeClass: 'text-[#B53D1E] dark:text-[#FF9E85]',
      cardClass: 'bg-white dark:bg-[#1E1736] border-[#FF704D] shadow-[0_6px_22px_rgba(255,112,77,0.16)]',
      Icon: Mic,
    },
    passed: {
      label: t('payment_check_status_passed'),
      badgeClass: 'text-[#18603B] dark:text-[#7CE0AC]',
      cardClass: 'bg-[#F2FBF6] dark:bg-[#132920] border-[#238653]/45',
      Icon: CheckCircle2,
    },
    failed: {
      label: t('payment_check_status_failed'),
      badgeClass: 'text-[#A81E1E] dark:text-[#FF9A9A]',
      cardClass: 'bg-[#FEF2F2] dark:bg-[#2F1419] border-[#D93636]/60',
      Icon: XCircle,
    },
  };

  const meta = statusMeta[status];
  const Icon = meta.Icon;

  return (
    <div className={`rounded-3xl border p-5 transition-all ${meta.cardClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-full bg-[#4B1F91] text-white font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
            {stepNumber}
          </span>
          <h4 className="text-lg font-bold text-[#171526] dark:text-white">{title}</h4>
        </div>

        <div className={`inline-flex items-center gap-1.5 font-semibold text-sm ${meta.badgeClass}`}>
          <Icon className="w-4 h-4" aria-hidden="true" />
          <span>{meta.label}</span>
        </div>
      </div>

      <p className="text-base text-[#68647B] dark:text-[#C4BED9] mt-2.5">{prompt}</p>

      {status === 'active' && children && <div className="mt-4 pt-4 border-t border-[#4B1F91]/10 dark:border-white/10">{children}</div>}
    </div>
  );
};
