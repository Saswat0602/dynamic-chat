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
  getMessages: async (conversationId: number, cursor?: number, limit: number = 100) => {
    try {
      const params = new URLSearchParams();
      if (cursor) params.append('cursor', cursor.toString());
      if (limit) params.append('limit', limit.toString());
      const response = await api.get(`/conversations/${conversationId}/messages?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching messages:', error);
      return { messages: [], hasMore: false, nextCursor: null };
    }
  },
  sendMessage: async (conversationId: number, content: string, messageType: string = 'TEXT', clientMessageId?: string, replyToId?: number) => {
    try {
      let type = (typeof messageType === 'string' ? messageType : String(messageType)).toUpperCase();
      const response = await api.post(`/conversations/${conversationId}/messages`, {
        content,
        messageType: type,
        replyToId,
        clientMessageId,
      });
      return response.data;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  },
}; 