'use client';

import React from 'react';
import Link from 'next/link';
import { MessageCircle, Settings, Phone, Bot, Wifi, WifiOff } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { useSelector } from 'react-redux';
import type { RootState } from '@/redux/store';
import { getUserInitials } from '@/utils/chatHelper';
import { useSocket } from '@/context/SocketContext';
import Image from 'next/image';

const navItems = [
  { href: '/chat', icon: MessageCircle, label: 'Chats' },
  { href: '/call-logs', icon: Phone, label: 'Call Logs' },
  { href: '/settings', icon: Settings, label: 'Settings' },
];

const Sidebar: React.FC<{ mobileOpen: boolean; setMobileOpen: (open: boolean) => void }> = ({ mobileOpen, setMobileOpen }) => {
  const pathname = usePathname();
  const router = useRouter();
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const { isConnected } = useSocket();

  return (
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
        <div className="mb-6 flex items-center justify-center w-12 h-12 rounded-full bg-[var(--primary)] shadow-lg">
          <Image
            src="/logo.png"
            alt="Giggle Logo"
            width={48}
            height={48}
            className="w-12 h-12 rounded-full object-cover"
          />
        </div>
        <nav className="flex flex-col gap-6 flex-1 items-center w-full">
          {navItems.map(({ href, icon: Icon, label }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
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
                <div className="w-full text-center">
                  <span className={`text-xs transition-colors duration-200 ${isActive
                    ? 'text-[var(--primary)] font-medium'
                    : 'text-[var(--on-surface-variant)] opacity-80 group-hover:opacity-100'
                    }`}>
                    {label}
                  </span>
                </div>
              </Link>
            );
          })}
        </nav>
        <div className="flex flex-col gap-3 mt-auto mb-4 items-center">
          {/* Socket Connection Status */}
          <div className="flex items-center justify-center p-2" title={isConnected ? 'Socket Connected' : 'Socket Disconnected'}>
            {isConnected ? (
              <Wifi className="w-5 h-5 text-green-500" />
            ) : (
              <WifiOff className="w-5 h-5 text-red-500" />
            )}
          </div>

          <button
            className="p-3 rounded-full bg-gradient-to-r from-[var(--primary)] to-green-500 text-white shadow-lg hover:from-[var(--primary-variant)] hover:to-green-600 hover:shadow-xl transition-all duration-200 transform hover:scale-105"
            title="Chat with AI"
            onClick={() => { setMobileOpen(false); router.push('/ai-chat'); }}
          >
            <Bot className="w-6 h-6" />
          </button>

          {/* User Profile Picture */}
          <button
            className="p-3 rounded-full hover:bg-[var(--selected)] transition-colors"
            title={currentUser?.name || 'Profile'}
            onClick={() => { setMobileOpen(false); router.push('/profile'); }}
          >
            {currentUser?.profilePicture ? (
              <Image
                src={currentUser.profilePicture}
                alt="Profile"
                width={108}
                height={108}
                className="w-12 h-12 rounded-full object-cover"
              />
            ) : (
              <span className="w-12 h-12 flex items-center justify-center rounded-full bg-[var(--primary)] text-white font-bold text-base">
                {currentUser?.name ? getUserInitials(currentUser.name) : 'U'}
              </span>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
