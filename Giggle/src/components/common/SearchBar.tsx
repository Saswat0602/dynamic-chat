import React from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, Text, ViewStyle, TextStyle } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../utils/themeHelper';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onClear?: () => void;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
}

const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChangeText,
  placeholder = 'Search ...',
  onClear,
  containerStyle = {},
  inputStyle = {},
}) => {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <View style={[styles.searchInputContainer, containerStyle]}>
      <View style={styles.searchIcon}>
        <MaterialIcons name="search" size={24} color={theme.onSurface} />
      </View>
      <TextInput
        style={[styles.searchInput, inputStyle]}
        placeholder={placeholder}
        placeholderTextColor={theme.placeholder}
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="never"
      />
      {value.length > 0 && (
        <TouchableOpacity
          style={styles.clearButton}
          onPress={onClear ? onClear : () => onChangeText('')}
          accessibilityLabel="Clear search"
        >
          <Text style={styles.clearButtonText}>×</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.inputBackground,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: theme.outline,
  },
  searchIcon: {
    width: 18,
    height: 18,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: theme.onSurface,
    paddingVertical: 0,
  },
  clearButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.onSurfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
  },
  clearButtonText: {
    fontSize: 18,
    color: theme.surface,
    fontWeight: '300',
    lineHeight: 20,
  },
});

export default SearchBar; 