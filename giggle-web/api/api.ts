import axios from 'axios';
import { requestInterceptor, responseInterceptor } from './interceptors';

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
console.log("API_URL:", API_URL);

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
  withCredentials: true, // Add this for CORS with credentials
});

api.interceptors.request.use((config) => {
  return requestInterceptor(config);
});

api.interceptors.response.use(
  (response) => {
    if (response.config.url?.includes('/auth/login') || response.config.url?.includes('/auth/verify-otp')) {
      const refreshToken = response.data?.data?.refreshToken;
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
      }
    }
    if (response.config.url?.includes('/auth/logout')) {
      localStorage.removeItem('refreshToken');
    }
    return response;
  },
  (error) => {
    return responseInterceptor(error);
  }
);

export default api;
