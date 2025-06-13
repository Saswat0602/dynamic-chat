import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authApi } from '../../api/authApi';

interface AuthState {
  user: any | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoaded: boolean;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isLoaded: false, // To check if we've initialized from AsyncStorage
};

// Load from AsyncStorage when app starts
export const initializeAuth = createAsyncThunk('auth/initialize', async () => {
  const [token, refresh, user] = await Promise.all([
    authApi.getStoredToken(),
    authApi.getStoredRefreshToken(),
    authApi.getStoredUser(),
  ]);

  return {
    accessToken: token,
    refreshToken: refresh,
    user,
  };
});

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuthData: (state, action) => {
      const { user, accessToken, refreshToken } = action.payload;
      state.user = user;
      state.accessToken = accessToken;
      state.refreshToken = refreshToken;
    },
    clearAuthData: (state) => {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
    },
  },
  extraReducers: builder => {
    builder.addCase(initializeAuth.fulfilled, (state, action) => {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      state.isLoaded = true;
    });
  },
});

export const { setAuthData, clearAuthData } = authSlice.actions;

export default authSlice.reducer;
