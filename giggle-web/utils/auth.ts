import { useDispatch } from 'react-redux';
import { clearAuthData } from '@/redux/slices/authSlice';

export const useLogout = () => {
  const dispatch = useDispatch();

  const logout = () => {
    dispatch(clearAuthData());
    // Hard redirect, replaces current history entry
    if (typeof window !== 'undefined') {
      window.location.replace('/auth');
    }
  };

  return logout;
}; 