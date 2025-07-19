import axios from 'axios';
import { requestInterceptor, responseInterceptor } from './interceptors';

// const API_URL = 'http://192.168.36.79:5050'; //!-----GT MASTER
const API_URL = 'http://192.168.43.134:5050'; // !------SM-J6

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    'x-mobile-client': 'true', // Always identify as mobile client
  },
  timeout: 10000,
});

api.interceptors.request.use(requestInterceptor);
api.interceptors.response.use(
  (response) => response,
  responseInterceptor
);

export default api;
