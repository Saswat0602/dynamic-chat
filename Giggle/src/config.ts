// src/config.ts
// src/config.ts
import Config from 'react-native-config';

// Debug logging
console.log('All Config values:', Config);

export const API_BASE_URL = Config.API_BASE_URL || 'http://localhost:5050';
export const PERPLEXITY_API_KEY = Config.PERPLEXITY_API_KEY;

// Debug logging
console.log('API_BASE_URL:', API_BASE_URL);
console.log('PERPLEXITY_API_KEY:', PERPLEXITY_API_KEY ? 'Set' : 'Not set');


// const API_URL = 'http://192.168.36.79:5050'; //!-----GT MASTER
// const API_URL = 'http://192.168.43.134:5050'; // !------SM-J6
