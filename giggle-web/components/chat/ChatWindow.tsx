'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import { useSelector } from 'react-redux';
import type { RootState } from '@/redux/store';
import type { Chat, DeliveryStatus } from '@/types/chatDashboardTypes';
import MessageItem from './MessageItem';
import DateHeader from './DateHeader';
import { formatLastSeen, getUserInitials } from '@/utils/chatHelper';
import UserProfileModal from './UserProfileModal';
import MobileProfileModal from './MobileProfileModal';
import { useUI } from '@/hooks/useUI';
import { useGlobalContext } from '@/context/GlobalContext';
import { useSocket } from '@/context/SocketContext';
import { useChatManager, type Message } from '@/hooks/useChatManager';

interface ChatState {
  messages: Message[];
  hasMore?: boolean;
  nextCursor?: number;
  initialLoading?: boolean;
  loadingMore?: boolean;
  error?: string;
}

interface ChatWindowProps {
  chat: Chat | null;
  isPendingChat?: boolean;
  hideHeader?: boolean;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ chat, isPendingChat, hideHeader }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const currentUser = useSelector((state: RootState) => state.auth.user);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { isMobile } = useUI();
  const { chatStatuses } = useGlobalContext();
  const { socket, typingUsers } = useSocket();

  // Chat state management
  const [chatState, setChatState] = useState<ChatState>({
    messages: [],
    initialLoading: true,
    hasMore: false,
    nextCursor: undefined,
    error: undefined
  });

  // Update state handler for useChatManager
  const handleStateUpdate = useCallback((updates: Partial<ChatState>) => {
    setChatState(prev => ({ ...prev, ...updates }));
  }, []);

  // Initialize chat manager
  const chatManager = useChatManager({
    socket,
    conversationId: chat?.id || 0,
    currentUserId: currentUser?.id || 0,
    onStateUpdate: handleStateUpdate
  });

  console.log('[ChatWindow] Chat manager initialized:', { 
    chatId: chat?.id, 
    currentUserId: currentUser?.id, 
    socketConnected: socket?.connected,
    messageCount: chatState.messages.length 
  });

  // Process messages with date headers when they change
  const processedMessages = React.useMemo(() => {
    if (!chatManager || isPendingChat) return [];
    return chatManager.getProcessedMessages(chatState.messages);
  }, [chatState.messages, chatManager, isPendingChat]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [processedMessages]);

  // Process message statuses when messages are visible
  useEffect(() => {
    if (chatManager && !isPendingChat && processedMessages.length > 0) {
      // Small delay to ensure messages are rendered
      const timer = setTimeout(() => {
        chatManager.processMessageStatuses();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [chatManager, processedMessages, isPendingChat]);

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

  if (!isPendingChat && chatState.initialLoading) {
    return <div className="flex flex-1 items-center justify-center text-sm">Loading messages...</div>;
  }

  if (!isPendingChat && chatState.error) {
    return <div className="flex flex-1 items-center justify-center text-red-500 text-sm">{chatState.error}</div>;
  }

  const handleSend = async () => {
    if (!input.trim() || sending) return;
    
    console.log('[ChatWindow] Sending message:', { 
      content: input.trim(), 
      isPendingChat, 
      chatId: chat?.id,
      chatManager: !!chatManager 
    });
    
    setSending(true);

    // Stop typing when sending message
    if (socket && chat && !isPendingChat && isTyping) {
      setIsTyping(false);
      socket.emit('stopTyping', { conversationId: chat.id });
    }

    try {
      if (isPendingChat) {
        console.log('[ChatWindow] Handling pending chat creation');
        // Handle pending chat creation (existing logic)
        let conversationId = chat.id;
        if (chat.otherUser) {
          const conversationApi = await import('@/api/conversationApi');
          const conv = await conversationApi.conversationApi.createOrGetPersonalConversation(chat.otherUser.id);
          conversationId = conv.id;
        }
        await import('@/api/conversationApi').then(api => 
          api.conversationApi.sendMessage(conversationId, input.trim())
        );
      } else {
        console.log('[ChatWindow] Using chat manager to send message');
        // Use chat manager for real-time sending
        const success = await chatManager?.sendMessage(input.trim());
        console.log('[ChatWindow] Message send result:', success);
      }
      
      setInput('');
      // Keep focus on input after sending
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } catch (e) {
      console.error('[ChatWindow] Failed to send message:', e);
      alert('Failed to send message');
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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    
    // Handle typing indicators for real conversations
    if (!isPendingChat && socket && chat) {
      if (!isTyping && e.target.value.trim()) {
        setIsTyping(true);
        socket.emit('startTyping', { conversationId: chat.id });
      }

      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Set new timeout to stop typing
      typingTimeoutRef.current = setTimeout(() => {
        if (isTyping) {
          setIsTyping(false);
          socket.emit('stopTyping', { conversationId: chat.id });
        }
      }, 3000);
    }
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
          {!isPendingChat && processedMessages.map((msg, index) => renderMessage(msg, index))}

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
          onChange={handleInputChange}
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
