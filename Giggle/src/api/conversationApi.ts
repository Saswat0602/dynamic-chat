import api from './api';

export const conversationApi = {
  createOrGetPersonalConversation: async (targetUserId: number) => {
    console.log(targetUserId,"targetUserId")
    try {
      const response = await api.post('/conversations/personal', { targetUserId });
      return response.data;
    } catch (error) {
      console.error('Error creating or getting personal conversation:', error);
      throw error;
    }
  },
}; 