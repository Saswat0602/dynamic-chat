import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { RootState } from '../store';

export interface MatchedContact {
  id: number;
  name: string;
  phoneNumber: string;
  profilePicture?: string;
  username?: string;
}
// const API_URL = 'http://192.168.36.79:5050'; //!-----GT MASTER
const API_URL = 'http://192.168.43.134:5050'; // !------SM-J6

export const contactsApi = createApi({
  reducerPath: 'contactsApi',
  baseQuery: fetchBaseQuery({
    baseUrl: API_URL, // TODO: Use env/config
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as RootState;
      const token = state.auth.accessToken;
      console.log('RTK Query prepareHeaders token:', token); // DEBUG
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  endpoints: (builder) => ({
    fetchMatchedContacts: builder.mutation<MatchedContact[], string[]>({
      query: (phoneNumbers) => ({
        url: '/contacts/match',
        method: 'POST',
        body: { phoneNumbers },
      }),
    }),
  }),
});

export const { useFetchMatchedContactsMutation } = contactsApi; 