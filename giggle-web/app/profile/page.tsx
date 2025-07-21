'use client';

import React from 'react';
import Sidebar from '@/components/common/Sidebar';
import ProfileView from '@/components/profile/ProfileView';
import { Menu } from 'lucide-react';
import { useState } from 'react';

const ProfilePage = () => {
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
        <ProfileView />
      </main>
    </div>
  );
};

export default ProfilePage;
