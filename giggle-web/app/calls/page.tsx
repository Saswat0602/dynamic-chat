'use client';

import React from 'react';
import Sidebar from '@/components/common/Sidebar';
import { CallLogs } from '@/components/call/CallLogs';

const CallLogsPage = () => {
  return (
    <div className="flex min-h-screen h-screen overflow-x-hidden" style={{ background: 'var(--background)' }}>
      <Sidebar mobileOpen={false} setMobileOpen={() => {}} />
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
