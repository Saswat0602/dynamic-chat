import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Dimensions,
  SafeAreaView,
} from 'react-native';
import Modal from 'react-native-modal';
import { useTheme } from '../../../utils/themeHelper';
import { categoryIcons, emojiData } from '../../../utils/chat/emojiData';

interface EmojiPickerProps {
  isVisible: boolean;
  onClose: () => void;
  onEmojiSelected: (emoji: string) => void;
}

const { width: screenWidth } = Dimensions.get('window');

// Comprehensive emoji data organized by categories


const EmojiPicker: React.FC<EmojiPickerProps> = ({
  isVisible,
  onClose,
  onEmojiSelected,
}) => {
  const theme = useTheme();
  const [selectedCategory, setSelectedCategory] = useState<string>('people');
  const [searchQuery, setSearchQuery] = useState('');
  const [recentEmojis, setRecentEmojis] = useState<string[]>([]);

  const isDark = theme.background === '#000000' || theme.background === '#121212';

  const styles = createStyles(theme, isDark);

  const handleEmojiSelect = (emoji: string) => {
    // Add to recent emojis
    const updatedRecent = [emoji, ...recentEmojis.filter(e => e !== emoji)].slice(0, 24);
    setRecentEmojis(updatedRecent);
    
    onEmojiSelected(emoji);
    onClose();
  };

  const getFilteredEmojis = (category: string) => {
    if (category === 'recent') {
      return recentEmojis;
    }
    
    const categoryEmojis = emojiData[category as keyof typeof emojiData] || [];
    
    if (searchQuery.trim() === '') {
      return categoryEmojis;
    }
    
    // Simple search - you could enhance this with emoji names/keywords
    return categoryEmojis.filter(emoji => 
      emoji.includes(searchQuery.toLowerCase())
    );
  };

  const renderEmoji = (emoji: string, index: number) => (
    <TouchableOpacity
      key={`${emoji}-${index}`}
      style={styles.emojiButton}
      onPress={() => handleEmojiSelect(emoji)}
      activeOpacity={0.7}
    >
      <Text style={styles.emoji}>{emoji}</Text>
    </TouchableOpacity>
  );

  const renderCategory = (categoryKey: string) => (
    <TouchableOpacity
      key={categoryKey}
      style={[
        styles.categoryButton,
        selectedCategory === categoryKey && styles.selectedCategoryButton,
      ]}
      onPress={() => setSelectedCategory(categoryKey)}
      activeOpacity={0.7}
    >
      <Text style={styles.categoryIcon}>
        {categoryIcons[categoryKey as keyof typeof categoryIcons]}
      </Text>
    </TouchableOpacity>
  );

  return (
    <Modal
      isVisible={isVisible}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      style={styles.modal}
      backdropOpacity={0.5}
      animationIn="slideInUp"
      animationOut="slideOutDown"
      backdropTransitionInTiming={300}
      backdropTransitionOutTiming={300}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Choose an emoji</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search emojis..."
            placeholderTextColor={isDark ? '#888' : '#999'}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Category Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoryContainer}
          contentContainerStyle={styles.categoryContent}
        >
          {Object.keys(emojiData).map(renderCategory)}
        </ScrollView>

        {/* Emoji Grid */}
        <ScrollView
          style={styles.emojiContainer}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.emojiContent}
        >
          <View style={styles.emojiGrid}>
            {getFilteredEmojis(selectedCategory).map(renderEmoji)}
          </View>
          
          {getFilteredEmojis(selectedCategory).length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>
                {searchQuery ? 'No emojis found' : 'No recent emojis'}
              </Text>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const createStyles = (theme: any, isDark: boolean) => StyleSheet.create({
  modal: {
    margin: 0,
    justifyContent: 'flex-end',
  },
  container: {
    height: '70%',
    backgroundColor: theme.surface || (isDark ? '#1a1a1a' : '#ffffff'),
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: isDark ? '#333' : '#e1e1e1',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.text || (isDark ? '#ffffff' : '#000000'),
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: isDark ? '#333' : '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeText: {
    fontSize: 16,
    color: theme.text || (isDark ? '#ffffff' : '#000000'),
    fontWeight: '500',
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  searchInput: {
    height: 40,
    backgroundColor: isDark ? '#2a2a2a' : '#f5f5f5',
    borderRadius: 20,
    paddingHorizontal: 16,
    fontSize: 16,
    color: theme.text || (isDark ? '#ffffff' : '#000000'),
  },
  categoryContainer: {
    maxHeight: 60,
    borderBottomWidth: 1,
    borderBottomColor: isDark ? '#333' : '#e1e1e1',
  },
  categoryContent: {
    paddingHorizontal: 16,
  },
  categoryButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
    backgroundColor: isDark ? '#2a2a2a' : '#f8f8f8',
  },
  selectedCategoryButton: {
    backgroundColor: isDark ? '#4a4a4a' : '#e8e8e8',
    transform: [{ scale: 1.1 }],
  },
  categoryIcon: {
    fontSize: 20,
  },
  emojiContainer: {
    flex: 1,
  },
  emojiContent: {
    padding: 16,
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  emojiButton: {
    width: (screenWidth - 48) / 8,
    height: (screenWidth - 48) / 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderRadius: 8,
  },
  emoji: {
    fontSize: 24,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: isDark ? '#888' : '#999',
  },
});

export default EmojiPicker;