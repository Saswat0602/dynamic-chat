import axios from 'axios';
import { requestInterceptor, responseInterceptor } from './interceptors';

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL
// http://localhost:5050

console.log("API_URL:", API_URL);

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  console.log('[API] Request:', config.method, config.url, config.withCredentials, config.headers, config.data);
  return requestInterceptor(config);
});

api.interceptors.response.use(
  (response) => {
    console.log('[API] Response:', response.config.url, response.status, response.data);
    return response;
  },
  (error) => {
    console.log('[API] Error:', error.config?.url, error.response?.status, error.response?.data);
    return responseInterceptor(error);
  }
);

export default api;
