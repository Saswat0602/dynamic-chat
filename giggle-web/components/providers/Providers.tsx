'use client';

import React from 'react';
import { Provider } from 'react-redux';
import { store } from '@/redux/store';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { GlobalProvider } from '@/context/GlobalContext';
import { SocketProvider } from '@/context/SocketContext';
import { CallProvider } from '@/context/CallContext';
import { StreamVideoProvider } from '@/context/StreamVideoContext';

interface ProvidersProps {
  children: React.ReactNode;
}

export const Providers: React.FC<ProvidersProps> = ({ children }) => {
  return (
    <Provider store={store}>
      <ThemeProvider defaultTheme="light" storageKey="giigle-theme">
        <AuthProvider>
          <GlobalProvider>
            <SocketProvider>
              <CallProvider>
                <StreamVideoProvider>
                  {children}
                </StreamVideoProvider>
              </CallProvider>
            </SocketProvider>
          </GlobalProvider>
        </AuthProvider>
      </ThemeProvider>
    </Provider>
  );
}; 