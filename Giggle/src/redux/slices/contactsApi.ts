import { createApi, BaseQueryFn } from '@reduxjs/toolkit/query/react';
import axios, { AxiosRequestConfig, AxiosError } from 'axios';
import { API_BASE_URL } from '../../config';

export interface MatchedContact {
  id: number;
  name: string;
  phoneNumber: string;
  profilePicture?: string;
  username?: string;
}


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

    if (!globalStore) {
      return {
        error: {
          status: 401,
          data: 'Store not available',
        },
      };
    }

    const token = globalStore?.getState()?.auth?.accessToken;

    const response = await axios({
      url: `${API_BASE_URL}${url}`,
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
