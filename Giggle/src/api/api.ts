import axios from 'axios';
import { requestInterceptor, responseInterceptor } from './interceptors';

// const API_URL = 'http://192.168.16.79:5050'; 
const API_URL = 'http://192.168.16.79:5050'; 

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

export default api;
