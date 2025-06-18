import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  TextInput,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../utils/themeHelper';
import { useNavigation } from '@react-navigation/native';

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
  isSearchMode?: boolean;
  searchQuery?: string;
  onSearchChange?: (text: string) => void;
  onSearchClear?: () => void;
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
  isSearchMode = false,
  searchQuery = '',
  onSearchChange,
  onSearchClear,
}) => {
  const theme = useTheme();
  const navigation = useNavigation();

  const getGreeting = (): string => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const handleBackPress = () => {
    if (isSearchMode) {
      if (onSearchClear) {
        onSearchClear();
      }
    } else {
      if (onBackPress) {
        onBackPress();
      } else {
        navigation.goBack();
      }
    }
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
          {!isSearchMode ? (
            <>
              <View style={styles.leftSection}>
                {showBackButton && (
                  <TouchableOpacity
                    style={styles.backButton}
                    onPress={handleBackPress}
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
              {renderRightActions()}
            </>
          ) : (
            <View style={styles.searchContainer}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={handleBackPress}
                activeOpacity={0.7}
              >
                <MaterialIcons
                  name="arrow-back"
                  size={24}
                  color={theme.onSurface}
                />
              </TouchableOpacity>
              <View style={[styles.searchInputContainer, { backgroundColor: theme.surfaceVariant }]}>
                <MaterialIcons name="search" size={20} color={theme.onSurfaceVariant} />
                <TextInput
                  style={[styles.searchInput, { color: theme.onSurface }]}
                  placeholder="Search contacts..."
                  placeholderTextColor={theme.onSurfaceVariant}
                  value={searchQuery}
                  onChangeText={onSearchChange}
                  autoFocus={isSearchMode}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={onSearchClear} style={styles.clearButton}>
                    <MaterialIcons name="close" size={20} color={theme.onSurfaceVariant} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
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
    paddingTop: Platform.OS === 'ios' ? 44 : 12,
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
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    padding: 0,
  },
  clearButton: {
    padding: 4,
  },
});

export default CustomHeader;