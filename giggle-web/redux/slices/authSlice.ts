import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { User } from '@/types/authTypes';

interface AuthState {
  user: User | null;
  accessToken: string;
  refreshToken?: string;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  accessToken: '',
  refreshToken: '',
  isAuthenticated: false,
  isLoading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuthData: (
      state,
      action: PayloadAction<{
        user: User;
        accessToken: string;
        refreshToken?: string;
      }>
    ) => {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken || '';
      state.refreshToken = action.payload.refreshToken || '';
      state.isAuthenticated = !!action.payload.accessToken;
      state.error = null;
      if (action.payload.refreshToken) {
        localStorage.setItem('refreshToken', action.payload.refreshToken);
      }
    },
    clearAuthData: (state) => {
      state.user = null;
      state.accessToken = '';
      state.refreshToken = '';
      state.isAuthenticated = false;
      state.error = null;
      localStorage.removeItem('refreshToken');
    },
    updateUserData: (state, action: PayloadAction<User>) => {
      state.user = { ...state.user, ...action.payload };
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
});

export const {
  setAuthData,
  clearAuthData,
  updateUserData,
  setLoading,
  setError,
  clearError
} = authSlice.actions;
export default authSlice.reducer;
