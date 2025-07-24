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
          refreshToken: responseData.refreshToken,
        }));
        // Always store refreshToken in localStorage
        if (responseData.refreshToken) {
          localStorage.setItem('refreshToken', responseData.refreshToken);
        }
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
          refreshToken: responseData.refreshToken,
        }));
        // Always store refreshToken in localStorage
        if (responseData.refreshToken) {
          localStorage.setItem('refreshToken', responseData.refreshToken);
        }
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
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) throw new Error('No refresh token');
    const response = await api.post('/auth/refresh', {}, {
      headers: {
        Authorization: `Bearer ${refreshToken}`,
      },
    });
    const { accessToken, refreshToken: newRefreshToken, user } = response.data.data;
    store.dispatch(setAuthData({
      user,
      accessToken,
      refreshToken: newRefreshToken,
    }));
    if (newRefreshToken) {
      localStorage.setItem('refreshToken', newRefreshToken);
    }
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
    localStorage.removeItem('refreshToken');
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

  // On app start, always try to refresh
  tryRefreshOnInit: async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) throw new Error('No refresh token');
      const response = await api.post('/auth/refresh', { refreshToken });
      const { accessToken, refreshToken: newRefreshToken, user } = response.data.data;
      store.dispatch(setAuthData({
        user,
        accessToken,
        refreshToken: newRefreshToken,
      }));
      return true;
    } catch (error) {
      store.dispatch(clearAuthData());
      return false;
    }
  },
};
