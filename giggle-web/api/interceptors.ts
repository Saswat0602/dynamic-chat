import { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { clearAuthData } from '@/redux/slices/authSlice';

export interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export interface ErrorResponse {
  message: string;
}

export const requestInterceptor = (config: InternalAxiosRequestConfig) => {
  try {
    // Access store from window if available (client-side only)
    const store = typeof window !== 'undefined' ? (window as any).__REDUX_STORE__ : null;
    const state = store?.getState();
    const token = state?.auth?.accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // For refresh endpoint, attach refreshToken from localStorage if not present
    if (config.url?.includes('/auth/refresh') && (!config.data || !config.data.refreshToken)) {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        config.data = { ...(typeof config.data === 'object' ? config.data : {}), refreshToken };
      }
    }
    return config;
  } catch (error) {
    return Promise.reject(error);
  }
};

export const responseInterceptor = async (error: AxiosError): Promise<never> => {
  const originalRequest = error.config as CustomAxiosRequestConfig;

  if (!error.response) {
    return Promise.reject({
      message: 'Network error. Please check your internet connection.',
    } as ErrorResponse);
  }

  const publicEndpoints = [
    '/auth/login',
    '/auth/register',
    '/auth/verify-otp',
    '/auth/forgot-password',
    '/auth/reset-password',
    '/auth/resend-otp',
  ];

  if (publicEndpoints.some(endpoint => originalRequest.url?.includes(endpoint))) {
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

  // If access token expired (401), clear auth data
  if (error.response.status === 401 && !originalRequest._retry) {
    originalRequest._retry = true;
    // Access store from window if available (client-side only)
    const store = typeof window !== 'undefined' ? (window as any).__REDUX_STORE__ : null;
    if (store) {
      store.dispatch(clearAuthData());
    }
    return Promise.reject({
      message: 'Session expired. Please login again.',
    } as ErrorResponse);
  }

  return Promise.reject({
    message: (error.response?.data as any)?.message || 'An error occurred',
  } as ErrorResponse);
};
