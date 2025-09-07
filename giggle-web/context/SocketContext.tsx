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
  incomingCall?: {
    callId: string;
    callType: 'audio' | 'video' | string;
    createdById: number;
    participantIds: number[];
    conversationId?: number | null;
  } | null;
  setIncomingCall?: (data: any) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

interface SocketProviderProps {
  children: ReactNode;
}

// Resolve socket URL from env with sensible fallbacks per environment.
// NEXT_PUBLIC_SOCKET_URL should include the namespace, e.g. http://localhost:5050/chat
const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  (typeof window !== 'undefined' && window.location.hostname === 'localhost'
    ? 'http://localhost:5050/chat'
    : 'https://api.saswatranjan.site/chat');
console.log('🔌 [SocketContext] Using socket URL====:', SOCKET_URL);

export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {
  const { accessToken } = useSelector((state: RootState) => state.auth);
  const auth = useSelector((state: RootState) => state.auth);
  const [isConnected, setIsConnected] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const { chatStatuses, setChatStatuses } = useGlobalContext();
  const [typingUsers, setTypingUsers] = useState<Record<number, number[]>>({});
  const [incomingCall, setIncomingCall] = useState<any | null>(null);

  // Store handler references to ensure proper cleanup
  const handlersRef = useRef<{
    handleOnlineUsers?: (data: any) => void;
    handleUserStatusChanged?: (data: any) => void;
    handleGlobalNewMessage?: (data: any) => void;
    handleGlobalMessageRead?: (data: any) => void;
    handleGlobalMessageDelivered?: (data: any) => void;
    handleIncomingCall?: (data: any) => void;
    handleCallParticipantJoined?: (data: any) => void;
    handleCallStatusUpdated?: (data: any) => void;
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
      socket.disconnect();
    }

    const newSocket = io(SOCKET_URL, {
      path: '/socket.io',
      auth: { token: accessToken },
      // Start with polling then upgrade to websocket. This avoids strict WS-only failures on some setups.
      transports: ['polling', 'websocket'],
      forceNew: false, // Allow connection reuse
      withCredentials: true,
      // Add connection stability options
      timeout: 20000,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      // Force upgrade to websocket after initial connection
      upgrade: true,
      rememberUpgrade: true,
    });

    setSocket(newSocket);

    newSocket.on('connect', () => {
      setIsConnected(true);
      console.log('🔌 [SocketContext] Connected with transport:', newSocket.io.engine.transport.name);
    });

    // Monitor transport upgrades
    newSocket.io.engine.on('upgrade', () => {
      console.log('🔌 [SocketContext] Transport upgraded to:', newSocket.io.engine.transport.name);
    });

    newSocket.io.engine.on('upgradeError', (error) => {
      console.error('🔌 [SocketContext] Transport upgrade failed:', error);
    });

    newSocket.on('disconnect', (reason) => {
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
    });

    newSocket.on('reconnect_attempt', (attemptNumber) => {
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
      setChatStatuses(prev => {
        const updated = { ...prev };
        data.users.forEach(u => {
          updated[String(u.userId)] = { isOnline: true, lastSeen: u.lastSeen };
        });
        return updated;
      });
    };

    const handleUserStatusChanged = (data: { userId: string | number; status: 'online' | 'offline'; timestamp: string | null }) => {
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
        newSocket.emit('messageDelivered', {
          clientMessageId: data.clientMessageId,
          conversationId: data.conversationId
        });
      }
    };

    const handleGlobalMessageRead = (data: any) => {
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
      setTypingUsers(prev => ({
        ...prev,
        [data.conversationId]: prev[data.conversationId]?.includes(data.userId)
          ? prev[data.conversationId]
          : [...(prev[data.conversationId] || []), data.userId],
      }));
    };

    const handleUserStopTyping = (data: { userId: number, conversationId: number }) => {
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
    const handleIncomingCall = (data: any) => {
      console.log('📞 [SocketContext] incomingCall event:', data);
      setIncomingCall(data);
    };
    const handleCallParticipantJoined = (data: any) => {
      console.log('👥 [SocketContext] callParticipantJoined:', data);
    };
    const handleCallStatusUpdated = (data: any) => {
      console.log('🔄 [SocketContext] callStatusUpdated:', data);
    };
    newSocket.on('incomingCall', handleIncomingCall);
    newSocket.on('callParticipantJoined', handleCallParticipantJoined);
    newSocket.on('callStatusUpdated', handleCallStatusUpdated);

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
      if (handlers.handleIncomingCall) {
        newSocket.off('incomingCall', handlers.handleIncomingCall);
      }
      if (handlers.handleCallParticipantJoined) {
        newSocket.off('callParticipantJoined', handlers.handleCallParticipantJoined);
      }
      if (handlers.handleCallStatusUpdated) {
        newSocket.off('callStatusUpdated', handlers.handleCallStatusUpdated);
      }
      newSocket.off('userStartTyping', handleUserStartTyping);
      newSocket.off('userStopTyping', handleUserStopTyping);

      setIsConnected(false);
    };
  }, [accessToken, setChatStatuses, auth?.user?.id]);

  return (
    <SocketContext.Provider value={{ socket, isConnected, typingUsers, incomingCall, setIncomingCall }}>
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
