"use client";

import { useEffect, useState, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useSelector } from 'react-redux';
import { RootState } from '@/redux/store';

interface AuthWrapperProps {
  children: React.ReactNode;
}

const AuthWrapper: React.FC<AuthWrapperProps> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();
  const [isLoading, setIsLoading] = useState(true);

  const { isAuthenticated, accessToken } = useSelector((state: RootState) => state.auth);

  // Memoize route checks to avoid recalculation
  const routeInfo = useMemo(() => {
    const publicRoutes = ['/', '/auth', '/404'];
    
    const isPublicRoute = publicRoutes.some(route =>
      pathname === route || pathname.startsWith('/auth/')
    );
    
    const isAuthRoute = pathname === '/auth' || pathname.startsWith('/auth/') || pathname === '/';
    
    return { isPublicRoute, isAuthRoute };
  }, [pathname]);

  useEffect(() => {
    const isReduxAuthenticated = isAuthenticated && accessToken;
    const { isPublicRoute, isAuthRoute } = routeInfo;

    // If user is authenticated and on auth/landing pages, redirect to chat
    if (isReduxAuthenticated && isAuthRoute) {
      router.replace('/chat');
      return;
    }

    // If user is not authenticated and trying to access protected routes
    if (!isReduxAuthenticated && !isPublicRoute) {
      router.replace('/auth');
      return;
    }

    // No redirection needed, stop loading
    setIsLoading(false);
  }, [isAuthenticated, accessToken, routeInfo, router]);

  // Show loading spinner while checking authentication and redirecting
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent"></div>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthWrapper; 