import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../utils/themeHelper';

interface CustomHeaderProps {
  screenName: string;
  showBackButton?: boolean;
  onBackPress?: () => void;
  onSettingsPress?: () => void;
  onSearchPress?: () => void;
  onMorePress?: () => void;
  subtitle?: string;
  rightActions?: 'default' | 'chat' | 'profile' | 'custom';
  customRightActions?: React.ReactNode;
  showGreeting?: boolean;
}

const CustomHeader: React.FC<CustomHeaderProps> = ({
  screenName,
  showBackButton = false,
  onBackPress,
  onSettingsPress,
  onSearchPress,
  onMorePress,
  subtitle,
  rightActions = 'default',
  customRightActions,
  showGreeting = false,
}) => {
  const theme = useTheme();

  const getGreeting = (): string => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const renderRightActions = () => {
    if (customRightActions) {
      return customRightActions;
    }

    switch (rightActions) {
      case 'chat':
        return (
          <View style={styles.rightActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={onSearchPress}
              activeOpacity={0.7}
            >
              <MaterialIcons name="search" size={24} color={theme.onSurface} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={onMorePress}
              activeOpacity={0.7}
            >
              <MaterialIcons name="more-vert" size={24} color={theme.onSurface} />
            </TouchableOpacity>
          </View>
        );
      
      case 'profile':
        return (
          <View style={styles.rightActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={onSettingsPress}
              activeOpacity={0.7}
            >
              <MaterialIcons name="settings" size={24} color={theme.onSurface} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={onMorePress}
              activeOpacity={0.7}
            >
              <MaterialIcons name="more-vert" size={24} color={theme.onSurface} />
            </TouchableOpacity>
          </View>
        );
      
      default:
        return (
          <View style={styles.rightActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={onSearchPress}
              activeOpacity={0.7}
            >
              <MaterialIcons name="search" size={24} color={theme.onSurface} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={onSettingsPress}
              activeOpacity={0.7}
            >
              <MaterialIcons name="settings" size={24} color={theme.onSurface} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={onMorePress}
              activeOpacity={0.7}
            >
              <MaterialIcons name="more-vert" size={24} color={theme.onSurface} />
            </TouchableOpacity>
          </View>
        );
    }
  };

  return (
    <>
      <View style={[styles.container, { backgroundColor: theme.surface }]}>
        <View style={[styles.shadow, { shadowColor: theme.onSurface }]} />
        <View style={styles.content}>
          <View style={styles.leftSection}>
            {showBackButton && (
              <TouchableOpacity
                style={styles.backButton}
                onPress={onBackPress}
                activeOpacity={0.7}
              >
                <MaterialIcons
                  name="arrow-back"
                  size={24}
                  color={theme.onSurface}
                />
              </TouchableOpacity>
            )}
            
            <View style={styles.titleContainer}>
              {showGreeting && (
                <Text style={[styles.greeting, { color: theme.onSurfaceVariant }]}>
                  {getGreeting()}
                </Text>
              )}
              <Text style={[styles.screenName, { color: theme.onSurface }]}>
                {screenName}
              </Text>
              {subtitle && (
                <Text style={[styles.subtitle, { color: theme.onSurfaceVariant }]}>
                  {subtitle}
                </Text>
              )}
            </View>
          </View>

          {/* Right Section */}
          {renderRightActions()}
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    zIndex: 1000,
  },
  shadow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 64,
    paddingTop: Platform.OS === 'ios' ? 44 : 12, // Account for status bar on iOS
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    marginRight: 16,
    padding: 4,
  },
  titleContainer: {
    flex: 1,
  },
  greeting: {
    fontSize: 13,
    fontWeight: '400',
    marginBottom: 2,
    letterSpacing: 0.25,
  },
  screenName: {
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 0.15,
    lineHeight: 24,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '400',
    marginTop: 2,
    letterSpacing: 0.4,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: 8,
    marginLeft: 4,
    borderRadius: 20,
  },
});

export default CustomHeader;