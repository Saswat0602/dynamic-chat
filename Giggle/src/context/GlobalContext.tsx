import React, { createContext, useContext, useState, ReactNode } from 'react';

type User = {
  id: string;
  name: string;
};

type ChatStatuses = Record<string, { isOnline: boolean; lastSeen: string | null }>;

type GlobalContextType = {
  user: User | null;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  chatStatuses: ChatStatuses;
  setChatStatuses: React.Dispatch<React.SetStateAction<ChatStatuses>>;
};

const GlobalContext = createContext<GlobalContextType | undefined>(undefined);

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

export const useGlobalContext = (): GlobalContextType => {
  const context = useContext(GlobalContext);
  if (context === undefined) {
    throw new Error('useGlobalContext must be used within a GlobalProvider');
  }
  return context;
};

