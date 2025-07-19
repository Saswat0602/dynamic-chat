import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/navigation';
import { authApi } from '@/api/authApi';
import { 
  setAuthData, 
  clearAuthData, 
  setLoading, 
  setError, 
  clearError 
} from '@/redux/slices/authSlice';
import { 
  LoginData, 
  RegisterData, 
  VerifyOTPData, 
  ForgotPasswordData, 
  ResetPasswordData, 
  ResendOTPData 
} from '@/types/authTypes';
import { RootState } from '@/redux/store';

const getErrorMessage = (error: any) => {
  if (typeof error === 'string') return error;
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.message) return error.message;
  return 'Login failed';
};

export const useAuth = () => {
  const dispatch = useDispatch();
  const router = useRouter();
  const { user, isAuthenticated, isLoading, error } = useSelector((state: RootState) => state.auth);

  const register = useCallback(async (data: RegisterData) => {
    try {
      dispatch(setLoading(true));
      dispatch(clearError());
      
      const response = await authApi.register(data);
      
      dispatch(setLoading(false));
      return response;
    } catch (error: any) {
      dispatch(setLoading(false));
      const errorMessage = getErrorMessage(error);
      dispatch(setError(errorMessage));
      throw error;
    }
  }, [dispatch]);

  const verifyOTP = useCallback(async (data: VerifyOTPData) => {
    try {
      dispatch(setLoading(true));
      dispatch(clearError());
      
      const response = await authApi.verifyOTP(data);
      
      dispatch(setLoading(false));
      return response;
    } catch (error: any) {
      dispatch(setLoading(false));
      const errorMessage = getErrorMessage(error);
      dispatch(setError(errorMessage));
      throw error;
    }
  }, [dispatch]);

  const resendOTP = useCallback(async (data: ResendOTPData) => {
    try {
      dispatch(setLoading(true));
      dispatch(clearError());
      
      const response = await authApi.resendOTP(data);
      
      dispatch(setLoading(false));
      return response;
    } catch (error: any) {
      dispatch(setLoading(false));
      const errorMessage = getErrorMessage(error);
      dispatch(setError(errorMessage));
      throw error;
    }
  }, [dispatch]);

  const login = useCallback(async (data: LoginData) => {
    try {
      dispatch(setLoading(true));
      dispatch(clearError());
      
      const response = await authApi.login(data);
      
      dispatch(setLoading(false));
      return response;
    } catch (error: any) {
      dispatch(setLoading(false));
      const errorMessage = getErrorMessage(error);
      dispatch(setError(errorMessage));
      throw error;
    }
  }, [dispatch]);

  const logout = useCallback(async () => {
    try {
      dispatch(setLoading(true));
      
      await authApi.logout();
      
      dispatch(setLoading(false));
      
      // Redirect to login page
      router.push('/auth');
    } catch (error: any) {
      dispatch(setLoading(false));
      console.error('Logout error:', error);
      
      // Even if logout fails, clear local state and redirect
      dispatch(clearAuthData());
      router.push('/auth');
    }
  }, [dispatch, router]);

  const getCurrentUser = useCallback(async () => {
    try {
      dispatch(setLoading(true));
      dispatch(clearError());
      
      const userData = await authApi.getCurrentUser();
      
      dispatch(setLoading(false));
      return userData;
    } catch (error: any) {
      dispatch(setLoading(false));
      const errorMessage = getErrorMessage(error);
      dispatch(setError(errorMessage));
      throw error;
    }
  }, [dispatch]);

  const requestPasswordReset = useCallback(async (data: ForgotPasswordData) => {
    try {
      dispatch(setLoading(true));
      dispatch(clearError());
      
      const response = await authApi.requestPasswordReset(data);
      
      dispatch(setLoading(false));
      return response;
    } catch (error: any) {
      dispatch(setLoading(false));
      const errorMessage = getErrorMessage(error);
      dispatch(setError(errorMessage));
      throw error;
    }
  }, [dispatch]);

  const resetPassword = useCallback(async (data: ResetPasswordData) => {
    try {
      dispatch(setLoading(true));
      dispatch(clearError());
      
      const response = await authApi.resetPassword(data);
      
      dispatch(setLoading(false));
      return response;
    } catch (error: any) {
      dispatch(setLoading(false));
      const errorMessage = getErrorMessage(error);
      dispatch(setError(errorMessage));
      throw error;
    }
  }, [dispatch]);

  const initializeAuth = useCallback(() => {
    return authApi.initializeAuth();
  }, []);

  const clearAuthError = useCallback(() => {
    dispatch(clearError());
  }, [dispatch]);

  return {
    // State
    user,
    isAuthenticated,
    isLoading,
    error,
    
    // Actions
    register,
    verifyOTP,
    resendOTP,
    login,
    logout,
    getCurrentUser,
    requestPasswordReset,
    resetPassword,
    initializeAuth,
    clearAuthError,
  };
}; 