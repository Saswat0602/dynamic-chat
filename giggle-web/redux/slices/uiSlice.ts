import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UIState {
  isMobile: boolean;
  screenWidth: number;
  screenHeight: number;
}

const initialState: UIState = {
  isMobile: false,
  screenWidth: 0,
  screenHeight: 0,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setScreenSize: (state, action: PayloadAction<{ width: number; height: number }>) => {
      state.screenWidth = action.payload.width;
      state.screenHeight = action.payload.height;
      state.isMobile = action.payload.width <= 768;
    },
    setMobile: (state, action: PayloadAction<boolean>) => {
      state.isMobile = action.payload;
    },
  },
});

export const { setScreenSize, setMobile } = uiSlice.actions;
export default uiSlice.reducer; 