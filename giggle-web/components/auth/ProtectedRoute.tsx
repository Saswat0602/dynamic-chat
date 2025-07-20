"use client";

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useSelector } from 'react-redux';
import { RootState } from '@/redux/store';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();
  const [isLoading, setIsLoading] = useState(true);
  
  const { isAuthenticated, accessToken } = useSelector((state: RootState) => state.auth);

  // Define unprotected routes
  const unprotectedRoutes = ['/', '/auth', '/404'];
  
  // Check if current route is protected
  const isProtectedRoute = !unprotectedRoutes.some(route => 
    pathname === route || pathname.startsWith('/auth/')
  );

  useEffect(() => {
    // Only check auth for protected routes
    if (!isProtectedRoute) {
      setIsLoading(false);
      return;
    }

    // Check Redux state for authentication
    const isReduxAuthenticated = isAuthenticated && accessToken;

    if (!isReduxAuthenticated) {
      // Redirect to auth page if not authenticated
      router.replace('/auth');
      return;
    }

    setIsLoading(false);
  }, [isAuthenticated, accessToken, pathname, router, isProtectedRoute]);

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  // Render children if route is unprotected or user is authenticated
  return <>{children}</>;
};

export default ProtectedRoute;
