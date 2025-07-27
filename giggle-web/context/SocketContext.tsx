'use client';

import React, { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import io, { Socket } from 'socket.io-client';
import { useSelector } from 'react-redux';
import { RootState } from '@/redux/store';
import { useGlobalContext } from './GlobalContext';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  typingUsers: Record<number, number[]>; // conversationId -> array of userIds typing
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

interface SocketProviderProps {
  children: ReactNode;
}

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL ? `${process.env.NEXT_PUBLIC_API_URL}/chat` : 'http://localhost:5050/chat';

export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {
  const { accessToken } = useSelector((state: RootState) => state.auth);
  const auth = useSelector((state: RootState) => state.auth);
  const [isConnected, setIsConnected] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const { chatStatuses, setChatStatuses } = useGlobalContext();
  const [typingUsers, setTypingUsers] = useState<Record<number, number[]>>({});

  // Store handler references to ensure proper cleanup
  const handlersRef = useRef<{
    handleOnlineUsers?: (data: any) => void;
    handleUserStatusChanged?: (data: any) => void;
    handleGlobalNewMessage?: (data: any) => void;
    handleGlobalMessageRead?: (data: any) => void;
    handleGlobalMessageDelivered?: (data: any) => void;
  }>({});

  useEffect(() => {
    if (!accessToken) {
      if (socket) {
        socket.disconnect();
      }
      setSocket(null);
      setIsConnected(false);
      return;
    }

    if (socket) {
      console.log("closing the socket connection");
      socket.disconnect();
    }

    const newSocket = io(SOCKET_URL, {
      auth: { token: accessToken },
      transports: ['websocket'],
      forceNew: true,
    });

    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('🔌 [SocketContext] Socket connected successfully - Socket ID:', newSocket.id);
      setIsConnected(true);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('🔌 [SocketContext] Socket disconnected - Reason:', reason, 'Socket ID:', newSocket.id);
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('🔌 [SocketContext] Socket connection error:', error);
      console.error('🔌 [SocketContext] Error details:', {
        message: error.message,
        stack: error.stack
      });
    });

    newSocket.on('error', (error) => {
      console.error('🔌 [SocketContext] Socket error:', error);
    });

    newSocket.on('reconnect', (attemptNumber) => {
      console.log('🔌 [SocketContext] Socket reconnected after', attemptNumber, 'attempts');
    });

    newSocket.on('reconnect_attempt', (attemptNumber) => {
      console.log('🔌 [SocketContext] Socket reconnection attempt:', attemptNumber);
    });

    newSocket.on('reconnect_error', (error) => {
      console.error('🔌 [SocketContext] Socket reconnection error:', error);
    });

    newSocket.on('reconnect_failed', () => {
      console.error('🔌 [SocketContext] Socket reconnection failed');
    });

    // Helper to update chatStatuses
    const updateChatStatus = (
      conversationId: string | number,
      updater: (prevStatus: any) => any
    ) => {
      setChatStatuses((prev: any) => {
        const prevStatus = prev[conversationId] || {};
        return {
          ...prev,
          [conversationId]: {
            ...prevStatus,
            ...updater(prevStatus),
          },
        };
      });
    };

    // Global online status event listeners
    const handleOnlineUsers = (data: { users: { userId: number, lastSeen: string | null }[] }) => {
      console.log('Received online users:', data);
      setChatStatuses(prev => {
        const updated = { ...prev };
        data.users.forEach(u => {
          updated[String(u.userId)] = { isOnline: true, lastSeen: u.lastSeen };
        });
        return updated;
      });
    };

    const handleUserStatusChanged = (data: { userId: string | number; status: 'online' | 'offline'; timestamp: string | null }) => {
      console.log('User status changed:', data);
      setChatStatuses(prev => ({
        ...prev,
        [String(data.userId)]: {
          isOnline: data.status === 'online',
          lastSeen: data.status === 'offline' ? data.timestamp : null,
        },
      }));
    };

    // GLOBAL message handlers - only for updating chat list/status
    const handleGlobalNewMessage = (data: any) => {
      console.log('Global new message received:', data);
      updateChatStatus(data.conversationId, (prevStatus: any) => {
        // If message is from another user, increment unread count
        const isFromOtherUser = auth?.user?.id && data.senderId !== auth.user.id;
        const currentUnread = prevStatus?.unread || 0;
        const newUnread = isFromOtherUser ? currentUnread + 1 : (typeof data.unread === 'number' ? data.unread : currentUnread);
        
        return {
          lastMessage: data,
          unread: newUnread,
          deliveryStatus: data.deliveryStatus || {},
        };
      });

      // Emit messageDelivered if not from current user
      if (auth?.user?.id && data.senderId !== auth.user.id) {
        console.log('Emitting messageDelivered for received message');
        newSocket.emit('messageDelivered', {
          clientMessageId: data.clientMessageId,
          conversationId: data.conversationId
        });
      }
    };

    const handleGlobalMessageRead = (data: any) => {
      console.log('Global message read:', data);
      updateChatStatus(data.conversationId, (prevStatus: any) => {
        const updated = {
          unread: typeof data.unread === 'number' ? data.unread : 0,
          lastMessage: data.lastMessage || prevStatus.lastMessage,
          deliveryStatus: data.lastMessage?.deliveryStatus || prevStatus.deliveryStatus || {},
        };
        return updated;
      });
    };

    const handleGlobalMessageDelivered = (data: any) => {
      console.log('Global message delivered:', data);
      updateChatStatus(data.conversationId, (prevStatus: any) => {
        const updated = {
          lastMessage: data.lastMessage || prevStatus.lastMessage,
          deliveryStatus: data.lastMessage?.deliveryStatus || prevStatus.deliveryStatus || {},
          unread: typeof data.unread === 'number' ? data.unread : prevStatus.unread,
        };
        return updated;
      });
    };

    // Typing event handlers
    const handleUserStartTyping = (data: { userId: number, conversationId: number }) => {
      console.log('User started typing:', data);
      setTypingUsers(prev => ({
        ...prev,
        [data.conversationId]: prev[data.conversationId]?.includes(data.userId)
          ? prev[data.conversationId]
          : [...(prev[data.conversationId] || []), data.userId],
      }));
    };

    const handleUserStopTyping = (data: { userId: number, conversationId: number }) => {
      console.log('User stopped typing:', data);
      setTypingUsers(prev => {
        const prevArr = prev[data.conversationId] || [];
        return {
          ...prev,
          [data.conversationId]: prevArr.filter(id => id !== data.userId),
        };
      });
    };

    // Store handler references
    handlersRef.current = {
      handleOnlineUsers,
      handleUserStatusChanged,
      handleGlobalNewMessage,
      handleGlobalMessageRead,
      handleGlobalMessageDelivered,
    };

    // Register global listeners
    newSocket.on('onlineUsers', handleOnlineUsers);
    newSocket.on('userStatusChanged', handleUserStatusChanged);
    newSocket.on('newMessage', handleGlobalNewMessage);
    newSocket.on('messageRead', handleGlobalMessageRead);
    newSocket.on('messageDelivered', handleGlobalMessageDelivered);
    newSocket.on('userStartTyping', handleUserStartTyping);
    newSocket.on('userStopTyping', handleUserStopTyping);

    // Clean up on unmount
    return () => {
      const handlers = handlersRef.current;

      // Remove specific handler references
      if (handlers.handleOnlineUsers) {
        newSocket.off('onlineUsers', handlers.handleOnlineUsers);
      }
      if (handlers.handleUserStatusChanged) {
        newSocket.off('userStatusChanged', handlers.handleUserStatusChanged);
      }
      if (handlers.handleGlobalNewMessage) {
        newSocket.off('newMessage', handlers.handleGlobalNewMessage);
      }
      if (handlers.handleGlobalMessageRead) {
        newSocket.off('messageRead', handlers.handleGlobalMessageRead);
      }
      if (handlers.handleGlobalMessageDelivered) {
        newSocket.off('messageDelivered', handlers.handleGlobalMessageDelivered);
      }
      newSocket.off('userStartTyping', handleUserStartTyping);
      newSocket.off('userStopTyping', handleUserStopTyping);

      setIsConnected(false);
    };
  }, [accessToken, setChatStatuses, auth?.user?.id]);

  return (
    <SocketContext.Provider value={{ socket, isConnected, typingUsers }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = (): SocketContextType => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
