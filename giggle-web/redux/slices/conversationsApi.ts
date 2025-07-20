import { createApi, BaseQueryFn } from '@reduxjs/toolkit/query/react';
import api from '../../api/api';

const axiosBaseQuery = (): BaseQueryFn<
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
    getUserConversations: builder.query<any[], void>({
      query: () => ({ url: '/conversations', method: 'get' }),
      // Optionally transform response if needed
    }),
  }),
});

export const { useGetUserConversationsQuery } = conversationsApi;
