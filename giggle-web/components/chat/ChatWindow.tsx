'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '@/redux/store';
import type { Chat } from '@/types/chatDashboardTypes';
import type { Message, ChatState } from '@/types/chatScreenTypes';
import MessageItem from './MessageItem';
import DateHeader from './DateHeader';
import { processMessagesWithDates } from '@/utils/chatHelper';
import UserProfileModal from './UserProfileModal';
import MobileProfileModal from './MobileProfileModal';
import ChatHeader from './ChatHeader';
import { useUI } from '@/hooks/useUI';
import { useGlobalContext } from '@/context/GlobalContext';
import { useSocket } from '@/context/SocketContext';
import { useChatManager } from '@/hooks/useChatManager';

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
  const { setChatStatuses } = useGlobalContext();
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
    setChatState(prev => ({ ...prev, ...updates }));
  }, []);

  // Only initialize chatManager if we have valid parameters
  const shouldInitializeChatManager = socket && chat?.id && currentUser?.id && !isPendingChat;

  // Add mobile-specific stability to prevent hook destruction during navigation
  const [isMobileStable, setIsMobileStable] = useState(false);
  
  useEffect(() => {
    // On mobile, add a small delay to prevent hook destruction during navigation
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      const timer = setTimeout(() => {
        setIsMobileStable(true);
      }, 100);
      return () => clearTimeout(timer);
    } else {
      setIsMobileStable(true);
    }
  }, []);

  const chatManager = useChatManager({
    socket,
    conversationId: shouldInitializeChatManager && isMobileStable ? chat.id : 0,
    currentUserId: shouldInitializeChatManager && isMobileStable ? currentUser.id : 0,
    onStateUpdate: handleStateUpdate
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

  useEffect(() => {
    if (chatManager && !isPendingChat && processedMessages.length > 0) {
      const timer = setTimeout(() => {
        chatManager.processMessageStatuses();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [chatManager, processedMessages, isPendingChat]);

  useEffect(() => {
    if (chat && chat.id && !isPendingChat) {
      setChatStatuses(prev => ({
        ...prev,
        [chat.id]: {
          ...prev[chat.id],
          unread: 0
        }
      }));
    }
  }, [chat, chat?.id, isPendingChat, setChatStatuses]);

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
        
        // Add mobile-specific fallback
        const success = await chatManager.sendMessage(input.trim());
        if (!success) {
          // On mobile, try direct API call as fallback
          if (typeof window !== 'undefined' && window.innerWidth < 768) {
            console.log('📤 [ChatWindow] Mobile fallback - trying direct API call');
            const conversationApi = await import('@/api/conversationApi');
            await conversationApi.conversationApi.sendMessage(chat.id, input.trim());
          } else {
            throw new Error('ChatManager returned false - message send failed');
          }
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
    console.log('handleCloseProfile called');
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
      <ChatHeader
        chat={chat}
        onProfileClick={handleProfileClick}
        hideHeader={hideHeader}
      />

      <div
        className="flex-1 overflow-y-auto flex flex-col custom-scrollbar"
        style={{
          backgroundColor: 'var(--surface-variant)',
          minHeight: 0,
          maxHeight: '100%',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none'
        }}
      >
        <div className="flex-1 min-h-0"></div>

        <div className="px-3 py-1 space-y-1">
          {!isPendingChat && processedMessages.map((msg, index) => renderMessage(msg, index))}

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

          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="p-3 border-t flex items-center gap-3 chat-input-sticky"
        style={{
          borderColor: 'var(--divider)',
          backgroundColor: 'var(--surface)'
        }}>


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

    </div>
  );
};

export default ChatWindow;
