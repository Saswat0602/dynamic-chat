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

api.interceptors.request.use(requestInterceptor);
api.interceptors.response.use(
  (response) => response,
  responseInterceptor
);

export default api;
