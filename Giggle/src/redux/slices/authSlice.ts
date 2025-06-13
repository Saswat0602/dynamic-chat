import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authApi } from '../../api/authApi';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = '@auth_token';
const REFRESH_TOKEN_KEY = '@refresh_token';
const USER_KEY = '@user_data';

interface AuthState {
  user: any | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoaded: boolean;
  isAuthenticated: boolean;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isLoaded: false,
  isAuthenticated: false,
};

// Load from AsyncStorage when app starts
export const initializeAuth = createAsyncThunk('auth/initialize', async () => {
  try {
    const [token, refresh, user] = await Promise.all([
      AsyncStorage.getItem(TOKEN_KEY),
      AsyncStorage.getItem(REFRESH_TOKEN_KEY),
      AsyncStorage.getItem(USER_KEY),
    ]);

    return {
      accessToken: token,
      refreshToken: refresh,
      user: user ? JSON.parse(user) : null,
      isAuthenticated: !!token,
    };
  } catch (error) {
    console.error('Error initializing auth state:', error);
    return {
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
    };
  }
});

// Helper function to store auth data
const storeAuthData = async (user: any, accessToken: string, refreshToken: string) => {
  try {
    await AsyncStorage.multiSet([
      [TOKEN_KEY, accessToken],
      [REFRESH_TOKEN_KEY, refreshToken],
      [USER_KEY, JSON.stringify(user)],
    ]);
  } catch (error) {
    console.error('Error storing auth data:', error);
  }
};

// Helper function to clear auth data
const clearStoredAuthData = async () => {
  try {
    // Remove items individually instead of using multiRemove
    await AsyncStorage.removeItem(TOKEN_KEY);
    await AsyncStorage.removeItem(REFRESH_TOKEN_KEY);
    await AsyncStorage.removeItem(USER_KEY);
  } catch (error) {
    console.error('Error clearing auth data:', error);
  }
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuthData: (state, action) => {
      const { user, accessToken, refreshToken } = action.payload;
      state.user = user;
      state.accessToken = accessToken;
      state.refreshToken = refreshToken;
      state.isAuthenticated = !!accessToken;
      
      // Only store in AsyncStorage if values are not null
      if (accessToken && refreshToken && user) {
        storeAuthData(user, accessToken, refreshToken);
      }
    },
    clearAuthData: (state) => {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      // Clear from AsyncStorage
      clearStoredAuthData();
    },
    updateUserData: (state, action) => {
      state.user = action.payload;
      // Update user data in AsyncStorage
      if (state.accessToken && state.refreshToken) {
        storeAuthData(action.payload, state.accessToken, state.refreshToken);
      }
    },
  },
  extraReducers: builder => {
    builder
      .addCase(initializeAuth.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.accessToken = action.payload.accessToken;
        state.refreshToken = action.payload.refreshToken;
        state.isAuthenticated = action.payload.isAuthenticated;
        state.isLoaded = true;
      })
      .addCase(initializeAuth.rejected, (state) => {
        state.isLoaded = true;
        // Clear state if initialization fails
        state.user = null;
        state.accessToken = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
      });
  },
});

export const { setAuthData, clearAuthData, updateUserData } = authSlice.actions;

export default authSlice.reducer;
