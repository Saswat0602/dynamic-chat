"use client";

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/redux/store';
import { setAuthData, clearAuthData } from '@/redux/slices/authSlice';

interface AuthGuardProps {
  children: React.ReactNode;
}

const AuthGuard: React.FC<AuthGuardProps> = ({ children }) => {
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    // Initialize auth state from sessionStorage on app load
    const initializeAuth = () => {
      try {
        const refreshToken = sessionStorage.getItem('refreshToken');
        const accessToken = sessionStorage.getItem('accessToken');
        const userData = sessionStorage.getItem('userData');

        if (refreshToken || accessToken) {
          // Restore auth state from session storage
          dispatch(setAuthData({
            user: userData ? JSON.parse(userData) : null,
            accessToken: accessToken || '',
            refreshToken: refreshToken || '',
          }));
        } else {
          // Clear auth state if no tokens found
          dispatch(clearAuthData());
        }
      } catch (error) {
        console.error('Error initializing auth state:', error);
        dispatch(clearAuthData());
      }
    };

    // Only initialize if not already authenticated
    if (!isAuthenticated) {
      initializeAuth();
    }
  }, [dispatch, isAuthenticated]);

  return <>{children}</>;
};

export default AuthGuard; 