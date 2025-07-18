'use client';
import React, { useState } from 'react';
import Sidebar from '@/components/common/Sidebar';
import { useTheme } from '@/context/ThemeContext';
import { Moon, Sun, Bell, Globe2 } from 'lucide-react';

const SettingsPage: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      <Sidebar mobileOpen={sidebarOpen} setMobileOpen={setSidebarOpen} />
      <main className="flex flex-1 items-center justify-center">
        <section className="w-full max-w-lg bg-[var(--surface)] rounded-2xl shadow-lg p-8 mt-12">
          <h2 className="text-3xl font-bold mb-8 text-center">Settings</h2>
          <div className="flex flex-col gap-8">
            {/* Theme Toggle */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Sun className="w-6 h-6 text-yellow-400" />
                <span className="font-semibold text-lg">Theme</span>
              </div>
              <button
                className={`w-16 h-8 flex items-center rounded-full p-1 transition-colors duration-300 ${theme === 'dark' ? 'bg-[var(--primary)]' : 'bg-[var(--divider)]'}`}
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                aria-label="Toggle dark mode"
              >
                <span
                  className={`w-6 h-6 bg-white rounded-full shadow-md flex items-center justify-center transition-transform duration-300 ${theme === 'dark' ? 'translate-x-8' : ''}`}
                  style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.10)' }}
                >
                  {theme === 'dark' ? <Moon className="w-4 h-4 text-[var(--primary)]" /> : <Sun className="w-4 h-4 text-yellow-400" />}
                </span>
              </button>
            </div>
            {/* Notifications Toggle Placeholder */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Bell className="w-6 h-6 text-[var(--primary)]" />
                <span className="font-semibold text-lg">Notifications</span>
              </div>
              <span className="text-[var(--on-surface-variant)] italic">Coming soon</span>
            </div>
            {/* Language Select Placeholder */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Globe2 className="w-6 h-6 text-[var(--primary)]" />
                <span className="font-semibold text-lg">Language</span>
              </div>
              <span className="text-[var(--on-surface-variant)] italic">Coming soon</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default SettingsPage; 