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
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const { setChatStatuses } = useGlobalContext();

  useEffect(() => {
    if (!accessToken) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setIsConnected(false);
      return;
    }
    // Only create socket if not already created or if token changes
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    const socket = io(SOCKET_URL, {
      auth: { token: accessToken },
      transports: ['websocket'],
      forceNew: true,
    });
    socketRef.current = socket;
    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));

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
    socket.on('onlineUsers', handleOnlineUsers);
    socket.on('userStatusChanged', handleUserStatusChanged);

    // Clean up on unmount
    return () => {
      socket.off('onlineUsers', handleOnlineUsers);
      socket.off('userStatusChanged', handleUserStatusChanged);
      socket.disconnect();
      setIsConnected(false);
    };
  }, [accessToken, setChatStatuses]);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, isConnected }}>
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