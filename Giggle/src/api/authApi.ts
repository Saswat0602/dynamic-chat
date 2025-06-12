import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestInterceptor, responseInterceptor } from './interceptors';

const API_URL = 'http://192.168.220.79:5050'; 

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

api.interceptors.request.use(requestInterceptor);

api.interceptors.response.use(
  (response) => response,
  responseInterceptor
);

export interface RegisterData {
  email: string;
  password: string;
  name: string;
}

export interface RegisterResponse {
  message: string;
  userId: number;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface VerifyOTPData {
  email: string;
  otp: string;
}

export interface AuthResponse {
  message: string;
  accessToken: string;
  refreshToken: string;
  user: {
    id: number;
    email: string;
  };
}

export const authApi = {
  // Register new user
  register: async (data: RegisterData): Promise<RegisterResponse> => {
    console.log('Making request to:', `${API_URL}/auth/register`);
    console.log('Request data:', data);
    const response = await api.post<RegisterResponse>('/auth/register', data);
    console.log(response,"response=======")
    return response.data;
  },

  // Verify OTP
  verifyOTP: async (data: VerifyOTPData) => {
    const response = await api.post('/auth/verify-otp', data);
    return response.data;
  },

  // Login user
  login: async (data: LoginData) => {
    const response = await api.post<AuthResponse>('/auth/login', data);
    const { accessToken, refreshToken } = response.data;
    
    // Store tokens
    await AsyncStorage.setItem('accessToken', accessToken);
    await AsyncStorage.setItem('refreshToken', refreshToken);
    
    return response.data;
  },

  // Get current user profile
  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  // Logout user
  logout: async () => {
    await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
  },

  // Request password reset
  requestPasswordReset: async (email: string) => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  // Reset password with OTP
  resetPassword: async (email: string, otp: string, newPassword: string) => {
    const response = await api.post('/auth/reset-password', {
      email,
      otp,
      newPassword,
    });
    return response.data;
  },
};
