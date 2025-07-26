'use client';

import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { setScreenSize } from '@/redux/slices/uiSlice';

interface ScreenSizeProviderProps {
  children: React.ReactNode;
}

const ScreenSizeProvider: React.FC<ScreenSizeProviderProps> = ({ children }) => {
  const dispatch = useDispatch();

  useEffect(() => {
    // Function to update screen size
    const updateScreenSize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      dispatch(setScreenSize({ width, height }));
    };

    // Set initial screen size
    updateScreenSize();

    // Add event listener for window resize
    window.addEventListener('resize', updateScreenSize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', updateScreenSize);
    };
  }, [dispatch]);

  return <>{children}</>;
};

export default ScreenSizeProvider; 