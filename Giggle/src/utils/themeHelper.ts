import { useColorScheme } from 'react-native';

export const LIGHT_THEME = {
  primary: '#007AFF',
  background: '#F2F2F7',
  surface: '#FFFFFF',
  surfaceVariant: '#F2F2F7',
  onSurface: '#000000',
  onSurfaceVariant: '#666666',
  outline: '#E5E5EA',
  error: '#FF3B30',
  success: '#34C759',
};

export const DARK_THEME = {
  primary: '#0A84FF',
  background: '#000000',
  surface: '#1C1C1E',
  surfaceVariant: '#2C2C2E',
  onSurface: '#FFFFFF',
  onSurfaceVariant: '#EBEBF5',
  outline: '#38383A',
  error: '#FF453A',
  success: '#32D74B',
};

export const useTheme = () => {
  const colorScheme = useColorScheme();
  return colorScheme === 'dark' ? DARK_THEME : LIGHT_THEME;
};

// For backward compatibility
export const PROFILE_COLORS = LIGHT_THEME;
