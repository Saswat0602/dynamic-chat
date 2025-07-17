'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { User, MessageCircle, Settings, Plus, Phone, Bot, Menu } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';

const navItems = [
  { href: '/chat', icon: MessageCircle, label: 'Chats' },
  { href: '/call-logs', icon: Phone, label: 'Call Logs' },
  { href: '/profile', icon: User, label: 'Profile' },
  { href: '/settings', icon: Settings, label: 'Settings' },
];

const Sidebar: React.FC<{ mobileOpen: boolean; setMobileOpen: (open: boolean) => void }> = ({ mobileOpen, setMobileOpen }) => {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  // Sidebar overlay for mobile
  return (
    <>
      {/* Overlay for mobile */}
      <div
        className={`fixed inset-0 bg-black bg-opacity-40 z-40 transition-opacity duration-300 md:hidden ${mobileOpen ? 'block' : 'hidden'}`}
        onClick={() => setMobileOpen(false)}
        aria-label="Close sidebar overlay"
      />
      <aside
        className={`h-screen bg-[var(--surface)] border-r border-[var(--divider)] flex flex-col transition-all duration-300 z-50
          fixed md:static top-0 left-0
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
          md:translate-x-0
          w-64 md:w-20 lg:w-24
          shadow-lg md:shadow-none
        `}
        style={{ maxWidth: '100vw' }}
      >
        <div className="flex flex-col items-center py-4 gap-4 flex-1">
          {/* Logo or App Icon */}
          <div className="mb-6 flex items-center justify-center w-12 h-12 rounded-full bg-[var(--primary)] shadow-lg">
            <span className="text-white text-2xl font-bold">G</span>
          </div>
          {/* Navigation Icons */}
          <nav className="flex flex-col gap-6 flex-1 items-center w-full">
            {navItems.map(({ href, icon: Icon, label }) => {
              const isActive = pathname === href;
              return (
                <Link key={href} href={href} legacyBehavior>
                  <a
                    className="flex flex-col items-center group p-2 transition-all duration-200 w-full"
                    title={label}
                    onClick={() => setMobileOpen(false)}
                  >
                    <div className="w-8 h-8 flex items-center justify-center mb-1">
                      <Icon
                        className={`w-7 h-7 transition-all duration-200 ${isActive
                          ? 'text-[var(--primary)] drop-shadow-[0_0_8px_var(--primary)]'
                          : 'text-[var(--on-surface-variant)] group-hover:text-[var(--on-surface)]'
                          }`}
                      />
                    </div>
                    {!collapsed && (
                      <div className="w-full text-center">
                        <span className={`text-xs transition-colors duration-200 ${isActive
                          ? 'text-[var(--primary)] font-medium'
                          : 'text-[var(--on-surface-variant)] opacity-80 group-hover:opacity-100'
                          }`}>
                          {label}
                        </span>
                      </div>
                    )}
                  </a>
                </Link>
              );
            })}
          </nav>
          {/* Action Buttons */}
          <div className="flex flex-col gap-3 mt-auto mb-4 items-center">
            <button
              className="p-3 rounded-full bg-[var(--primary)] text-white shadow-lg hover:bg-[var(--primary-variant)] hover:shadow-xl transition-all duration-200 transform hover:scale-105"
              title="New Chat"
            >
              <Plus className="w-6 h-6" />
            </button>
            <button
              className="p-3 rounded-full bg-gradient-to-r from-[var(--primary)] to-green-500 text-white shadow-lg hover:from-[var(--primary-variant)] hover:to-green-600 hover:shadow-xl transition-all duration-200 transform hover:scale-105"
              title="Chat with AI"
              onClick={() => { setMobileOpen(false); router.push('/ai-chat'); }}
            >
              <Bot className="w-6 h-6" />
            </button>
          </div>
          {/* Collapse Button (desktop only) */}
          <button
            className="hidden md:block p-2 text-[var(--on-surface-variant)] hover:bg-[var(--selected)] rounded-lg transition-colors duration-200"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? 'Expand' : 'Collapse'}
          >
            <span className="text-lg font-bold">{collapsed ? '»' : '«'}</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
