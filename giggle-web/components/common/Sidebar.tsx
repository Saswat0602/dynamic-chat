'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { User, MessageCircle, Settings, Plus, Phone, Bot } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';

const navItems = [
  { href: '/chat', icon: MessageCircle, label: 'Chats' },
  { href: '/call-logs', icon: Phone, label: 'Call Logs' },
  { href: '/profile', icon: User, label: 'Profile' },
  { href: '/settings', icon: Settings, label: 'Settings' },
];

const Sidebar: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  return (
    <aside
      className={`h-screen bg-[var(--surface)] border-r border-[var(--divider)] flex flex-col transition-all duration-300 ${collapsed ? 'w-12' : 'w-16 md:w-20 lg:w-24'} fixed md:static z-30`}
      style={{ minWidth: collapsed ? 48 : 64 }}
    >
      <div className="flex flex-col items-center py-4 gap-4 flex-1">
        {/* Logo or App Icon */}
        <div className="mb-6 flex items-center justify-center w-12 h-12 rounded-full bg-[var(--primary)]">
          <span className="text-white text-2xl font-bold">G</span>
        </div>
        {/* Navigation Icons */}
        <nav className="flex flex-col gap-6 flex-1 items-center">
          {navItems.map(({ href, icon: Icon, label }) => (
            <Link key={href} href={href} legacyBehavior>
              <a
                className={`flex flex-col items-center group p-2 rounded-lg transition-all duration-200 hover:bg-[var(--selected)] ${pathname === href ? 'bg-[var(--selected)]' : ''}`}
                title={label}
              >
                <Icon className="w-7 h-7 mb-1" />
                {!collapsed && <span className="text-xs opacity-80">{label}</span>}
              </a>
            </Link>
          ))}
        </nav>
        {/* New Chat and Chat with AI Buttons */}
        <div className="flex flex-col gap-3 mt-auto mb-4 items-center">
          <button
            className="p-3 rounded-full bg-[var(--primary)] text-white shadow-lg hover:bg-[var(--primary-variant)] transition-colors duration-200"
            title="New Chat"
          >
            <Plus className="w-6 h-6" />
          </button>
          <button
            className="p-3 rounded-full bg-[var(--primary)] text-white shadow-lg hover:bg-green-500 transition-colors duration-200"
            title="Chat with AI"
            onClick={() => router.push('/ai-chat')}
          >
            <Bot className="w-6 h-6" />
          </button>
        </div>
        {/* Collapse Button (mobile only) */}
        <button
          className="md:hidden p-2 text-[var(--on-surface-variant)] hover:bg-[var(--selected)] rounded-lg"
          onClick={() => setCollapsed((v) => !v)}
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          <span className="text-lg">{collapsed ? '»' : '«'}</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar; 