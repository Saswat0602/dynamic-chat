// src/config.ts
// src/config.ts
import Config from 'react-native-config';

// Centralized environment configuration for the React Native app
export const API_BASE_URL = Config.API_BASE_URL || 'http://localhost:5050';
export const SOCKET_URL = `${API_BASE_URL}/chat`;
export const SOCKET_PATH = '/socket.io';
export const PERPLEXITY_API_KEY = Config.PERPLEXITY_API_KEY;


// const API_URL = 'http://192.168.36.79:5050'; //!-----GT MASTER
// const API_URL = 'http://192.168.43.134:5050'; // !------SM-J6
