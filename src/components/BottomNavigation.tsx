import React from 'react';
import { Clock, HelpCircle, Home, Settings } from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { PageId } from '../types/pauzo';

export const BottomNavigation: React.FC = () => {
  const { currentPage, navigateTo, t } = usePauzo();

  const tabs: { id: PageId; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: t('nav_home'), Icon: Home },
    { id: 'history', label: t('nav_history'), Icon: Clock },
    { id: 'help', label: t('nav_help'), Icon: HelpCircle },
    { id: 'settings', label: t('nav_settings'), Icon: Settings },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#171229]/95 backdrop-blur-md border-t border-[#4B1F91]/12 dark:border-white/10 no-print"
    >
      <div className="grid grid-cols-4 h-16 max-w-xl mx-auto">
        {tabs.map(({ id, label, Icon }) => {
          const active = currentPage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigateTo(id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] cursor-pointer transition-colors ${
                active
                  ? 'text-[#4B1F91] dark:text-[#FF8A6B] font-bold'
                  : 'text-[#68647B] dark:text-[#ABA4C4] font-medium hover:text-[#4B1F91]'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-1 rounded-b-full bg-[#4B1F91] dark:bg-[#FF704D]"
                />
              )}
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] leading-none truncate max-w-[76px]">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
