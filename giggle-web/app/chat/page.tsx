'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/common/Sidebar';
import ChatList from '@/components/chat/ChatList';
import ChatWindow from '@/components/chat/ChatWindow';
import { Menu } from 'lucide-react';
import type { Chat } from '@/types/chatDashboardTypes';

const ChatDashboardScreen = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);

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
        <section className="w-[350px] border-r border-[var(--divider)] bg-[var(--surface)] hidden md:block">
          <ChatList onSelectConversation={setSelectedChat} selectedConversationId={selectedChat?.id ?? null} />
        </section>
        <section className="flex-1 bg-[var(--surface-variant)] flex flex-col">
          <ChatWindow chat={selectedChat} />
        </section>
      </main>
    </div>
  );
};

export default ChatDashboardScreen;
