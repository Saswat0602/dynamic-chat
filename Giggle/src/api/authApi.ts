import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';
import { AuthResponse, LoginData, RegisterData, VerifyOTPData } from '../types/authTypes';

const TOKEN_KEY = '@auth_token';
const REFRESH_TOKEN_KEY = '@refresh_token';
const USER_KEY = '@user_data';

export const authApi = {
  register: async (data: RegisterData): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/register', data);
    return response.data;
  },

  verifyOTP: async (data: VerifyOTPData): Promise<AuthResponse> => {
    console.log('Verifying OTP with data:', data);
    const response = await api.post<AuthResponse>('/auth/verify-otp', data);
    console.log('OTP verification response:', response.data);
    // const { accessToken, refreshToken, user } = response.data;
    
    // // Store tokens and user data
    // await AsyncStorage.multiSet([
    //   [TOKEN_KEY, accessToken],
    //   [REFRESH_TOKEN_KEY, refreshToken],
    //   [USER_KEY, JSON.stringify(user)]
    // ]);
    
    return response.data;
  },

  resendOTP: async (email: string): Promise<{ status: string; message: string }> => {
    const response = await api.post<{ status: string; message: string }>('/auth/resend-otp', { email });
    return response.data;
  },

  login: async (data: LoginData): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login', data);
    const { accessToken, refreshToken, user } = response.data;

    // Store tokens and user data
    await AsyncStorage.multiSet([
      [TOKEN_KEY, accessToken],
      [REFRESH_TOKEN_KEY, refreshToken],
      [USER_KEY, JSON.stringify(user)]
    ]);

    return response.data;
  },

  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    const userData = response.data;
    
    // Update stored user data
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(userData));
    
    return userData;
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      // Clear stored data regardless of API call success
      await AsyncStorage.multiRemove([TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY]);
    }
  },

  requestPasswordReset: async (email: string) => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  resetPassword: async (email: string, otp: string, newPassword: string) => {
    const response = await api.post('/auth/reset-password', {
      email,
      otp,
      newPassword,
    });
    return response.data;
  },

  // Helper functions to get stored data
  getStoredToken: async () => {
    return await AsyncStorage.getItem(TOKEN_KEY);
  },

  getStoredRefreshToken: async () => {
    return await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
  },

  getStoredUser: async () => {
    const userData = await AsyncStorage.getItem(USER_KEY);
    return userData ? JSON.parse(userData) : null;
  },
};
