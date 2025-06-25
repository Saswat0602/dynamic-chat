import { createApi, BaseQueryFn } from '@reduxjs/toolkit/query/react';
import { RootState } from '../store';
import axios, { AxiosRequestConfig, AxiosError } from 'axios';

export interface MatchedContact {
  id: number;
  name: string;
  phoneNumber: string;
  profilePicture?: string;
  username?: string;
}
// const API_URL = 'http://192.168.36.79:5050'; //!-----GT MASTER
const API_URL = 'http://192.168.43.134:5050'; // !------SM-J6

// Custom base query that directly accesses Redux store
const customBaseQuery = (): BaseQueryFn<
  {
    url: string;
    method: AxiosRequestConfig['method'];
    data?: AxiosRequestConfig['data'];
    params?: AxiosRequestConfig['params'];
  },
  unknown,
  unknown
> => async ({ url, method, data, params }) => {
  try {
    // Get token directly from global store
    const globalStore = (global as any).__REDUX_STORE__;
    console.log('Global store available:', !!globalStore); // DEBUG
    
    if (!globalStore) {
      console.error('Global store not available!'); // DEBUG
      return {
        error: {
          status: 401,
          data: 'Store not available',
        },
      };
    }
    
    const token = globalStore?.getState()?.auth?.accessToken;
    console.log('Custom base query token:', token); // DEBUG
    console.log('Global store state:', globalStore?.getState()?.auth); // DEBUG
    
    const response = await axios({
      url: `${API_URL}${url}`,
      method,
      data,
      params,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    });
    
    return { data: response.data };
  } catch (axiosError) {
    const err = axiosError as AxiosError;
    console.error('Custom base query error:', err.response?.data); // DEBUG
    console.error('Error status:', err.response?.status); // DEBUG
    
    return {
      error: {
        status: err.response?.status,
        data: err.response?.data || err.message,
      },
    };
  }
};

export const contactsApi = createApi({
  reducerPath: 'contactsApi',
  baseQuery: customBaseQuery(),
  endpoints: (builder) => ({
    fetchMatchedContacts: builder.mutation<MatchedContact[], string[]>({
      query: (phoneNumbers) => ({
        url: '/contacts/match',
        method: 'POST',
        data: { phoneNumbers },
      }),
    }),
  }),
});

export const { useFetchMatchedContactsMutation } = contactsApi; 