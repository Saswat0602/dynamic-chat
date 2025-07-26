'use client';

import React, { useRef, useEffect, useState } from 'react';
import Image from 'next/image';
import { conversationApi } from '@/api/conversationApi';
import type { Chat, DeliveryStatus } from '@/types/chatDashboardTypes';
import MessageItem from './MessageItem';
import DateHeader from './DateHeader';
import { formatLastSeen, getUserInitials, processMessagesWithDates } from '@/utils/chatHelper';
import UserProfileModal from './UserProfileModal';
import MobileProfileModal from './MobileProfileModal';
import { useUI } from '@/hooks/useUI';
import { useGlobalContext } from '@/context/GlobalContext';
import { useSocket } from '@/context/SocketContext';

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
  showDateHeader?: boolean;
  dateHeaderText?: string;
  deliveryStatus?: DeliveryStatus;
}

interface ChatWindowProps {
  chat: Chat | null;
  isPendingChat?: boolean;
  hideHeader?: boolean;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ chat, isPendingChat, hideHeader }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { isMobile } = useUI();
  const { chatStatuses } = useGlobalContext();
  const { socket, typingUsers } = useSocket();

  useEffect(() => {
    if (!chat || isPendingChat) return;
    setLoading(true);
    setError(null);
    conversationApi.getMessages(chat.id)
      .then((data) => {
        console.log('🔥 RAW MESSAGES FROM API:', data.messages);

        // Process messages with dates like React Native
        const processedMessages = processMessagesWithDates(data.messages || []);
        console.log('✅ PROCESSED MESSAGES WITH DATES:', processedMessages);

        setMessages(processedMessages);
      })
      .catch(() => {
        setError('Failed to load messages');
      })
      .finally(() => setLoading(false));
  }, [chat, isPendingChat]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Cleanup typing timeout on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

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

  const handleSend = async () => {
    if (!input.trim()) return;
    setSending(true);
    
    // Stop typing when sending message
    if (socket && chat && !isPendingChat) {
      setIsTyping(false);
      socket.emit('stopTyping', { conversationId: chat.id });
    }
    
    try {
      let conversationId = chat.id;
      if (isPendingChat && chat.otherUser) {
        const conv = await conversationApi.createOrGetPersonalConversation(chat.otherUser.id);
        conversationId = conv.id;
      }
      await conversationApi.sendMessage(conversationId, input.trim());
      setInput('');
      // Keep focus on input after sending
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } catch (e) {
      alert('Failed to send message');
      console.error(e);
    } finally {
      setSending(false);
    }
  };

  const handleProfileClick = () => {
    setShowProfileModal(true);
  };

  const handleCloseProfile = () => {
    setShowProfileModal(false);
  };

  // Render message with date header (like React Native)
  const renderMessage = (msg: Message, index: number) => {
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
      <React.Fragment key={`${msg.id}-${index}`}>
        {msg.showDateHeader && msg.dateHeaderText && (
          <DateHeader text={msg.dateHeaderText} />
        )}
        <MessageItem
          message={{ ...msg, sender: normalizedSender }}
          isGroup={chat.isGroup}
          chat={chat}
        />
      </React.Fragment>
    );
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {!hideHeader && (
        <div className="flex items-center gap-3 px-6 py-4 border-b shadow-sm relative z-10"
          style={{
            borderColor: 'var(--divider)',
            backgroundColor: 'var(--surface)'
          }}>
          <div className="relative">
            <div
              className="w-10 h-10 rounded-full object-cover cursor-pointer hover:opacity-80 transition-opacity flex items-center justify-center text-sm font-semibold relative z-20"
              onClick={handleProfileClick}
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
            {/* Online indicator for personal chats */}
            {!chat.isGroup && chat.otherUser && chatStatuses?.[String(chat.otherUser.id)]?.isOnline && (
              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
            )}
          </div>
          <div
            className="flex-1 min-w-0 cursor-pointer relative z-20"
            onClick={handleProfileClick}
            style={{ pointerEvents: 'auto' }}
          >
            <div className="font-semibold truncate text-lg pointer-events-none" style={{ color: 'var(--on-surface)' }}>
              {chat.name}
            </div>
            <div className="text-xs capitalize pointer-events-none" style={{ color: 'var(--on-surface-variant)' }}>
              {!chat.isGroup && chat.otherUser ? (
                chatStatuses?.[String(chat.otherUser.id)]?.isOnline ? 'online' :
                (chatStatuses?.[String(chat.otherUser.id)]?.lastSeen ? formatLastSeen(chatStatuses[String(chat.otherUser.id)].lastSeen!) : 'offline')
              ) : (
                chat.status || 'offline'
              )}
            </div>
          </div>
        </div>
      )}

      {/* Messages Container - Fixed height and proper scrolling */}
      <div
        className="flex-1 overflow-y-auto px-4 py-2 flex flex-col"
        style={{
          backgroundColor: 'var(--surface-variant)',
          minHeight: 0,
          maxHeight: '100%'
        }}
      >
        {/* Spacer to push messages to bottom */}
        <div className="flex-1 min-h-0"></div>

        {/* Messages List - Chronological order (oldest to newest) */}
        <div className="space-y-1">
          {!isPendingChat && messages.map((msg, index) => renderMessage(msg, index))}
          
          {/* Typing indicator */}
          {!isPendingChat && chat && typingUsers[chat.id] && typingUsers[chat.id].length > 0 && (
            <div className="flex items-center gap-2 px-4 py-2">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
              <span className="text-sm text-gray-500">typing...</span>
            </div>
          )}
          
          {/* Scroll anchor */}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="p-4 border-t flex items-center gap-2 chat-input-sticky"
        style={{
          borderColor: 'var(--divider)',
          backgroundColor: 'var(--surface)'
        }}>
        <input
          ref={inputRef}
          type="text"
          placeholder="Type a message..."
          className="flex-1 px-4 py-2 rounded-full border focus:outline-none"
          style={{
            backgroundColor: 'var(--input-background)',
            borderColor: 'var(--border)',
            color: 'var(--on-surface)'
          }}
          value={input}
          onChange={e => {
            setInput(e.target.value);
            // Handle typing indicators
            if (!isTyping && socket && chat && !isPendingChat) {
              setIsTyping(true);
              socket.emit('startTyping', { conversationId: chat.id });
            }
            
            // Clear existing timeout
            if (typingTimeoutRef.current) {
              clearTimeout(typingTimeoutRef.current);
            }
            
            // Set new timeout to stop typing
            typingTimeoutRef.current = setTimeout(() => {
              if (socket && chat && !isPendingChat) {
                setIsTyping(false);
                socket.emit('stopTyping', { conversationId: chat.id });
              }
            }, 3000);
          }}
          disabled={sending}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSend();
            }
          }}
          autoFocus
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
