import { createApi, BaseQueryFn } from '@reduxjs/toolkit/query/react';
import api from '../../api/api';

export interface UserSummary {
  id: number;
  username: string;
  name: string;
  phoneNumber: string;
  profilePicture?: string;
  lastSeen?: string;
  isOnline: boolean;
  bio?: string;
  statusMessage?: string;
}

export interface Chat {
  id: number;
  name: string;
  lastMessage: string;
  lastMessageObj?: any;
  time: string;
  unread: number;
  avatar?: string;
  status: 'online' | 'offline' | 'away';
  type: 'personal' | 'group';
  isGroup?: boolean;
  otherUser?: UserSummary;
}

const axiosBaseQuery =
  (): BaseQueryFn<
    { url: string; method?: string; data?: any },
    unknown,
    unknown
  > =>
  async ({ url, method = 'get', data }) => {
    try {
      const response = await api({ url, method, data });
      return { data: response.data };
    } catch (error: any) {
      return { error: error.response?.data || error.message };
    }
  };

export const conversationsApi = createApi({
  reducerPath: 'conversationsApi',
  baseQuery: axiosBaseQuery(),
  endpoints: (builder) => ({
    getUserConversations: builder.query<Chat[], void>({
      query: () => ({ url: '/conversations', method: 'get' }),
      transformResponse: (conversations: any[]) => {
        console.log('📦 All Conversations:', conversations);

        return conversations.map((conv: any, index: number) => {
          console.log(`🔍 Conversation #${index + 1}:`, conv);

          return {
            id: conv.id,
            name: conv.isGroup ? conv.name : (conv.otherUser?.name || 'Unknown'),
            lastMessage: conv.lastMessage?.content || '',
            lastMessageObj: conv.lastMessage || null,
            time: conv.lastMessage?.createdAt
              ? new Date(conv.lastMessage.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '',
            unread: conv.unread || 0,
            avatar: conv.isGroup
              ? conv.icon
              : conv.otherUser?.profilePicture,
            status: conv.isGroup
              ? 'offline'
              : conv.otherUser?.isOnline
              ? 'online'
              : 'offline',
            type: conv.isGroup ? 'group' : 'personal',
            isGroup: conv.isGroup,
            otherUser: conv.otherUser,
          };
        });
      },
    }),
  }),
});


export const { useGetUserConversationsQuery } = conversationsApi; 