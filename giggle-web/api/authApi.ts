import api from './api';
import { AuthResponse, LoginData, RegisterData, VerifyOTPData, ForgotPasswordData, ResetPasswordData, ResendOTPData } from '@/types/authTypes';
import { store } from '@/redux/store';
import { setAuthData, clearAuthData, setLoading, setError, clearError } from '@/redux/slices/authSlice';

export const authApi = {
  register: async (data: RegisterData): Promise<AuthResponse> => {
    try {
      store.dispatch(setLoading(true));
      store.dispatch(clearError());
      const response = await api.post<AuthResponse>('/auth/register', {
        ...data,
        phoneNumber: data.phoneNumber || null,
      });
      store.dispatch(setLoading(false));
      return response.data;
    } catch (error: any) {
      store.dispatch(setLoading(false));
      const errorMessage = error?.response?.data?.message || 'Registration failed';
      store.dispatch(setError(errorMessage));
      throw error;
    }
  },

  verifyOTP: async (data: VerifyOTPData): Promise<AuthResponse> => {
    try {
      store.dispatch(setLoading(true));
      store.dispatch(clearError());
      const response = await api.post<AuthResponse>('/auth/verify-otp', {
        ...data,
        fcmToken: null // Web doesn't need FCM token
      });
      const { data: responseData } = response.data;
      if (responseData?.accessToken && responseData?.user) {
        store.dispatch(setAuthData({
          user: responseData.user,
          accessToken: responseData.accessToken,
        }));
      }
      store.dispatch(setLoading(false));
      return response.data;
    } catch (error: any) {
      store.dispatch(setLoading(false));
      const errorMessage = error?.response?.data?.message || 'OTP verification failed';
      store.dispatch(setError(errorMessage));
      throw error;
    }
  },

  resendOTP: async (data: ResendOTPData): Promise<{ status: string; message: string }> => {
    try {
      store.dispatch(setLoading(true));
      store.dispatch(clearError());
      const response = await api.post<{ status: string; message: string }>('/auth/resend-otp', data);
      store.dispatch(setLoading(false));
      return response.data;
    } catch (error: any) {
      store.dispatch(setLoading(false));
      const errorMessage = error?.response?.data?.message || 'Failed to resend OTP';
      store.dispatch(setError(errorMessage));
      throw error;
    }
  },

  login: async (data: LoginData): Promise<AuthResponse> => {
    try {
      store.dispatch(setLoading(true));
      store.dispatch(clearError());
      const response = await api.post<AuthResponse>('/auth/login', {
        identifier: data.identifier,
        password: data.password,
        fcmToken: null // Web doesn't need FCM token
      });
      const { data: responseData } = response.data;
      if (responseData?.accessToken && responseData?.user) {
        store.dispatch(setAuthData({
          user: responseData.user,
          accessToken: responseData.accessToken,
        }));
      }
      store.dispatch(setLoading(false));
      return response.data;
    } catch (error: any) {
      store.dispatch(setLoading(false));
      const errorMessage = error?.response?.data?.message || 'Login failed';
      store.dispatch(setError(errorMessage));
      throw error;
    }
  },

  refresh: async () => {
    const response = await api.post('/auth/refresh', {});
    return response.data;
  },

  getCurrentUser: async () => {
    try {
      store.dispatch(setLoading(true));
      store.dispatch(clearError());
      const response = await api.get('/auth/me');
      const userData = response.data.data;
      if (userData) {
        const currentState = store.getState();
        store.dispatch(setAuthData({
          user: userData,
          accessToken: currentState.auth.accessToken,
        }));
      }
      store.dispatch(setLoading(false));
      return userData;
    } catch (error: any) {
      store.dispatch(setLoading(false));
      const errorMessage = error?.response?.data?.message || 'Failed to get user data';
      store.dispatch(setError(errorMessage));
      throw error;
    }
  },

  logout: async () => {
    await api.post('/auth/logout', {});
    store.dispatch(clearAuthData());
  },

  requestPasswordReset: async (data: ForgotPasswordData) => {
    try {
      store.dispatch(setLoading(true));
      store.dispatch(clearError());
      
      const response = await api.post('/auth/forgot-password', data);
      
      store.dispatch(setLoading(false));
      return response.data;
    } catch (error: any) {
      store.dispatch(setLoading(false));
      const errorMessage = error?.response?.data?.message || 'Failed to request password reset';
      store.dispatch(setError(errorMessage));
      throw error;
    }
  },

  resetPassword: async (data: ResetPasswordData) => {
    try {
      store.dispatch(setLoading(true));
      store.dispatch(clearError());
      
      const response = await api.post('/auth/reset-password', data);
      
      store.dispatch(setLoading(false));
      return response.data;
    } catch (error: any) {
      store.dispatch(setLoading(false));
      const errorMessage = error?.response?.data?.message || 'Failed to reset password';
      store.dispatch(setError(errorMessage));
      throw error;
    }
  },

  // Helper functions to get stored data
  getStoredToken: (): string | null => {
    try {
      return localStorage.getItem('accessToken');
    } catch (error) {
      console.error('Get stored token error:', error);
      return null;
    }
  },

  getStoredRefreshToken: (): string | null => {
    try {
      return localStorage.getItem('refreshToken');
    } catch (error) {
      console.error('Get stored refresh token error:', error);
      return null;
    }
  },

  getStoredUser: (): any => {
    try {
      const userData = localStorage.getItem('user');
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Get stored user error:', error);
      return null;
    }
  },

  // Initialize auth state from localStorage
  initializeAuth: () => {
    try {
      const accessToken = localStorage.getItem('accessToken');
      const refreshToken = localStorage.getItem('refreshToken');
      const userData = localStorage.getItem('user');
      
      if (accessToken && refreshToken && userData) {
        const user = JSON.parse(userData);
        store.dispatch(setAuthData({
          user,
          accessToken: accessToken as string,
          refreshToken: refreshToken as string
        }));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Initialize auth error:', error);
      return false;
    }
  },
};
