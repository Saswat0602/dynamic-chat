import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface ErrorResponse {
  message: string;
}

// Request interceptor
export const requestInterceptor = async (config: InternalAxiosRequestConfig) => {
  try {
    const token = await AsyncStorage.getItem('accessToken');
    if (token) {
    config.headers.Authorization = `Bearer ${token}`
    }
    return config;
  } catch (error) {
    return Promise.reject(error);
  }
};

export const responseInterceptor = async (error: AxiosError): Promise<never> => {
  const originalRequest = error.config as CustomAxiosRequestConfig;
  console.log(error,"error=====")
  
  if (!error.response) {
    console.error('Network Error:', error.message);
    return Promise.reject({
      message: 'Network error. Please check your internet connection.'
    } as ErrorResponse);
  }

  if (error.response.status === 401 && originalRequest && !originalRequest._retry) {
    originalRequest._retry = true;

    try {
      const refreshToken = await AsyncStorage.getItem('refreshToken');
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await axios.post(`${originalRequest.baseURL}/auth/refresh`, {
        refreshToken
      });

      const { accessToken, refreshToken: newRefreshToken } = response.data;

      await AsyncStorage.setItem('accessToken', accessToken);
      await AsyncStorage.setItem('refreshToken', newRefreshToken);

      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return axios(originalRequest);
    } catch (refreshError) {
      await AsyncStorage.multiRemove(['accessToken', 'refreshToken']);
      return Promise.reject({
        message: 'Session expired. Please login again.'
      } as ErrorResponse);
    }
  }

  // Handle other errors
  return Promise.reject({
    message: error.response?.data?.message || 'An error occurred'
  } as ErrorResponse);
}; 