'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import { useSelector } from 'react-redux';
import type { RootState } from '@/redux/store';
import type { Chat } from '@/types/chatDashboardTypes';
import type { Message, ChatState } from '@/types/chatScreenTypes';
import MessageItem from './MessageItem';
import DateHeader from './DateHeader';
import { formatLastSeen, getUserInitials, processMessagesWithDates } from '@/utils/chatHelper';
import UserProfileModal from './UserProfileModal';
import MobileProfileModal from './MobileProfileModal';
import { useUI } from '@/hooks/useUI';
import { useGlobalContext } from '@/context/GlobalContext';
import { useSocket } from '@/context/SocketContext';
import { useChatManager } from '@/hooks/useChatManager';
import DebugPanel from './DebugPanel';
import TypingIndicator from './TypingIndicator';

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
  const [showDebugPanel, setShowDebugPanel] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { isMobile } = useUI();
  const { chatStatuses, setChatStatuses } = useGlobalContext();
  const { socket, isConnected, typingUsers } = useSocket();

  // Chat state management
  const [chatState, setChatState] = useState<ChatState>({
    messages: [],
    initialLoading: true,
    hasMore: false,
    nextCursor: undefined,
    error: null
  });

  const handleStateUpdate = useCallback((updates: Partial<ChatState>) => {
    console.log('🔄 [ChatWindow] State update:', updates);
    setChatState(prev => ({ ...prev, ...updates }));
  }, []);

  // Only initialize chatManager if we have valid parameters
  const shouldInitializeChatManager = socket && chat?.id && currentUser?.id && !isPendingChat;
  
  const chatManager = useChatManager({
    socket,
    conversationId: shouldInitializeChatManager ? chat.id : 0,
    currentUserId: shouldInitializeChatManager ? currentUser.id : 0,
    onStateUpdate: handleStateUpdate
  });

  // Debug logging for chat manager setup
  console.log('🔧 [ChatWindow] Chat manager setup:', {
    socketExists: !!socket,
    socketConnected: socket?.connected,
    socketId: socket?.id,
    conversationId: chat?.id,
    currentUserId: currentUser?.id,
    chatManagerExists: !!chatManager,
    isPendingChat,
    shouldInitializeChatManager
  });



  const processedMessages = React.useMemo(() => {
    if (!chatManager || isPendingChat) return [];
    return processMessagesWithDates(chatState.messages);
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

  // Reset unread count when conversation is selected
  useEffect(() => {
    if (chat && chat.id && !isPendingChat) {
      // Reset unread count for this conversation
      setChatStatuses(prev => ({
        ...prev,
        [chat.id]: {
          ...prev[chat.id],
          unread: 0
        }
      }));
    }
  }, [chat?.id, isPendingChat, setChatStatuses]);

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

    console.log('📤 [ChatWindow] Starting to send message:', {
      content: input.trim(),
      conversationId: chat?.id,
      isPendingChat,
      socketConnected: socket?.connected,
      socketId: socket?.id
    });

    setSending(true);

    // Stop typing when sending message
    if (socket && chat && !isPendingChat && isTyping) {
      setIsTyping(false);
      socket.emit('stopTyping', { conversationId: chat.id });
    }

    try {
      if (isPendingChat) {
        console.log('📤 [ChatWindow] Sending pending chat message');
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
        console.log('📤 [ChatWindow] Sending message via chatManager');
        if (!chatManager) {
          throw new Error('ChatManager is not initialized');
        }
        const success = await chatManager.sendMessage(input.trim());
        if (!success) {
          throw new Error('ChatManager returned false - message send failed');
        }
      }

      console.log('📤 [ChatWindow] Message sent successfully');
      setInput('');
      // Keep focus on input after sending
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } catch (e) {
      console.error('[ChatWindow] Failed to send message:', e);
      console.error('[ChatWindow] Error details:', {
        message: e instanceof Error ? e.message : 'Unknown error',
        stack: e instanceof Error ? e.stack : undefined,
        conversationId: chat?.id,
        isPendingChat,
        socketConnected: socket?.connected,
        socketId: socket?.id,
        chatManagerExists: !!chatManager
      });
      
      // Show more specific error message
      let errorMessage = 'Failed to send message';
      if (e instanceof Error) {
        if (e.message.includes('network') || e.message.includes('fetch')) {
          errorMessage = 'Network error - please check your connection';
        } else if (e.message.includes('socket') || e.message.includes('connection')) {
          errorMessage = 'Connection lost - trying to reconnect...';
        } else {
          errorMessage = `Error: ${e.message}`;
        }
      }
      alert(errorMessage);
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
        className="flex-1 overflow-y-auto flex flex-col custom-scrollbar"
        style={{
          backgroundColor: 'var(--surface-variant)',
          minHeight: 0,
          maxHeight: '100%',
          scrollbarWidth: 'none', /* Firefox */
          msOverflowStyle: 'none' /* IE and Edge */
        }}
      >
        {/* Spacer to push messages to bottom */}
        <div className="flex-1 min-h-0"></div>

        {/* Messages List - Chronological order (oldest to newest) */}
        <div className="px-3 py-1 space-y-1">
          {!isPendingChat && processedMessages.map((msg, index) => renderMessage(msg, index))}

          {/* Typing indicator */}
          {!isPendingChat && chat && typingUsers[chat.id] && typingUsers[chat.id].length > 0 && (
            <div className="flex items-center gap-2 px-4 py-2">
              <div className="flex items-center gap-1 px-3 py-2 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
                <span className="text-sm text-gray-500 ml-2">typing...</span>
              </div>
            </div>
          )}

          {/* Scroll anchor */}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="p-3 border-t flex items-center gap-3 chat-input-sticky"
        style={{
          borderColor: 'var(--divider)',
          backgroundColor: 'var(--surface)'
        }}>
        {/* Connection Status Indicator */}
        <div className="flex items-center gap-1 text-xs" style={{ color: 'var(--on-surface-variant)' }}>
          <div 
            className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}
            title={isConnected ? 'Connected' : 'Disconnected'}
          ></div>
          <span>{isConnected ? 'Connected' : 'Disconnected'}</span>
        </div>
        
        <input
          ref={inputRef}
          type="text"
          placeholder={isConnected ? "Type a message..." : "Connecting..."}
          className="flex-1 px-4 py-2.5 rounded-full border focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:ring-opacity-20"
          style={{
            backgroundColor: 'var(--input-background)',
            borderColor: 'var(--border)',
            color: 'var(--on-surface)'
          }}
          value={input}
          onChange={handleInputChange}
          disabled={sending || !isConnected}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSend();
            }
          }}
          autoFocus
        />
        <button
          className="px-5 py-2.5 rounded-full font-semibold shadow-sm transition-all duration-200 disabled:opacity-50 hover:shadow-md active:scale-95"
          style={{
            backgroundColor: 'var(--primary)',
            color: 'var(--on-primary)'
          }}
          onClick={handleSend}
          disabled={sending || !input.trim() || !isConnected}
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
      
      {/* Debug Panel */}
      <DebugPanel 
        isVisible={showDebugPanel} 
        onToggle={() => setShowDebugPanel(!showDebugPanel)} 
      />
    </div>
  );
};

export default ChatWindow;
