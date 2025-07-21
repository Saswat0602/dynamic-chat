"use client";
import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/redux/store';
import AuthForm from '@/components/auth/AuthForm';

const AuthPage = () => {
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    const handlePopState = () => {
      if (!isAuthenticated) {
        window.location.replace('/auth');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isAuthenticated]);

  return <AuthForm />;
};

export default AuthPage;
