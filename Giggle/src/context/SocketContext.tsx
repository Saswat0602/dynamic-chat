import React, { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import io, { Socket } from 'socket.io-client';
import { useSelector } from 'react-redux';
import { RootState } from '../redux/store';
import { useGlobalContext } from './GlobalContext';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

interface SocketProviderProps {
  children: ReactNode;
}

const SOCKET_URL = 'http://192.168.43.134:5050/chat'; // Update if needed

export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {
  const { accessToken } = useSelector((state: RootState) => state.auth);
  const auth = useSelector((state: RootState) => state.auth);
  const [isConnected, setIsConnected] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const { chatStatuses, setChatStatuses } = useGlobalContext();

  useEffect(() => {

    console.log("starting socket connection with accessToken:", accessToken);
    if (!accessToken) {
      if (socket) {
        socket.disconnect();
      }
      setSocket(null);
      setIsConnected(false);
      return;
    }
    console.log(socket,"socket========")
    if (socket) {
      console.log("cloing the socket connection");
      socket.disconnect();
    }
    const newSocket = io(SOCKET_URL, {
      auth: { token: accessToken },
      transports: ['websocket'],
      forceNew: true,
    });
    setSocket(newSocket);
    newSocket.on('connect', () => setIsConnected(true));
    newSocket.on('disconnect', () => setIsConnected(false));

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
    newSocket.on('onlineUsers', handleOnlineUsers);
    newSocket.on('userStatusChanged', handleUserStatusChanged);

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
    console.log(newSocket,"newSocket=======")
    // Listen for newMessage
    newSocket.on('newMessage', (data) => {
      console.log(data,"data=======")
      updateChatStatus(data.conversationId, (prevStatus: any) => ({
        lastMessage: data,
        unread: typeof data.unread === 'number' ? data.unread : 0,
        deliveryStatus: data.deliveryStatus || {},
      }));
      // Emit messageDelivered if not from current user
      if (auth?.user?.id && data.senderId !== auth.user.id) {
        newSocket.emit('messageDelivered', { clientMessageId: data.clientMessageId, conversationId: data.conversationId });
      }
    });

    // Listen for messageRead
    newSocket.on('messageRead', (data) => {
      updateChatStatus(data.conversationId, (prevStatus: any) => ({
        unread: typeof data.unread === 'number' ? data.unread : 0,
        lastMessage: data.lastMessage || prevStatus.lastMessage,
        deliveryStatus: data.lastMessage?.deliveryStatus || prevStatus.deliveryStatus || {},
      }));
    });

    // Listen for messageDelivered
    newSocket.on('messageDelivered', (data) => {
      updateChatStatus(data.conversationId, (prevStatus: any) => ({
        lastMessage: data.lastMessage || prevStatus.lastMessage,
        deliveryStatus: data.lastMessage?.deliveryStatus || prevStatus.deliveryStatus || {},
        unread: typeof data.unread === 'number' ? data.unread : prevStatus.unread,
      }));
    });

    // Clean up on unmount
    return () => {
      console.log("clean upppppp")
      newSocket.off('onlineUsers', handleOnlineUsers);
      newSocket.off('userStatusChanged', handleUserStatusChanged);
      newSocket.off('newMessage');
      newSocket.off('messageRead');
      newSocket.off('messageDelivered');
      // newSocket.disconnect();
      setIsConnected(false);
    };
  }, [accessToken, setChatStatuses, auth?.user?.id]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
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