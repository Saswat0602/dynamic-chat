import axios from 'axios';
import { requestInterceptor, responseInterceptor } from './interceptors';
import { API_BASE_URL } from '../config';

console.log(API_BASE_URL, "API_BASE_URL from config");

const api = axios.create({
  baseURL: API_BASE_URL,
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

export default api;
