'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/redux/store';
import { authApi } from '@/api/authApi';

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
  const { user, isAuthenticated, isLoading, error } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    const initializeAuthState = async () => {
      try {
        // Try to initialize auth from localStorage
        const hasStoredAuth = authApi.initializeAuth();
        
        if (hasStoredAuth) {
          // If we have stored auth, verify it's still valid by fetching current user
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
  }, [dispatch]);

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