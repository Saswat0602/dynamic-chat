import api from './api';

// Fetch all conversations for the current user
export const fetchUserConversations = async () => {
  const response = await api.get('/conversations');
  return response.data;
}; 