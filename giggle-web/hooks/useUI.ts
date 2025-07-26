import { useSelector } from 'react-redux';
import type { RootState } from '@/redux/store';

export const useUI = () => {
  const ui = useSelector((state: RootState) => state.ui);
  
  return {
    isMobile: ui.isMobile,
    screenWidth: ui.screenWidth,
    screenHeight: ui.screenHeight,
  };
}; 