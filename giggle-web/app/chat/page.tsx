'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import Sidebar from '@/components/common/Sidebar';
import ChatList from '@/components/chat/ChatList';
import ChatWindow from '@/components/chat/ChatWindow';
import MobileProfileModal from '@/components/chat/MobileProfileModal';
import { Menu, X, Plus, Bot } from 'lucide-react';
import type { Chat, UserSummary } from '@/types/chatDashboardTypes';
import { useDebounce } from '@/hooks/useDebounce';
import NavBar from '@/components/common/NavBar';
import useMediaQuery from '@/hooks/useMediaQuery';
import { formatLastSeen } from '@/utils/chatHelper';

const ChatDashboardScreen = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileProfile, setShowMobileProfile] = useState(false);
  const debouncedSearch = useDebounce(searchQuery, 200);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const isDesktop = useMediaQuery('(min-width: 768px)');

  // Start chat with a user (pending chat, no conversation created yet)
  const handleStartChat = (user: UserSummary): void => {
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

  const handleMobileProfileClick = () => {
    console.log('🔥 Mobile profile clicked!', selectedChat?.otherUser);
    setShowMobileProfile(true);
  };

  // Render mobile layout
  if (!isDesktop) {
    return (
      <div className="flex flex-col min-h-screen h-screen" style={{ background: 'var(--background)' }}>
        <NavBar profileImageUrl={undefined} />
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
              {/* AI Bot FAB above the + FAB */}
              <div className="fixed bottom-24 right-6 flex flex-col items-end z-50 gap-4">
                <button
                  className="p-4 rounded-full bg-green-500 text-white shadow-lg hover:bg-green-600 transition-all duration-200 active:scale-95 focus:outline-none"
                  style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.18)' }}
                  onClick={() => window.location.href = '/ai-chat'}
                  aria-label="Chat with AI Bot"
                >
                  <Bot className="w-7 h-7" />
                </button>
                <button
                  className="p-4 rounded-full text-white shadow-lg transition-all duration-200 active:scale-95 focus:outline-none"
                  style={{ 
                    backgroundColor: 'var(--primary)',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.18)' 
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--primary-variant)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--primary)';
                  }}
                  onClick={() => {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    setTimeout(() => searchInputRef.current?.focus(), 300);
                  }}
                  aria-label="Start new chat"
                >
                  <Plus className="w-7 h-7" />
                </button>
              </div>
            </div>
          )}
          {/* Chat Window as full-screen overlay */}
          {selectedChat && (
            <div className="fixed inset-0 z-50 flex flex-col transition-transform duration-300 ease-in-out animate-slide-in"
                 style={{ background: 'var(--background)' }}>
              {/* Single Mobile Chat Header with Back, Avatar, Name */}
              <div className="flex items-center gap-3 px-4 py-4 border-b shadow-sm"
                   style={{ 
                     borderColor: 'var(--divider)', 
                     backgroundColor: 'var(--surface)' 
                   }}>
                <button
                  className="mr-2 p-2 rounded-full"
                  style={{ 
                    backgroundColor: 'transparent',
                    color: 'var(--on-surface)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--selected)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                  onClick={() => setSelectedChat(null)}
                  aria-label="Back to chat list"
                >
                  <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-arrow-left"><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></svg>
                </button>
                
                {/* Clickable avatar */}
                <Image
                  src={selectedChat.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(selectedChat.name || 'User')}
                  alt={selectedChat.name}
                  width={36}
                  height={36}
                  className="w-9 h-9 rounded-full object-cover mr-2 cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => {
                    console.log('📷 Mobile avatar clicked!');
                    handleMobileProfileClick();
                  }}
                />
                
                {/* Clickable name */}
                <div 
                  className="flex-1 min-w-0 cursor-pointer hover:opacity-80 transition-opacity" 
                  onClick={(e) => {
                    console.log('📝 Mobile name area clicked!', e);
                    handleMobileProfileClick();
                  }}
                >
                  <div className="font-semibold text-lg truncate" style={{ color: 'var(--on-surface)' }}>
                    {selectedChat.name}
                  </div>
                  <div className="text-xs truncate" style={{ color: 'var(--on-surface-variant)' }}>
                    {selectedChat.otherUser?.isOnline 
                      ? 'Online' 
                      : selectedChat.otherUser?.lastSeen 
                        ? formatLastSeen(selectedChat.otherUser.lastSeen)
                        : 'Last seen recently'
                    }
                  </div>
                </div>
              </div>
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
