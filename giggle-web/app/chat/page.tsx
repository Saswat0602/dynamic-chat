'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import Sidebar from '@/components/common/Sidebar';
import ChatList from '@/components/chat/ChatList';
import ChatWindow from '@/components/chat/ChatWindow';
import MobileProfileModal from '@/components/chat/MobileProfileModal';
import MobileChatHeader from '@/components/chat/MobileChatHeader';
import { Menu, X, Bot } from 'lucide-react';
import type { Chat, UserSummary } from '@/types/chatDashboardTypes';
import { useDebounce } from '@/hooks/useDebounce';
import NavBar from '@/components/common/NavBar';
import { useUI } from '@/hooks/useUI';
import { useSelector } from 'react-redux';
import type { RootState } from '@/redux/store';
import { useGlobalContext } from '@/context/GlobalContext';

const ChatDashboardScreen = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileProfile, setShowMobileProfile] = useState(false);
  const debouncedSearch = useDebounce(searchQuery, 200);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { isMobile } = useUI();
  const isDesktop = !isMobile;
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const { chatStatuses } = useGlobalContext();

  // Start chat with a user (pending chat, no conversation created yet)
  const handleStartChat = (user: UserSummary): void => {
    const realTimeStatus = chatStatuses?.[String(user.id)];
    setSelectedChat({
      id: -1, // Indicates pending chat
      name: user.name,
      avatar: user.profilePicture,
      otherUser: user,
      lastMessage: '',
      time: '',
      unread: 0,
      status: realTimeStatus?.isOnline ? 'online' : 'offline',
      type: 'personal',
      isGroup: false,
    });
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    searchInputRef.current?.blur();
  };

  const handleMobileProfileClick = () => {
    console.log('🔥 Mobile profile clicked!', selectedChat?.otherUser);
    setShowMobileProfile(true);
  };

  // Render mobile layout
  if (!isDesktop) {
    return (
      <div className="flex flex-col min-h-screen h-screen" style={{ background: 'var(--background)' }}>
        <NavBar profileImageUrl={currentUser?.profilePicture} userName={currentUser?.name} />
        {/* Chat List as main view, ChatWindow as overlay */}
        <div className="flex-1 relative">
          {/* Chat List (hidden when chat is open) */}
          {!selectedChat && (
            <div className="h-full">
              <div className="p-4 border-b relative" style={{ borderColor: 'var(--divider)' }}>
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search chats"
                  className="w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10"
                  style={{
                    backgroundColor: 'var(--input-background)',
                    borderColor: 'var(--border)',
                    color: 'var(--on-surface)'
                  }}
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    className="absolute right-7 top-1/2 -translate-y-1/2 p-1 hover:text-red-500 focus:outline-none"
                    style={{ color: 'var(--on-surface-variant)' }}
                    onClick={handleClearSearch}
                    tabIndex={-1}
                    aria-label="Clear search"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
              <ChatList
                onSelectConversation={(chat: Chat) => setSelectedChat(chat)}
                selectedConversationId={selectedChat ? (selectedChat as Chat).id : null}
                searchQuery={debouncedSearch}
                onStartChat={handleStartChat}
              />
              {/* AI Bot FAB - repositioned to bottom */}
              <div className="fixed bottom-6 right-6 z-50">
                <button
                  className="p-4 rounded-full bg-green-500 text-white shadow-lg hover:bg-green-600 transition-all duration-200 active:scale-95 focus:outline-none"
                  style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.18)' }}
                  onClick={() => window.location.href = '/ai-chat'}
                  aria-label="Chat with AI Bot"
                >
                  <Bot className="w-7 h-7" />
                </button>
              </div>
            </div>
          )}
          {/* Chat Window as full-screen overlay */}
          {selectedChat && (
            <div className="fixed inset-0 z-50 flex flex-col transition-transform duration-300 ease-in-out animate-slide-in"
                 style={{ background: 'var(--background)' }}>
              <MobileChatHeader 
                chat={selectedChat}
                onBackClick={() => setSelectedChat(null)}
                onProfileClick={handleMobileProfileClick}
              />
              <div className="flex-1 min-h-0">
                <ChatWindow chat={selectedChat} isPendingChat={selectedChat?.id === -1} hideHeader />
              </div>
            </div>
          )}
        </div>
        
        {/* Mobile Profile Modal */}
        <MobileProfileModal
          isVisible={showMobileProfile}
          onClose={() => setShowMobileProfile(false)}
          user={selectedChat?.otherUser}
        />
      </div>
    );
  }

  // Render desktop layout
  return (
    <div className="flex min-h-screen h-screen overflow-x-hidden" style={{ background: 'var(--background)' }}>
      {/* Hamburger for mobile */}
      <button
        className="fixed top-4 left-4 z-50 md:hidden p-2 rounded-full shadow-lg"
        style={{ backgroundColor: 'var(--surface)', color: 'var(--primary)' }}
        onClick={() => setSidebarOpen(true)}
        aria-label="Open sidebar"
      >
        <Menu className="w-6 h-6" />
      </button>
      <Sidebar mobileOpen={sidebarOpen} setMobileOpen={setSidebarOpen} />
      <main className="flex flex-1 w-full md:ml-0 min-h-0">
        <section className="w-[350px] border-r hidden md:block h-full"
                 style={{ 
                   borderColor: 'var(--divider)', 
                   backgroundColor: 'var(--surface)' 
                 }}>
          <div className="p-4 border-b relative" style={{ borderColor: 'var(--divider)' }}>
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search chats"
              className="w-full px-3 py-2 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10"
              style={{
                backgroundColor: 'var(--input-background)',
                borderColor: 'var(--border)',
                color: 'var(--on-surface)'
              }}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                className="absolute right-7 top-1/2 -translate-y-1/2 p-1 hover:text-red-500 focus:outline-none"
                style={{ color: 'var(--on-surface-variant)' }}
                onClick={handleClearSearch}
                tabIndex={-1}
                aria-label="Clear search"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
          <ChatList
            onSelectConversation={(chat: Chat) => setSelectedChat(chat)}
            selectedConversationId={selectedChat ? selectedChat.id : null}
            searchQuery={debouncedSearch}
            onStartChat={handleStartChat}
          />
        </section>
        <section className="flex-1 flex flex-col min-h-0" style={{ backgroundColor: 'var(--surface-variant)' }}>
          <ChatWindow chat={selectedChat} isPendingChat={selectedChat?.id === -1} />
        </section>
      </main>
    </div>
  );
};

export default ChatDashboardScreen;
