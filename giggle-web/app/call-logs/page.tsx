'use client';
import React, { useState } from 'react';
import Sidebar from '@/components/common/Sidebar';
import { Menu } from 'lucide-react';
import { CallLogs } from '@/components/call/CallLogs';

const CallLogsPage: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="flex min-h-screen bg-[var(--background)] overflow-x-hidden">
      {/* Hamburger for mobile */}
      <button
        className="fixed top-4 left-4 z-50 md:hidden bg-[var(--surface)] p-2 rounded-full shadow-lg"
        onClick={() => setSidebarOpen(true)}
        aria-label="Open sidebar"
      >
        <Menu className="w-6 h-6 text-[var(--primary)]" />
      </button>
      <Sidebar mobileOpen={sidebarOpen} setMobileOpen={setSidebarOpen} />
      <main className="flex flex-1 w-full md:ml-0">
        <section className="w-[30%] md:max-w-5xl p-4 md:p-6 bg-[var(--surface)] shadow-lg ml-0 mr-auto">
          <h2 className="text-2xl font-bold mb-6">Call Logs</h2>
          <CallLogs />
        </section>
      </main>
    </div>
  );
};

export default CallLogsPage; 