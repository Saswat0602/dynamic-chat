import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { store } from '../redux/store';
import { setAuthData } from '../redux/slices/authSlice';

export interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export interface ErrorResponse {
  message: string;
}

// Attach ONLY the access token to each request
export const requestInterceptor = async (config: InternalAxiosRequestConfig) => {
  try {
    const state = store.getState();
    const token = state.auth.accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  } catch (error) {
    return Promise.reject(error);
  }
};

// Refresh token & retry logic
export const responseInterceptor = async (error: AxiosError): Promise<never> => {
  const originalRequest = error.config as CustomAxiosRequestConfig;

  if (!error.response) {
    return Promise.reject({
      message: 'Network error. Please check your internet connection.',
    } as ErrorResponse);
  }

  // List of endpoints that should NOT trigger refresh logic
  const publicEndpoints = [
    '/auth/login',
    '/auth/register',
    '/auth/verify-otp',
    '/auth/forgot-password',
    '/auth/reset-password',
    // add any other public endpoints here
  ];

  // If the request is for a public endpoint, just return the error
  if (publicEndpoints.some(endpoint => originalRequest.url?.includes(endpoint))) {
    // Try to return the backend error message if available
    const backendMessage = (error.response.data as any)?.message;
    const data = error.response.data;
    if (data && typeof data === 'object') {
      return Promise.reject({
        message: backendMessage || 'An error occurred',
        ...data
      });
    } else {
      return Promise.reject({
        message: backendMessage || 'An error occurred'
      });
    }
  }

  // If access token expired (401), try to refresh ONCE
  if (error.response.status === 401 && !originalRequest._retry) {
    originalRequest._retry = true;

    try {
      // Use the refresh token to get a new access token
      const refreshToken = await AsyncStorage.getItem('@refresh_token');
      if (!refreshToken) throw new Error('No refresh token available');

      const refreshResponse = await axios.post(`${originalRequest.baseURL}/auth/refresh`, {
        refreshToken,
      });

      // Handle both possible response formats
      let accessToken, newRefreshToken;
      if (refreshResponse.data && refreshResponse.data.accessToken && refreshResponse.data.refreshToken) {
        accessToken = refreshResponse.data.accessToken;
        newRefreshToken = refreshResponse.data.refreshToken;
      } else if (refreshResponse.data && refreshResponse.data.data && refreshResponse.data.data.accessToken && refreshResponse.data.data.refreshToken) {
        accessToken = refreshResponse.data.data.accessToken;
        newRefreshToken = refreshResponse.data.data.refreshToken;
      } else {
        throw new Error('Invalid refresh response format');
      }

      // Store new tokens
      await AsyncStorage.setItem('@auth_token', accessToken);
      await AsyncStorage.setItem('@refresh_token', newRefreshToken);

      // Update Redux store with new tokens and current user
      const state = store.getState();
      const user = state.auth.user;
      store.dispatch(setAuthData({
        user,
        accessToken,
        refreshToken: newRefreshToken,
      }));

      // Update global store reference
      if (typeof global !== 'undefined') {
        (global as any).__REDUX_STORE__ = store;
      }

      // Retry the original request with the new access token
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return axios(originalRequest);
    } catch (refreshError) {
      // If refresh fails, clear tokens and force re-login
      await AsyncStorage.multiRemove(['@auth_token', '@refresh_token']);
      return Promise.reject({
        message: 'Session expired. Please login again.',
      } as ErrorResponse);
    }
  }

  return Promise.reject({
    message: (error.response?.data as any)?.message || 'An error occurred',
  } as ErrorResponse);
};
