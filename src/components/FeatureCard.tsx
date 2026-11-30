import React from 'react';

interface FeatureCardProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  onClick: () => void;
}

export const FeatureCard: React.FC<FeatureCardProps> = ({ title, subtitle, icon, onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full text-left rounded-3xl bg-white dark:bg-[#1C1630] border border-[#4B1F91]/10 dark:border-white/10 p-5 sm:p-6 shadow-[0_6px_22px_rgba(41,19,111,0.06)] hover:shadow-[0_10px_28px_rgba(75,31,145,0.12)] hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex flex-col justify-between min-h-[144px]"
    >
      <div className="w-12 h-12 rounded-2xl bg-[#F5F1FC] dark:bg-[#2B204A] text-[#4B1F91] dark:text-[#D5C4FF] flex items-center justify-center mb-4 group-hover:bg-[#4B1F91] group-hover:text-white transition-colors">
        {icon}
      </div>
      <div>
        <h3 className="text-lg sm:text-xl font-bold text-[#171526] dark:text-white leading-snug">
          {title}
        </h3>
        <p className="text-sm sm:text-base text-[#68647B] dark:text-[#B9B3CF] mt-1 leading-snug">
          {subtitle}
        </p>
      </div>
    </button>
  );
};
