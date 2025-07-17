'use client';
import React from 'react';
import Sidebar from '@/components/common/Sidebar';
import { Phone, PhoneIncoming, PhoneOutgoing, PhoneMissed, Menu } from 'lucide-react';
import { useState } from 'react';

const dummyCalls = [
  {
    id: 1,
    name: 'Alice',
    avatar: 'https://ui-avatars.com/api/?name=Alice',
    type: 'incoming',
    time: 'Today, 10:30 AM',
  },
  {
    id: 2,
    name: 'Bob',
    avatar: 'https://ui-avatars.com/api/?name=Bob',
    type: 'outgoing',
    time: 'Yesterday, 8:15 PM',
  },
  {
    id: 3,
    name: 'Charlie',
    avatar: 'https://ui-avatars.com/api/?name=Charlie',
    type: 'missed',
    time: 'Yesterday, 6:00 PM',
  },
];

const typeIcon = {
  incoming: <PhoneIncoming className="w-5 h-5 text-green-500" />,
  outgoing: <PhoneOutgoing className="w-5 h-5 text-blue-500" />,
  missed: <PhoneMissed className="w-5 h-5 text-red-500" />,
};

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
        <section className="w-full max-w-xl p-8 bg-[var(--surface)] rounded-2xl shadow-lg">
          <h2 className="text-2xl font-bold mb-6">Call Logs</h2>
          <div className="flex flex-col gap-4">
            {dummyCalls.map((call) => (
              <div
                key={call.id}
                className="flex items-center gap-4 p-4 rounded-xl hover:bg-[var(--selected)] transition-colors border border-[var(--divider)] shadow-sm"
              >
                <img
                  src={call.avatar}
                  alt={call.name}
                  className="w-12 h-12 rounded-full object-cover"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold truncate">{call.name}</span>
                    {typeIcon[call.type as keyof typeof typeIcon]}
                  </div>
                  <div className="text-xs text-[var(--on-surface-variant)] mt-1">{call.time}</div>
                </div>
                <button
                  className="p-2 rounded-full bg-[var(--primary)] text-white hover:bg-[var(--primary-variant)] transition-colors"
                  title="Call"
                >
                  <Phone className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default CallLogsPage; 