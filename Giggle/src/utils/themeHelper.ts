import { useColorScheme } from 'react-native';

export const LIGHT_THEME = {
  primary: '#5AC8FA', 
  primaryVariant: '#4A9FCC', // Darker variant of primary
  primaryGradient: ['#5AC8FA', '#007AFF'], 
  secondary: '#5856D6',
  primaryContainer: '#E3F2FD', // Light blue background for primary elements
  
  // Background colors
  background: '#F2F2F7',
  surface: '#FFFFFF',
  surfaceVariant: '#F2F2F7',
  
  // Text colors
  onSurface: '#000000',
  onSurfaceVariant: '#666666',
  onPrimary: '#FFFFFF',
  
  // Border and divider colors
  outline: '#E5E5EA',
  border: '#E5E5EA',
  
  // Status colors
  error: '#FF3B30',
  success: '#34C759',
  warning: '#FF9500',
  
  // Input colors
  inputBackground: '#F2F2F7',
  placeholder: '#8E8E93',
  
  // Tab bar colors
  tabBarBackground: '#FFFFFF',
  tabBarActive: '#007AFF',
  tabBarInactive: '#8E8E93',
  
  // Shadow colors
  shadow: 'rgba(0, 0, 0, 0.1)',
};

export const DARK_THEME = {
  // Primary colors
  primary: '#64b5f6',
  primaryVariant: '#4A8BC2', // Darker variant of primary
  primaryGradient: ['#64b5f6', '#1976d2'],
  secondary: '#5E5CE6',
  primaryContainer: '#1A237E', // Dark blue background for primary elements
  
  // Background colors
  background: '#000000',
  surface: '#1C1C1E',
  surfaceVariant: '#2C2C2E',
  
  // Text colors
  onSurface: '#FFFFFF',
  onSurfaceVariant: '#EBEBF5',
  onPrimary: '#FFFFFF',
  
  // Border and divider colors
  outline: '#38383A',
  border: '#38383A',
  
  // Status colors
  error: '#FF453A',
  success: '#32D74B',
  warning: '#FF9F0A',
  
  // Input colors
  inputBackground: '#2C2C2E',
  placeholder: '#8E8E93',
  
  // Tab bar colors
  tabBarBackground: '#1C1C1E',
  tabBarActive: '#0A84FF',
  tabBarInactive: '#8E8E93',
  
  // Shadow colors
  shadow: 'rgba(0, 0, 0, 0.3)',
};

export const useTheme = () => {
  const colorScheme = useColorScheme();
  return colorScheme === 'dark' ? DARK_THEME : LIGHT_THEME;
};

// For backward compatibility
export const PROFILE_COLORS = LIGHT_THEME;