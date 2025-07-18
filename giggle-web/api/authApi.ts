import api from './api';
import { store } from '@/redux/store';
import { setAuthData, clearAuthData } from '@/redux/slices/authSlice';
import type { RegisterData, LoginData, VerifyOTPData, AuthResponse, User } from '../../Giggle/src/types/authTypes';
// TODO: Move types to giggle-web/types/authTypes.ts for web-specific usage

export const authApi = {
  register: async (data: RegisterData): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/register', data);
    return response.data;
  },

  verifyOTP: async (data: VerifyOTPData): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/verify-otp', data);
    const { data: responseData } = response.data;
    if (responseData?.accessToken && responseData?.refreshToken && responseData?.user) {
      store.dispatch(setAuthData({
        user: responseData.user,
        accessToken: responseData.accessToken,
        refreshToken: responseData.refreshToken,
      }));
    }
    return response.data;
  },

  login: async (data: LoginData): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login', data);
    const { data: responseData } = response.data;
    if (responseData?.accessToken && responseData?.refreshToken && responseData?.user) {
      store.dispatch(setAuthData({
        user: responseData.user,
        accessToken: responseData.accessToken,
        refreshToken: responseData.refreshToken,
      }));
    }
    return response.data;
  },

  getCurrentUser: async (): Promise<User | null> => {
    const response = await api.get<AuthResponse>('/auth/me');
    const userData = response.data.data.user;
    if (userData) {
      store.dispatch(setAuthData({
        user: userData,
        accessToken: store.getState().auth.accessToken ?? '',
        refreshToken: store.getState().auth.refreshToken ?? '',
      }));
    }
    return userData;
  },

  logout: async () => {
    store.dispatch(clearAuthData());
  },

  resendOTP: async (email: string): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/resend-otp', { email });
    return response.data;
  },

  requestPasswordReset: async (email: string): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/forgot-password', { email });
    return response.data;
  },

  resetPassword: async (email: string, otp: string, newPassword: string): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/reset-password', {
      email,
      otp,
      newPassword,
    });
    return response.data;
  },
};
