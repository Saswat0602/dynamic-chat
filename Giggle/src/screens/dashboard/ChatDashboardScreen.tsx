import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  StatusBar,
  TextInput,
  Image,
} from 'react-native';
import { useTheme } from '../../utils/themeHelper';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/Appnavigator';

const { width } = Dimensions.get('window');

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'chatScreen', 'contactScreen'>;

interface Chat {
  id: number;
  name: string;
  lastMessage: string;
  time: string;
  unread: number;
  avatar?: string;
  status: 'online' | 'offline' | 'away';
  type: 'personal' | 'group';
  isGroup?: boolean;
}

interface TabType {
  key: string;
  label: string;
}

const ChatDashboardScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const tabs: TabType[] = [
    { key: 'all', label: 'All' },
    { key: 'personal', label: 'Personal' },
    { key: 'group', label: 'Groups' },
  ];

  const chatData: Chat[] = [
    {
      id: 1,
      name: 'Sarah Wilson',
      lastMessage: 'Hey! How are you doing today?',
      time: '2:30 PM',
      unread: 2,
      avatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b1ff?w=100&h=100&fit=crop&crop=face',
      status: 'online',
      type: 'personal'
    },
    {
      id: 2,
      name: 'Design Team',
      lastMessage: 'New mockups are ready for review',
      time: '1:45 PM',
      unread: 0,
      status: 'online',
      type: 'group',
      isGroup: true
    },
    {
      id: 3,
      name: 'Michael Chen',
      lastMessage: 'Thanks for the quick response!',
      time: '12:15 PM',
      unread: 1,
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face',
      status: 'away',
      type: 'personal'
    },
    {
      id: 4,
      name: 'Development Team',
      lastMessage: 'Sprint planning meeting at 3 PM',
      time: '11:30 AM',
      unread: 5,
      status: 'online',
      type: 'group',
      isGroup: true
    },
    {
      id: 5,
      name: 'Emma Johnson',
      lastMessage: 'Let me know when you are free',
      time: '10:20 AM',
      unread: 0,
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&crop=face',
      status: 'offline',
      type: 'personal'
    },
    {
      id: 6,
      name: 'Marketing Team',
      lastMessage: 'Campaign launch is scheduled for tomorrow',
      time: '9:15 AM',
      unread: 3,
      status: 'online',
      type: 'group',
      isGroup: true
    }
  ];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const getStatusColor = (status: Chat['status']): string => {
    switch (status) {
      case 'online': return theme.success;
      case 'away': return theme.warning;
      case 'offline': return theme.onSurfaceVariant;
      default: return theme.onSurfaceVariant;
    }
  };

  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const filteredChats = chatData.filter((chat: Chat) => {
    const matchesSearch = chat.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === 'all' || chat.type === activeTab;
    return matchesSearch && matchesTab;
  });

  const handleChatPress = (chat: Chat) => {
    navigation.navigate('chatScreen');
  };

  const styles = createStyles(theme);

  return (
    <View style={styles.container}>
      {/* <StatusBar 
        barStyle={theme.onSurface === '#000000' ? 'dark-content' : 'light-content'} 
        backgroundColor={theme.surface} 
      /> */}
      
      <Animated.View 
        style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>Messages</Text>
            <Text style={styles.headerSubtitle}>
              {filteredChats.length} conversation{filteredChats.length !== 1 ? 's' : ''}
            </Text>
          </View>
          <TouchableOpacity style={styles.profileButton}>
            <View style={styles.profileAvatar}>
              <Text style={styles.profileInitials}>YU</Text>
            </View>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Search Bar */}
      <Animated.View 
        style={[
          styles.searchContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={styles.searchInputContainer}>
          <View style={styles.searchIcon}>
            <View style={styles.searchIconCircle} />
          </View>
          <TextInput
            style={styles.searchInput}
            placeholder="Search messages..."
            placeholderTextColor={theme.placeholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity 
              style={styles.clearButton}
              onPress={() => setSearchQuery('')}
            >
              <Text style={styles.clearButtonText}>×</Text>
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>

      {/* Tab Navigation */}
      <Animated.View 
        style={[
          styles.tabContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabScrollContent}
        >
          {tabs.map((tab: TabType) => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tab,
                activeTab === tab.key && styles.activeTab
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[
                styles.tabText,
                activeTab === tab.key && styles.activeTabText
              ]}>
                {tab.label}
              </Text>
              {activeTab === tab.key && (
                <View style={styles.tabIndicator} />
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Animated.View>

      {/* Chat List */}
      <Animated.View 
        style={[
          styles.chatListContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <ScrollView
          style={styles.chatList}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.chatListContent}
        >
          {filteredChats.map((chat: Chat, index: number) => (
            <Animated.View
              key={chat.id}
              style={[
                styles.chatItemContainer,
                {
                  opacity: fadeAnim,
                  transform: [{
                    translateY: slideAnim.interpolate({
                      inputRange: [0, 30],
                      outputRange: [0, 30 + (index * 5)]
                    })
                  }]
                }
              ]}
            >
              <TouchableOpacity 
                style={styles.chatItem}
                activeOpacity={0.7}
                onPress={() => handleChatPress(chat)}
              >
                <View style={styles.avatarContainer}>
                  {chat.avatar ? (
                    <Image source={{ uri: chat.avatar }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatar, styles.avatarPlaceholder]}>
                      <Text style={styles.avatarText}>
                        {getInitials(chat.name)}
                      </Text>
                    </View>
                  )}
                  <View 
                    style={[
                      styles.statusIndicator,
                      { backgroundColor: getStatusColor(chat.status) }
                    ]} 
                  />
                </View>
                
                <View style={styles.chatInfo}>
                  <View style={styles.chatHeader}>
                    <Text style={styles.chatName} numberOfLines={1}>
                      {chat.name}
                    </Text>
                    <Text style={styles.chatTime}>{chat.time}</Text>
                  </View>
                  <Text 
                    style={[
                      styles.lastMessage,
                      chat.unread > 0 && styles.unreadMessage
                    ]} 
                    numberOfLines={1}
                  >
                    {chat.lastMessage}
                  </Text>
                </View>
                
                {chat.unread > 0 && (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadText}>
                      {chat.unread > 99 ? '99+' : chat.unread.toString()}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
              
              {index < filteredChats.length - 1 && (
                <View style={styles.divider} />
              )}
            </Animated.View>
          ))}
        </ScrollView>
      </Animated.View>

      {/* Floating Action Button */}
      <Animated.View 
        style={[
          styles.fabContainer,
          {
            opacity: fadeAnim,
            transform: [{ scale: fadeAnim }]
          }
        ]}
      >
        <TouchableOpacity 
          style={styles.fab}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('contactScrreen')}
        >
          <Text style={styles.fabIcon}>+</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const createStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  header: {
    paddingTop: StatusBar.currentHeight || 44,
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: theme.surface,
    elevation: 2,
    shadowColor: theme.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: theme.onSurface,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: theme.onSurfaceVariant,
    marginTop: 2,
  },
  profileButton: {
    padding: 4,
  },
  profileAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInitials: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.onPrimary,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: theme.surface,
  },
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
  searchIconCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: theme.placeholder,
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
  },
  tabContainer: {
    backgroundColor: theme.surface,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.outline,
  },
  tabScrollContent: {
    paddingHorizontal: 20,
  },
  tab: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginRight: 8,
    position: 'relative',
  },
  activeTab: {
    // Active state styling handled by indicator
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
    color: theme.onSurfaceVariant,
  },
  activeTabText: {
    color: theme.primary,
    fontWeight: '600',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 20,
    right: 20,
    height: 3,
    backgroundColor: theme.primary,
    borderRadius: 1.5,
  },
  chatListContainer: {
    flex: 1,
  },
  chatList: {
    flex: 1,
    backgroundColor: theme.surface,
  },
  chatListContent: {
    paddingBottom: 100,
  },
  chatItemContainer: {
    backgroundColor: theme.surface,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarPlaceholder: {
    backgroundColor: theme.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.onSurfaceVariant,
  },
  statusIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: theme.surface,
  },
  chatInfo: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chatName: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.onSurface,
    flex: 1,
    marginRight: 8,
  },
  chatTime: {
    fontSize: 12,
    color: theme.onSurfaceVariant,
  },
  lastMessage: {
    fontSize: 14,
    color: theme.onSurfaceVariant,
    lineHeight: 18,
  },
  unreadMessage: {
    color: theme.onSurface,
    fontWeight: '500',
  },
  unreadBadge: {
    backgroundColor: theme.primary,
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginLeft: 12,
  },
  unreadText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.onPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: theme.outline,
    marginLeft: 92,
    marginRight: 20,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 24,
    right: 20,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: theme.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  fabIcon: {
    fontSize: 24,
    fontWeight: '300',
    color: theme.onPrimary,
  },
});

export default ChatDashboardScreen;