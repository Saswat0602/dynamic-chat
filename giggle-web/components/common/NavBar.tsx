"use client";
import React from "react";
import { MessageCircle, Sun, Moon } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { getUserInitials } from '@/utils/chatHelper';

export default function NavBar({ profileImageUrl, userName }: { profileImageUrl?: string; userName?: string }) {
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();

  return (
    <nav
      className="w-full flex items-center justify-between px-6 py-4 shadow sticky top-0 z-50 transition-colors duration-300"
      style={{
        backgroundColor: 'var(--surface)',
        color: 'var(--on-surface)',
        borderBottom: '1px solid var(--border)'
      }}
    >
      <div className="flex items-center gap-2">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center"
          style={{
            background: `linear-gradient(135deg, var(--primary), var(--secondary))`,
          }}
        >
          <MessageCircle className="w-5 h-5 text-white" />
        </div>
        <span className="text-xl font-bold">Giggle</span>
      </div>
      <div className="flex items-center gap-4">
        <button
          onClick={toggleTheme}
          className="ml-4 p-2 rounded-full hover:bg-opacity-10 transition-all"
          style={{
            backgroundColor: 'var(--surface-variant)',
            color: 'var(--on-surface)'
          }}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
        <button
          className="ml-2 p-1 rounded-full hover:bg-[var(--selected)] transition-colors"
          aria-label="Profile"
          onClick={() => router.push('/profile')}
        >
          {profileImageUrl ? (
            <Image src={profileImageUrl} alt="Profile" width={32} height={32} className="w-8 h-8 rounded-full object-cover" />
          ) : (
            <span className="w-8 h-8 flex items-center justify-center rounded-full bg-[var(--primary)] text-white font-bold text-sm">
              {userName ? getUserInitials(userName) : 'U'}
            </span>
          )}
        </button>
      </div>
    </nav>
  );
}
