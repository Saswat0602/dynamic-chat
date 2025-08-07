import api from './api';
import { AuthResponse, LoginData, RegisterData, VerifyOTPData, ForgotPasswordData, ResetPasswordData, ResendOTPData } from '@/types/authTypes';
import { setAuthData, clearAuthData, setLoading, setError, clearError } from '@/redux/slices/authSlice';

// Helper function to get store without circular dependency
const getStore = () => {
  return typeof window !== 'undefined' ? (window as any).__REDUX_STORE__ : null;
};

export const authApi = {
  register: async (data: RegisterData): Promise<AuthResponse> => {
    try {
      const store = getStore();
      store?.dispatch(setLoading(true));
      store?.dispatch(clearError());
      const response = await api.post<AuthResponse>('/auth/register', {
        ...data,
        phoneNumber: data.phoneNumber || null,
      });
      store?.dispatch(setLoading(false));
      return response.data;
    } catch (error: any) {
      const store = getStore();
      store?.dispatch(setLoading(false));
      const errorMessage = error?.response?.data?.message || 'Registration failed';
      store?.dispatch(setError(errorMessage));
      throw error;
    }
  },

  verifyOTP: async (data: VerifyOTPData): Promise<AuthResponse> => {
    try {
      const store = getStore();
      store?.dispatch(setLoading(true));
      store?.dispatch(clearError());
      const response = await api.post<AuthResponse>('/auth/verify-otp', {
        ...data,
        fcmToken: null // Web doesn't need FCM token
      });
      const { data: responseData } = response.data;
      if (responseData?.accessToken && responseData?.user) {
        store?.dispatch(setAuthData({
          user: responseData.user,
          accessToken: responseData.accessToken,
          refreshToken: responseData.refreshToken,
        }));
        // Always store refreshToken in localStorage
        if (responseData.refreshToken) {
          localStorage.setItem('refreshToken', responseData.refreshToken);
        }
      }
      store?.dispatch(setLoading(false));
      return response.data;
    } catch (error: any) {
      const store = getStore();
      store?.dispatch(setLoading(false));
      const errorMessage = error?.response?.data?.message || 'OTP verification failed';
      store?.dispatch(setError(errorMessage));
      throw error;
    }
  },

  resendOTP: async (data: ResendOTPData): Promise<{ status: string; message: string }> => {
    try {
      const store = getStore();
      store?.dispatch(setLoading(true));
      store?.dispatch(clearError());
      const response = await api.post<{ status: string; message: string }>('/auth/resend-otp', data);
      store?.dispatch(setLoading(false));
      return response.data;
    } catch (error: any) {
      const store = getStore();
      store?.dispatch(setLoading(false));
      const errorMessage = error?.response?.data?.message || 'Failed to resend OTP';
      store?.dispatch(setError(errorMessage));
      throw error;
    }
  },

  login: async (data: LoginData): Promise<AuthResponse> => {
    try {
      const store = getStore();
      store?.dispatch(setLoading(true));
      store?.dispatch(clearError());
      const response = await api.post<AuthResponse>('/auth/login', {
        identifier: data.identifier,
        password: data.password,
        fcmToken: null // Web doesn't need FCM token
      });
      const { data: responseData } = response.data;
      if (responseData?.accessToken && responseData?.user) {
        store?.dispatch(setAuthData({
          user: responseData.user,
          accessToken: responseData.accessToken,
          refreshToken: responseData.refreshToken,
        }));
        // Always store refreshToken in localStorage
        if (responseData.refreshToken) {
          localStorage.setItem('refreshToken', responseData.refreshToken);
        }
      }
      store?.dispatch(setLoading(false));
      return response.data;
    } catch (error: any) {
      const store = getStore();
      store?.dispatch(setLoading(false));
      const errorMessage = error?.response?.data?.message || 'Login failed';
      store?.dispatch(setError(errorMessage));
      throw error;
    }
  },

  refresh: async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      console.log('Attempting to refresh access token...');
      const response = await api.post('/auth/refresh', { refreshToken });
      
      const { accessToken, refreshToken: newRefreshToken, user } = response.data.data;
      
      if (!accessToken || !user) {
        throw new Error('Invalid response from refresh endpoint');
      }

      const store = getStore();
      store?.dispatch(setAuthData({
        user,
        accessToken,
        refreshToken: newRefreshToken,
      }));
      
      if (newRefreshToken) {
        localStorage.setItem('refreshToken', newRefreshToken);
      }
      
      console.log('Token refresh successful');
      return response.data;
    } catch (error: any) {
      console.error('Token refresh failed:', error);
      // Clear invalid tokens
      const store = getStore();
      store?.dispatch(clearAuthData());
      localStorage.removeItem('refreshToken');
      throw error;
    }
  },

  getCurrentUser: async () => {
    try {
      const store = getStore();
      store?.dispatch(setLoading(true));
      store?.dispatch(clearError());
      const response = await api.get('/auth/me');
      const { data: responseData } = response.data;
      if (responseData?.user) {
        store?.dispatch(setAuthData({
          user: responseData.user,
          accessToken: responseData.accessToken,
          refreshToken: responseData.refreshToken,
        }));
      }
      store?.dispatch(setLoading(false));
      return response.data;
    } catch (error: any) {
      const store = getStore();
      store?.dispatch(setLoading(false));
      const errorMessage = error?.response?.data?.message || 'Failed to get current user';
      store?.dispatch(setError(errorMessage));
      throw error;
    }
  },

  forgotPassword: async (data: ForgotPasswordData): Promise<{ status: string; message: string }> => {
    try {
      const store = getStore();
      store?.dispatch(setLoading(true));
      store?.dispatch(clearError());
      const response = await api.post<{ status: string; message: string }>('/auth/forgot-password', data);
      store?.dispatch(setLoading(false));
      return response.data;
    } catch (error: any) {
      const store = getStore();
      store?.dispatch(setLoading(false));
      const errorMessage = error?.response?.data?.message || 'Failed to send reset email';
      store?.dispatch(setError(errorMessage));
      throw error;
    }
  },

  resetPassword: async (data: ResetPasswordData): Promise<{ status: string; message: string }> => {
    try {
      const store = getStore();
      store?.dispatch(setLoading(true));
      store?.dispatch(clearError());
      const response = await api.post<{ status: string; message: string }>('/auth/reset-password', data);
      store?.dispatch(setLoading(false));
      return response.data;
    } catch (error: any) {
      const store = getStore();
      store?.dispatch(setLoading(false));
      const errorMessage = error?.response?.data?.message || 'Failed to reset password';
      store?.dispatch(setError(errorMessage));
      throw error;
    }
  },

  logout: async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
      const store = getStore();
      store?.dispatch(clearAuthData());
    } catch (error: any) {
      console.error('Logout error:', error);
      // Even if logout fails, clear local data
      const store = getStore();
      store?.dispatch(clearAuthData());
    }
  },

  // Auto-refresh token on app initialization
  tryRefreshOnInit: async (): Promise<boolean> => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        console.log('No refresh token found, user needs to login');
        return false;
      }

      console.log('Attempting to refresh token on app initialization...');
      const response = await api.post('/auth/refresh', { refreshToken });
      const { accessToken, refreshToken: newRefreshToken, user } = response.data.data;
      
      const store = getStore();
      store?.dispatch(setAuthData({
        user,
        accessToken,
        refreshToken: newRefreshToken,
      }));
      
      if (newRefreshToken) {
        localStorage.setItem('refreshToken', newRefreshToken);
      }
      
      console.log('Token refresh successful on app initialization');
      return true;
    } catch (error: any) {
      console.error('Token refresh failed on app initialization:', error);
      // Clear invalid tokens
      const store = getStore();
      store?.dispatch(clearAuthData());
      localStorage.removeItem('refreshToken');
      return false;
    }
  },

  // Check if user is currently authenticated
  isAuthenticated: (): boolean => {
    const store = getStore();
    const state = store?.getState();
    return !!(state?.auth?.accessToken && state?.auth?.user);
  },

  // Get current auth state
  getAuthState: () => {
    const store = getStore();
    const state = store?.getState();
    return {
      user: state?.auth?.user,
      accessToken: state?.auth?.accessToken,
      isAuthenticated: !!(state?.auth?.accessToken && state?.auth?.user),
      isLoading: state?.auth?.isLoading,
      error: state?.auth?.error,
    };
  },
};
