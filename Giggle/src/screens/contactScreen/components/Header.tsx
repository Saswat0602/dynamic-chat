import React from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { HeaderProps } from '../../../types/contactScreenTypes';
import { useTheme } from '../../../utils/themeHelper';
import { useNavigation } from '@react-navigation/native';
import { createStyles } from '../ContactScree.style';

export const Header: React.FC<HeaderProps> = React.memo(({
  isSearchMode,
  searchQuery,
  onSearchPress,
  onBackPress,
  onMenuPress,
  onSearchChange,
  onSearchClear,
}) => {
  const theme = useTheme();
  const navigation = useNavigation();
  const styles = createStyles(theme);

  const handleBackPress = () => {
    console.log("called")
    if (isSearchMode) {
      onSearchClear();
      onBackPress();
    } else {
      navigation.goBack();
    }
  };

  const handleSearchPress = () => {
    onSearchPress();
  };

  return (
    // <View style={[styles.headerContainer, { backgroundColor: theme.surface }]}>
    <View style={[styles.headerContainer, { backgroundColor: "red" }]}>
      {!isSearchMode ? (
        <View style={[styles.normalHeader, { width: '100%' }]}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={handleBackPress} style={styles.headerButton}>
              <Icon name="arrow-back" size={24} color={theme.onSurface} />
            </TouchableOpacity>
            <View style={styles.titleContainer}>
              <Text style={[styles.headerTitle, { color: theme.onSurface }]}>Contacts</Text>
              <Text style={[styles.headerSubtitle, { color: theme.onSurfaceVariant }]}>Giggle</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={handleSearchPress} style={styles.headerButton}>
              <Icon name="search" size={24} color={theme.onSurface} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onMenuPress} style={styles.headerButton}>
              <Icon name="more-vert" size={24} color={theme.onSurface} />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={[styles.searchHeader, { width: '100%' }]}>
          <TouchableOpacity onPress={handleBackPress} style={styles.headerButton}>
            <Icon name="arrow-back" size={24} color={theme.onSurface} />
          </TouchableOpacity>
          <View style={[styles.searchInputContainer, { backgroundColor: theme.surfaceVariant }]}>
            <Icon name="search" size={20} color={theme.onSurfaceVariant} />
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
                <Icon name="close" size={20} color={theme.onSurfaceVariant} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    </View>
  );
});