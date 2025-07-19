'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthContext } from '@/context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  redirectTo?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireAuth = true,
  redirectTo = '/auth'
}) => {
  const { isInitialized, isAuthenticated, isLoading } = useAuthContext();
  const router = useRouter();

  useEffect(() => {
    console.log('[ProtectedRoute] isInitialized:', isInitialized, 'isAuthenticated:', isAuthenticated, 'isLoading:', isLoading, 'requireAuth:', requireAuth);
    if (isInitialized && !isLoading) {
      if (requireAuth && !isAuthenticated) {
        console.log('[ProtectedRoute] Not authenticated, redirecting to', redirectTo);
        router.replace(redirectTo);
      } else if (!requireAuth && isAuthenticated) {
        console.log('[ProtectedRoute] Authenticated, redirecting to /chat');
        router.replace('/chat');
      }
    }
  }, [isInitialized, isAuthenticated, isLoading, requireAuth, redirectTo, router]);

  // Show loading while initializing
  if (!isInitialized || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // If auth is required and user is not authenticated, don't render children
  if (requireAuth && !isAuthenticated) {
    return null;
  }

  // If auth is not required and user is authenticated, don't render children (will redirect)
  if (!requireAuth && isAuthenticated) {
    return null;
  }

  return <>{children}</>;
};
