'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/redux/store';
import { authApi } from '@/api/authApi';
import { usePathname } from 'next/navigation';

interface AuthContextType {
  isInitialized: boolean;
  isAuthenticated: boolean;
  user: any;
  isLoading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const dispatch = useDispatch();
  const pathname = usePathname();
  const { user, isAuthenticated, isLoading, error } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    const initializeAuthState = async () => {
      try {
        // Always try to refresh using backend cookie
        const refreshed = await authApi.tryRefreshOnInit();
        // Only check /auth/me if refresh succeeded and NOT on a public/auth page
        const isPublicPage = pathname.startsWith('/auth');
        if (refreshed && !isPublicPage) {
          try {
            await authApi.getCurrentUser();
          } catch (error) {
            // If current user fetch fails, clear auth state
            console.log('Refreshed auth is invalid, clearing state');
          }
        }
      } catch (error) {
        console.error('Error initializing auth state:', error);
      } finally {
        setIsInitialized(true);
      }
    };

    initializeAuthState();
  }, []);

  const value: AuthContextType = {
    isInitialized,
    isAuthenticated,
    user,
    isLoading,
    error,
  };

  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
