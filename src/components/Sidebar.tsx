import React from 'react';
import {
  Clock,
  CreditCard,
  FileText,
  HelpCircle,
  Home,
  Moon,
  PhoneCall,
  Settings,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { PageId } from '../types/pauzo';
import { BrandLogo } from './BrandLogo';

export const Sidebar: React.FC = () => {
  const { currentPage, navigateTo, settings, toggleTheme, t } = usePauzo();

  const items: { id: PageId; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: t('nav_home'), Icon: Home },
    { id: 'payments', label: t('nav_payments'), Icon: CreditCard },
    { id: 'messageCall', label: t('nav_message_call'), Icon: PhoneCall },
    { id: 'forms', label: t('nav_forms'), Icon: FileText },
    { id: 'safety', label: t('nav_safety'), Icon: ShieldCheck },
    { id: 'history', label: t('nav_history'), Icon: Clock },
    { id: 'help', label: t('nav_help'), Icon: HelpCircle },
    { id: 'settings', label: t('nav_settings'), Icon: Settings },
  ];

  return (
    <aside
      aria-label="Primary Navigation"
      className="hidden lg:flex flex-col w-72 shrink-0 bg-white dark:bg-[#171229] border-r border-[#4B1F91]/10 dark:border-white/10 min-h-screen sticky top-0 no-print"
    >
      <div className="pauzo-hero-gradient text-white px-6 py-6 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="flex items-center gap-3 text-left cursor-pointer"
        >
          <BrandLogo variant="mark" size="sm" />
          <span className="font-display text-2xl font-extrabold tracking-tight">Pauzo</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('language')}
          aria-label="Change language"
          className="min-h-[38px] px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
        >
          {settings.language.toUpperCase()}
        </button>
      </div>

      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        {items.map(({ id, label, Icon }) => {
          const active = currentPage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigateTo(id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full min-h-[48px] px-4 py-3 rounded-2xl flex items-center gap-3.5 text-left font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#4B1F91] text-white shadow-sm'
                  : 'text-[#171526] dark:text-[#E2DDF5] hover:bg-[#F5F1FC] dark:hover:bg-[#241C3D]'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#4B1F91]/10 dark:border-white/10 space-y-3">
        <button
          type="button"
          onClick={toggleTheme}
          className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#F5F1FC] dark:bg-[#241C3D] text-[#4B1F91] dark:text-[#E2DDF5] font-semibold flex items-center justify-between cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            {settings.theme === 'dark' ? (
              <Moon className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{settings.theme === 'dark' ? t('settings_theme_dark') : t('settings_theme_light')}</span>
          </span>
          <span className="text-xs font-bold uppercase text-[#FF704D]">
            {settings.theme === 'dark' ? 'Dark' : 'Light'}
          </span>
        </button>
      </div>
    </aside>
  );
};
