'use client';

import React, { useRef, useState } from 'react';
import Sidebar from '@/components/common/Sidebar';
import ChatList from '@/components/chat/ChatList';
import ChatWindow from '@/components/chat/ChatWindow';
import { Menu, X } from 'lucide-react';
import type { Chat, UserSummary } from '@/types/chatDashboardTypes';
import { useDebounce } from '@/hooks/useDebounce';
import { conversationApi } from '@/api/conversationApi';

const ChatDashboardScreen = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 200);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Start chat with a user (pending chat, no conversation created yet)
  const handleStartChat = (user: UserSummary) => {
    setSelectedChat({
      id: -1, // Indicates pending chat
      name: user.name,
      avatar: user.profilePicture,
      otherUser: user,
      lastMessage: '',
      time: '',
      unread: 0,
      status: user.isOnline ? 'online' : 'offline',
      type: 'personal',
      isGroup: false,
    });
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    searchInputRef.current?.blur();
  };

  return (
    <div className="flex min-h-screen h-screen bg-[var(--background)] overflow-x-hidden">
      {/* Hamburger for mobile */}
      <button
        className="fixed top-4 left-4 z-50 md:hidden bg-[var(--surface)] p-2 rounded-full shadow-lg"
        onClick={() => setSidebarOpen(true)}
        aria-label="Open sidebar"
      >
        <Menu className="w-6 h-6 text-[var(--primary)]" />
      </button>
      <Sidebar mobileOpen={sidebarOpen} setMobileOpen={setSidebarOpen} />
      <main className="flex flex-1 w-full md:ml-0 min-h-0">
        <section className="w-[350px] border-r border-[var(--divider)] bg-[var(--surface)] hidden md:block h-full">
          <div className="p-4 border-b border-[var(--divider)] relative">
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search chats"
              className="w-full px-3 py-2 rounded-lg bg-[var(--input-background)] border border-[var(--border)] focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                className="absolute right-7 top-1/2 -translate-y-1/2 p-1 text-[var(--on-surface-variant)] hover:text-red-500 focus:outline-none"
                onClick={handleClearSearch}
                tabIndex={-1}
                aria-label="Clear search"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
          <ChatList
            onSelectConversation={setSelectedChat}
            selectedConversationId={selectedChat?.id ?? null}
            searchQuery={debouncedSearch}
            onStartChat={handleStartChat}
          />
        </section>
        <section className="flex-1 bg-[var(--surface-variant)] flex flex-col min-h-0">
          <ChatWindow chat={selectedChat} isPendingChat={selectedChat?.id === -1} />
        </section>
      </main>
    </div>
  );
};

export default ChatDashboardScreen;
