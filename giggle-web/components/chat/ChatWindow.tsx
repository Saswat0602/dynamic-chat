'use client';

import React, { useRef, useEffect, useState } from 'react';
import Image from 'next/image';
import { conversationApi } from '@/api/conversationApi';
import type { Chat } from '@/types/chatDashboardTypes';
import MessageItem from './MessageItem';
import { formatLastSeen, getUserInitials } from '@/utils/chatHelper';
import UserProfileModal from './UserProfileModal';
import MobileProfileModal from './MobileProfileModal';

interface Message {
  id: number | string;
  content?: string;
  text?: string;
  sender?: {
    id?: number | string;
    name?: string;
    username?: string;
    profilePicture?: string;
  };
  senderId?: number | string;
  mine?: boolean;
  createdAt?: string;
  time?: string;
}

interface ChatWindowProps {
  chat: Chat | null;
  isPendingChat?: boolean;
  hideHeader?: boolean;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ chat, isPendingChat, hideHeader }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  console.log('ChatWindow render - chat:', chat, 'showProfileModal:', showProfileModal, 'isMobile:', isMobile);

  // Check for mobile view
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth <= 768;
      console.log('checkMobile - window.innerWidth:', window.innerWidth, 'isMobile:', mobile);
      setIsMobile(mobile);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (!chat || isPendingChat) return;
    setLoading(true);
    setError(null);
    conversationApi.getMessages(chat.id)
      .then((data) => {
        setMessages(data.messages || []);
      })
      .catch(() => {
        setError('Failed to load messages');
      })
      .finally(() => setLoading(false));
  }, [chat, isPendingChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!chat) {
    return (
      <div className="flex flex-1 items-center justify-center text-[var(--on-surface-variant)] text-lg">
        Select a chat to start messaging
      </div>
    );
  }

  if (!isPendingChat && loading) {
    return <div className="flex flex-1 items-center justify-center text-sm">Loading messages...</div>;
  }

  if (!isPendingChat && error) {
    return <div className="flex flex-1 items-center justify-center text-red-500 text-sm">{error}</div>;
  }

  const getSenderName = (msg: Message) => {
    if (!chat.isGroup) return null;
    return msg.sender?.name || msg.sender?.username || 'User';
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    setSending(true);
    try {
      let conversationId = chat.id;
      if (isPendingChat && chat.otherUser) {
        const conv = await conversationApi.createOrGetPersonalConversation(chat.otherUser.id);
        conversationId = conv.id;
      }
      await conversationApi.sendMessage(conversationId, input.trim());
      setInput('');
    } catch (e) {
      alert('Failed to send message');
      console.error(e);
    } finally {
      setSending(false);
    }
  };

  const handleProfileClick = () => {
    console.log('🔥 Profile clicked!');
    console.log('Current state - isMobile:', isMobile, 'showProfileModal:', showProfileModal);
    console.log('Chat data:', chat);
    console.log('Chat otherUser:', chat?.otherUser);
    setShowProfileModal(true);
    console.log('✅ setShowProfileModal(true) called');
  };

  const handleCloseProfile = () => {
    console.log('❌ Closing profile modal');
    setShowProfileModal(false);
  };

  console.log('🎯 About to render - showProfileModal:', showProfileModal, 'isMobile:', isMobile);

  return (
    <div className="flex flex-col h-full min-h-0">
      {!hideHeader && (
        <div className="flex items-center gap-3 px-6 py-4 border-b shadow-sm relative z-10"
          style={{
            borderColor: 'var(--divider)',
            backgroundColor: 'var(--surface)'
          }}>
          {/* Test button for debugging */}
          <button 
            onClick={() => {
              console.log('🧪 Test button clicked!');
              handleProfileClick();
            }}
            className="absolute top-2 right-2 bg-red-500 text-white px-2 py-1 text-xs rounded z-50"
          >
            TEST
          </button>
          
          <div
            className="w-10 h-10 rounded-full object-cover cursor-pointer hover:opacity-80 transition-opacity flex items-center justify-center text-sm font-semibold relative z-20"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('📷 Avatar clicked!', e);
              handleProfileClick();
            }}
            onTouchStart={(e) => {
              console.log('📱 Avatar touched!', e);
            }}
            style={{
              backgroundColor: chat.avatar ? 'transparent' : 'var(--primary)',
              color: chat.avatar ? 'transparent' : 'var(--on-primary)',
              pointerEvents: 'auto'
            }}
          >
            {chat.avatar ? (
              <Image
                src={chat.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(chat.name || 'User')}
                alt={chat.name}
                width={40}
                height={40}
                className="w-10 h-10 rounded-full object-cover pointer-events-none"
              />
            ) : (
              getUserInitials(chat.name || 'User')
            )}
          </div>
          <div 
            className="flex-1 min-w-0 cursor-pointer relative z-20" 
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('📝 Name area clicked!', e);
              handleProfileClick();
            }}
            onTouchStart={(e) => {
              console.log('📱 Name area touched!', e);
            }}
            style={{ pointerEvents: 'auto' }}
          >
            <div className="font-semibold truncate text-lg pointer-events-none" style={{ color: 'var(--on-surface)' }}>
              {chat.name}
            </div>
            <div className="text-xs capitalize pointer-events-none" style={{ color: 'var(--on-surface-variant)' }}>
              {chat.otherUser?.isOnline ? 'online' :
                (chat.otherUser?.lastSeen ? formatLastSeen(chat.otherUser.lastSeen) : chat.status)}
            </div>
          </div>
        </div>
      )}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3"
        style={{ backgroundColor: 'var(--surface-variant)' }}>
        {!isPendingChat && messages.map((msg) => {
          let normalizedSender = undefined;
          if (msg.sender && typeof msg.sender === 'object') {
            normalizedSender = {
              id: typeof msg.sender.id === 'number' ? msg.sender.id : (typeof msg.sender.id === 'string' ? parseInt(msg.sender.id, 10) || 0 : 0),
              name: msg.sender.name || '',
              username: msg.sender.username || '',
              phoneNumber: 'phoneNumber' in msg.sender && typeof msg.sender.phoneNumber === 'string' ? msg.sender.phoneNumber : '',
              profilePicture: msg.sender.profilePicture || '',
              isOnline: 'isOnline' in msg.sender && typeof msg.sender.isOnline === 'boolean' ? msg.sender.isOnline : false,
            };
          }
          return (
            <MessageItem
              key={msg.id}
              message={{ ...msg, sender: normalizedSender }}
              isGroup={chat.isGroup}
              chat={chat}
            />
          );
        })}
        <div ref={messagesEndRef} />
      </div>
      <div className="p-4 border-t flex items-center gap-2 chat-input-sticky"
        style={{
          borderColor: 'var(--divider)',
          backgroundColor: 'var(--surface)'
        }}>
        <input
          type="text"
          placeholder="Type a message..."
          className="flex-1 px-4 py-2 rounded-full border focus:outline-none"
          style={{
            backgroundColor: 'var(--input-background)',
            borderColor: 'var(--border)',
            color: 'var(--on-surface)'
          }}
          value={input}
          onChange={e => setInput(e.target.value)}
          disabled={sending}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleSend(); } }}
        />
        <button
          className="px-4 py-2 rounded-full font-semibold shadow transition-colors disabled:opacity-50"
          style={{
            backgroundColor: 'var(--primary)',
            color: 'var(--on-primary)'
          }}
          onClick={handleSend}
          disabled={sending || !input.trim()}
        >
          Send
        </button>
      </div>

      {(() => {
        console.log('🚀 Rendering modals - isMobile:', isMobile, 'showProfileModal:', showProfileModal);
        return null;
      })()}
      
      {isMobile ? (
        <MobileProfileModal
          isVisible={showProfileModal}
          onClose={handleCloseProfile}
          user={chat?.otherUser}
        />
      ) : (
        <UserProfileModal
          isVisible={showProfileModal}
          onClose={handleCloseProfile}
          user={chat?.otherUser}
        />
      )}
    </div>
  );
};

export default ChatWindow;
