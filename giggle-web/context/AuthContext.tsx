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
        // Try to initialize auth from localStorage
        const hasStoredAuth = authApi.initializeAuth();
        // Only check /auth/me if NOT on a public/auth page
        const isPublicPage = pathname.startsWith('/auth');
        if (hasStoredAuth && !isPublicPage) {
          try {
            await authApi.getCurrentUser();
          } catch (error) {
            // If current user fetch fails, clear auth state
            console.log('Stored auth is invalid, clearing state');
          }
        }
      } catch (error) {
        console.error('Error initializing auth state:', error);
      } finally {
        setIsInitialized(true);
      }
    };

    initializeAuthState();
  }, [dispatch, pathname]);

  const value: AuthContextType = {
    isInitialized,
    isAuthenticated,
    user,
    isLoading,
    error,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 