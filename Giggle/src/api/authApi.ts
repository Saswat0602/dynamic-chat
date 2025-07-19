import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';
import { AuthResponse, LoginData, RegisterData, VerifyOTPData } from '../types/authTypes';
import { store } from '../redux/store';
import { setAuthData, clearAuthData } from '../redux/slices/authSlice';
import { getFCMToken } from '../utils/fcm';

const TOKEN_KEY = '@auth_token';
const REFRESH_TOKEN_KEY = '@refresh_token';
const USER_KEY = '@user_data';

export const authApi = {
  register: async (data: RegisterData): Promise<AuthResponse> => {
    try {
      const response = await api.post<AuthResponse>('/auth/register', {
        ...data,
        phoneNumber: data.phoneNumber || null,
      });
      return response.data;
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  },

  verifyOTP: async (data: VerifyOTPData): Promise<AuthResponse> => {
    try {
      const fcmToken = await getFCMToken();
      const response = await api.post<AuthResponse>('/auth/verify-otp', {
        ...data,
        fcmToken
      });
      const { data: responseData } = response.data;
      if (responseData?.accessToken && responseData?.refreshToken && responseData?.user) {
        // Store in Redux
        store.dispatch(setAuthData({
          user: responseData.user,
          accessToken: responseData.accessToken,
          refreshToken: responseData.refreshToken
        }));
      }
      
      return response.data;
    } catch (error) {
      console.error('OTP verification error:', error);
      throw error;
    }
  },

  resendOTP: async (email: string): Promise<{ status: string; message: string }> => {
    try {
      const response = await api.post<{ status: string; message: string }>('/auth/resend-otp', { email });
      return response.data;
    } catch (error) {
      console.error('Resend OTP error:', error);
      throw error;
    }
  },

  login: async (data: LoginData): Promise<AuthResponse> => {
    try {
      const fcmToken = await getFCMToken();
      console.log(fcmToken,"fcmToken=========")
      const response = await api.post<AuthResponse>('/auth/login', {
        identifier: data.identifier,
        password: data.password,
        fcmToken
      });
      console.log(response,"response========")
      const { data: responseData } = response.data;
      
      if (responseData?.accessToken && responseData?.refreshToken && responseData?.user) {
        // Store in Redux
        store.dispatch(setAuthData({
          user: responseData.user,
          accessToken: responseData.accessToken,
          refreshToken: responseData.refreshToken
        }));
      }
      console.log(response.data,"response.data====")

      return response.data;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  },

  getCurrentUser: async () => {
    try {
      const response = await api.get('/auth/me');
      const userData = response.data.data;
      
      if (userData) {
        // Update user data in Redux
        store.dispatch(setAuthData({
          user: userData,
          accessToken: store.getState().auth.accessToken,
          refreshToken: store.getState().auth.refreshToken
        }));
      }
      
      return userData;
    } catch (error) {
      console.error('Get current user error:', error);
      throw error;
    }
  },

  logout: async () => {
    try {
      // Clear AsyncStorage
      await AsyncStorage.multiRemove([TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY]);
      
      // Clear from Redux
      store.dispatch(clearAuthData());
    } catch (error) {
      console.error('Error during logout:', error);
    }
  },

  requestPasswordReset: async (email: string) => {
    try {
      const response = await api.post('/auth/forgot-password', { email });
      return response.data;
    } catch (error) {
      console.error('Password reset request error:', error);
      throw error;
    }
  },

  resetPassword: async (email: string, otp: string, newPassword: string) => {
    try {
      const response = await api.post('/auth/reset-password', {
        email,
        otp,
        newPassword,
      });
      return response.data;
    } catch (error) {
      console.error('Password reset error:', error);
      throw error;
    }
  },

  // Helper functions to get stored data
  getStoredToken: async () => {
    try {
      return await AsyncStorage.getItem(TOKEN_KEY);
    } catch (error) {
      console.error('Get stored token error:', error);
      return null;
    }
  },

  getStoredRefreshToken: async () => {
    try {
      return await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
    } catch (error) {
      console.error('Get stored refresh token error:', error);
      return null;
    }
  },

  getStoredUser: async () => {
    try {
      const userData = await AsyncStorage.getItem(USER_KEY);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Get stored user error:', error);
      return null;
    }
  },

  refresh: async () => {
    const refreshToken = await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
    if (!refreshToken) throw new Error('No refresh token');
    const response = await api.post('/auth/refresh', { refreshToken });
    const { accessToken, refreshToken: newRefreshToken, user } = response.data.data;
    await AsyncStorage.setItem(REFRESH_TOKEN_KEY, newRefreshToken);
    store.dispatch(setAuthData({ user, accessToken, refreshToken: newRefreshToken }));
    return response.data;
  },
};
