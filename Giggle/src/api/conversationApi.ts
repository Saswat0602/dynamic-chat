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
  getMessages: async (conversationId: number) => {
    try {
      const response = await api.get(`/conversations/${conversationId}/messages`);
      return response.data;
    } catch (error) {
      console.error('Error fetching messages:', error);
      throw error;
    }
  },
  sendMessage: async (conversationId: number, content: string, messageType: string = 'TEXT', replyToId?: number) => {
    try {
      const response = await api.post(`/conversations/${conversationId}/messages`, {
        content,
        messageType,
        replyToId,
      });
      return response.data;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  },
}; 