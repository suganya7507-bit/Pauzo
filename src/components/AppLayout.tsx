import React from 'react';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { usePauzo } from '../context/PauzoContext';
import { Sidebar } from './Sidebar';
import { BottomNavigation } from './BottomNavigation';
import { BrandLogo } from './BrandLogo';

interface AppLayoutProps {
  pageTitle?: string;
  showSubHeader?: boolean;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  pageTitle,
  showSubHeader = true,
  children,
}) => {
  const { currentPage, goBack, navigateTo, settings, toggleTheme, t } = usePauzo();

  return (
    <div className="min-h-screen flex bg-[#F7F5FC] dark:bg-[#110D1F] text-[#171526] dark:text-[#F6F4FC]">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-8">
        {showSubHeader && currentPage !== 'home' && (
          <header className="pauzo-hero-gradient text-white px-4 sm:px-8 py-4 shadow-sm no-print">
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={goBack}
                  aria-label={t('back')}
                  className="min-h-[44px] min-w-[44px] rounded-2xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <div className="flex items-center gap-2.5 min-w-0">
                  <BrandLogo variant="mark" size="sm" className="lg:hidden" />
                  <h1 className="text-xl sm:text-2xl font-bold truncate">{pageTitle}</h1>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTo('language')}
                  aria-label="Language"
                  className="lg:hidden min-h-[40px] px-3 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold uppercase cursor-pointer"
                >
                  {settings.language.toUpperCase()}
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={t('settings_theme')}
                  className="lg:hidden min-h-[40px] min-w-[40px] rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                >
                  {settings.theme === 'dark' ? (
                    <Sun className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Moon className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          </header>
        )}

        <main className="flex-1 w-full">{children}</main>
      </div>

      <BottomNavigation />
    </div>
  );
};
