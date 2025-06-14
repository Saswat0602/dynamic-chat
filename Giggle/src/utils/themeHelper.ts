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
  surfaceContainer: '#FAFAFA',
  
  // Text colors
  onSurface: '#000000',
  onSurfaceVariant: '#666666',
  onPrimary: '#FFFFFF',
  onSecondary: '#FFFFFF',
  onBackground: '#1C1C1E',
  
  // Border and divider colors
  outline: '#E5E5EA',
  border: '#E5E5EA',
  divider: '#E5E5EA',
  
  // Status colors
  error: '#FF3B30',
  onError: '#FFFFFF',
  success: '#34C759',
  onSuccess: '#FFFFFF',
  warning: '#FF9500',
  onWarning: '#FFFFFF',
  info: '#007AFF',
  onInfo: '#FFFFFF',
  
  // Input colors
  inputBackground: '#F2F2F7',
  placeholder: '#8E8E93',
  
  // Tab bar colors
  tabBarBackground: '#FFFFFF',
  tabBarActive: '#007AFF',
  tabBarInactive: '#8E8E93',
  
  // Shadow colors
  shadow: 'rgba(0, 0, 0, 0.1)',
  shadowLight: 'rgba(0, 0, 0, 0.05)',
  shadowMedium: 'rgba(0, 0, 0, 0.15)',
  shadowHeavy: 'rgba(0, 0, 0, 0.25)',
  
  // Overlay colors
  overlay: 'rgba(0, 0, 0, 0.5)',
  overlayLight: 'rgba(0, 0, 0, 0.3)',
  
  // Card colors
  card: '#FFFFFF',
  cardVariant: '#F8F9FA',
  
  // Action colors
  accent: '#FF6B6B',
  onAccent: '#FFFFFF',
  
  // Interactive states
  pressed: 'rgba(0, 0, 0, 0.1)',
  focused: 'rgba(0, 122, 255, 0.1)',
  selected: 'rgba(0, 122, 255, 0.15)',
  disabled: '#D1D1D6',
  onDisabled: '#8E8E93',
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
  surfaceContainer: '#1E1E1E',
  
  // Text colors
  onSurface: '#FFFFFF',
  onSurfaceVariant: '#EBEBF5',
  onPrimary: '#FFFFFF',
  onSecondary: '#FFFFFF',
  onBackground: '#FFFFFF',
  
  // Border and divider colors
  outline: '#38383A',
  border: '#38383A',
  divider: '#38383A',
  
  // Status colors
  error: '#FF453A',
  onError: '#FFFFFF',
  success: '#32D74B',
  onSuccess: '#FFFFFF',
  warning: '#FF9F0A',
  onWarning: '#000000',
  info: '#0A84FF',
  onInfo: '#FFFFFF',
  
  // Input colors
  inputBackground: '#2C2C2E',
  placeholder: '#8E8E93',
  
  // Tab bar colors
  tabBarBackground: '#1C1C1E',
  tabBarActive: '#0A84FF',
  tabBarInactive: '#8E8E93',
  
  // Shadow colors
  shadow: 'rgba(0, 0, 0, 0.3)',
  shadowLight: 'rgba(0, 0, 0, 0.2)',
  shadowMedium: 'rgba(0, 0, 0, 0.4)',
  shadowHeavy: 'rgba(0, 0, 0, 0.6)',
  
  // Overlay colors
  overlay: 'rgba(0, 0, 0, 0.7)',
  overlayLight: 'rgba(0, 0, 0, 0.5)',
  
  // Card colors
  card: '#1C1C1E',
  cardVariant: '#2C2C2E',
  
  // Action colors
  accent: '#FF6B6B',
  onAccent: '#FFFFFF',
  
  // Interactive states
  pressed: 'rgba(255, 255, 255, 0.1)',
  focused: 'rgba(10, 132, 255, 0.2)',
  selected: 'rgba(10, 132, 255, 0.25)',
  disabled: '#48484A',
  onDisabled: '#8E8E93',
};

export const useTheme = () => {
  const colorScheme = useColorScheme();
  return colorScheme === 'dark' ? DARK_THEME : LIGHT_THEME;
};

// Helper function to get theme-aware colors
export const getThemeColor = (colorScheme:any, lightColor:any, darkColor:any) => {
  return colorScheme === 'dark' ? darkColor : lightColor;
};

// Helper function for elevation/shadow styles
export const getElevationStyle = (theme:any, level = 1) => {
  const elevations :any = {
    1: {
      elevation: 1,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
    },
    2: {
      elevation: 2,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
    },
    3: {
      elevation: 3,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.2,
      shadowRadius: 6,
    },
    4: {
      elevation: 4,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
    },
  };
  
  return elevations[level] || elevations[1];
};

// For backward compatibility
export const PROFILE_COLORS = LIGHT_THEME;