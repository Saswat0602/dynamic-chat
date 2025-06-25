import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import { contactsApi } from './slices/contactsApi';
import { conversationsApi } from './slices/conversationsApi';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    [contactsApi.reducerPath]: contactsApi.reducer,
    [conversationsApi.reducerPath]: conversationsApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(contactsApi.middleware, conversationsApi.middleware),
});

// Make store globally accessible for interceptors
if (typeof global !== 'undefined') {
  (global as any).__REDUX_STORE__ = store;
}

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export default store;
