import React, { createContext, useContext, useState, ReactNode } from 'react';

type User = {
  id: string;
  name: string;
};

// Define a flexible type for chatStatuses to support unread, lastMessage, deliveryStatus, etc.
export type ChatStatus = {
  unread?: number;
  lastMessage?: any;
  deliveryStatus?: any;
  isOnline?: boolean;
  lastSeen?: string | null;
};
export type ChatStatuses = Record<string | number, ChatStatus>;

export const GlobalContext = createContext<{
  user: User | null;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  chatStatuses: ChatStatuses;
  setChatStatuses: React.Dispatch<React.SetStateAction<ChatStatuses>>;
}>({
  user: null,
  setUser: () => {},
  chatStatuses: {},
  setChatStatuses: () => {},
});

interface GlobalProviderProps {
  children: ReactNode;
}

export const GlobalProvider: React.FC<GlobalProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [chatStatuses, setChatStatuses] = useState<ChatStatuses>({});

  return (
    <GlobalContext.Provider value={{ user, setUser, chatStatuses, setChatStatuses }}>
      {children}
    </GlobalContext.Provider>
  );
};

export const useGlobalContext = () => useContext(GlobalContext);

