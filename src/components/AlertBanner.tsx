import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';

interface AlertBannerProps {
  tone: 'warning' | 'error' | 'success' | 'info';
  title?: string;
  message: string;
  className?: string;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({ tone, title, message, className = '' }) => {
  const styles = {
    warning: {
      wrap: 'bg-[#F4B740]/18 border-[#D99B16]/50 text-[#593D00] dark:bg-[#F4B740]/15 dark:text-[#FFE099]',
      Icon: AlertTriangle,
    },
    error: {
      wrap: 'bg-[#D93636]/12 border-[#D93636]/50 text-[#8F1919] dark:bg-[#D93636]/20 dark:text-[#FFB3B3]',
      Icon: ShieldAlert,
    },
    success: {
      wrap: 'bg-[#238653]/12 border-[#238653]/45 text-[#145332] dark:bg-[#238653]/20 dark:text-[#8EE6B8]',
      Icon: CheckCircle2,
    },
    info: {
      wrap: 'bg-[#F5F1FC] border-[#4B1F91]/25 text-[#29136F] dark:bg-[#231942] dark:border-[#6529B5]/40 dark:text-[#E5DBFF]',
      Icon: Info,
    },
  }[tone];

  const Icon = styles.Icon;

  return (
    <div
      role={tone === 'error' || tone === 'warning' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 ${styles.wrap} ${className}`}
    >
      <Icon className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="space-y-0.5 text-sm sm:text-base leading-snug">
        {title && <p className="font-bold">{title}</p>}
        <p className="font-medium">{message}</p>
      </div>
    </div>
  );
};
