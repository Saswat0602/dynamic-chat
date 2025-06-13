import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Animated,
  Dimensions,
  TextInput,
  Image,
  Platform,
} from 'react-native';
import { useTheme } from '../../utils/themeHelper';

const { width } = Dimensions.get('window');

interface ChatItem {
  id: string;
  name: string;
  lastMessage: string;
  time: string;
  avatar: string;
  unreadCount: number;
  isOnline: boolean;
  isTyping: boolean;
  isPinned: boolean;
  messageStatus: 'sent' | 'delivered' | 'read';
  isGroup: boolean;
}

interface ChatScreenProps {}

const ChatScreen: React.FC<ChatScreenProps> = () => {
  const theme = useTheme();
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSearchVisible, setIsSearchVisible] = useState<boolean>(false);
  const [chats, setChats] = useState<ChatItem[]>([
    {
      id: '1',
      name: 'John Doe',
      lastMessage: 'Hey! How are you doing today?',
      time: '2:30 PM',
      avatar: 'JD',
      unreadCount: 3,
      isOnline: true,
      isTyping: false,
      isPinned: true,
      messageStatus: 'delivered',
      isGroup: false,
    },
    {
      id: '2',
      name: 'Sarah Wilson',
      lastMessage: 'Thanks for the help! 😊',
      time: '1:45 PM',
      avatar: 'SW',
      unreadCount: 0,
      isOnline: false,
      isTyping: false,
      isPinned: false,
      messageStatus: 'read',
      isGroup: false,
    },
    {
      id: '3',
      name: 'Family Group',
      lastMessage: 'Mom: Don\'t forget dinner tonight!',
      time: '12:20 PM',
      avatar: 'FG',
      unreadCount: 5,
      isOnline: false,
      isTyping: true,
      isPinned: true,
      messageStatus: 'delivered',
      isGroup: true,
    },
    {
      id: '4',
      name: 'Alex Johnson',
      lastMessage: 'Let\'s meet at the coffee shop',
      time: '11:30 AM',
      avatar: 'AJ',
      unreadCount: 1,
      isOnline: true,
      isTyping: false,
      isPinned: false,
      messageStatus: 'sent',
      isGroup: false,
    },
    {
      id: '5',
      name: 'Work Team',
      lastMessage: 'Mike: Project deadline extended',
      time: '10:15 AM',
      avatar: 'WT',
      unreadCount: 12,
      isOnline: false,
      isTyping: false,
      isPinned: false,
      messageStatus: 'read',
      isGroup: true,
    },
    {
      id: '6',
      name: 'Emma Davis',
      lastMessage: 'Can you send me those photos?',
      time: '9:45 AM',
      avatar: 'ED',
      unreadCount: 0,
      isOnline: false,
      isTyping: false,
      isPinned: false,
      messageStatus: 'read',
      isGroup: false,
    },
    {
      id: '7',
      name: 'College Friends',
      lastMessage: 'Lisa: Planning reunion next month',
      time: 'Yesterday',
      avatar: 'CF',
      unreadCount: 7,
      isOnline: false,
      isTyping: false,
      isPinned: false,
      messageStatus: 'delivered',
      isGroup: true,
    },
    {
      id: '8',
      name: 'David Chen',
      lastMessage: 'Great presentation today!',
      time: 'Yesterday',
      avatar: 'DC',
      unreadCount: 0,
      isOnline: false,
      isTyping: false,
      isPinned: false,
      messageStatus: 'read',
      isGroup: false,
    },
  ]);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const searchAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const toggleSearch = () => {
    setIsSearchVisible(!isSearchVisible);
    Animated.timing(searchAnim, {
      toValue: isSearchVisible ? 0 : 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const filteredChats = chats.filter(chat =>
    chat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    chat.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusIcon = (status: string): string => {
    switch (status) {
      case 'sent': return '✓';
      case 'delivered': return '✓✓';
      case 'read': return '✓✓';
      default: return '';
    }
  };

  const getAvatarColor = (name: string): string => {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
      '#DDA0DD', '#98D8E8', '#F7DC6F', '#BB8FCE', '#85C1E9'
    ];
    const index = name.length % colors.length;
    return colors[index];
  };

  const ChatItem: React.FC<{ item: ChatItem; index: number }> = ({ item, index }) => {
    const itemAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      Animated.timing(itemAnim, {
        toValue: 1,
        duration: 400,
        delay: index * 100,
        useNativeDriver: true,
      }).start();
    }, [index]);

    return (
      <Animated.View
        style={[
          styles.chatItem,
          { opacity: itemAnim },
          { backgroundColor: theme.surface }
        ]}
      >
        <TouchableOpacity
          style={styles.chatContent}
          activeOpacity={0.7}
        >
          {/* Avatar */}
          <View style={styles.avatarContainer}>
            <View
              style={[
                styles.avatar,
                { backgroundColor: getAvatarColor(item.name) }
              ]}
            >
              <Text style={styles.avatarText}>{item.avatar}</Text>
            </View>
            {item.isOnline && <View style={styles.onlineIndicator} />}
            {item.isPinned && (
              <View style={styles.pinIcon}>
                <Text style={styles.pinText}>📌</Text>
              </View>
            )}
          </View>

          {/* Chat Info */}
          <View style={styles.chatInfo}>
            <View style={styles.chatHeader}>
              <Text
                style={[
                  styles.chatName,
                  { color: theme.onSurface }
                ]}
                numberOfLines={1}
              >
                {item.name}
              </Text>
              <View style={styles.timeContainer}>
                <Text
                  style={[
                    styles.timeText,
                    { color: item.unreadCount > 0 ? theme.primary : theme.onSurfaceVariant }
                  ]}
                >
                  {item.time}
                </Text>
              </View>
            </View>

            <View style={styles.messageRow}>
              <View style={styles.lastMessageContainer}>
                {item.isTyping ? (
                  <Text style={[styles.typingText, { color: theme.primary }]}>
                    typing...
                  </Text>
                ) : (
                  <View style={styles.messageContent}>
                    {!item.isGroup && (
                      <Text
                        style={[
                          styles.statusIcon,
                          {
                            color: item.messageStatus === 'read'
                              ? theme.primary
                              : theme.onSurfaceVariant
                          }
                        ]}
                      >
                        {getStatusIcon(item.messageStatus)}
                      </Text>
                    )}
                    <Text
                      style={[
                        styles.lastMessage,
                        {
                          color: item.unreadCount > 0
                            ? theme.onSurface
                            : theme.onSurfaceVariant,
                          fontWeight: item.unreadCount > 0 ? '600' : '400'
                        }
                      ]}
                      numberOfLines={1}
                    >
                      {item.lastMessage}
                    </Text>
                  </View>
                )}
              </View>

              {/* Unread Badge */}
              {item.unreadCount > 0 && (
                <View style={[styles.unreadBadge, { backgroundColor: theme.primary }]}>
                  <Text style={[styles.unreadText, { color: theme.onPrimary }]}>
                    {item.unreadCount > 99 ? '99+' : item.unreadCount.toString()}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      backgroundColor: theme.primary,
      paddingHorizontal: 20,
      paddingVertical: 16,
      elevation: 4,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
    },
    headerTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: '700',
      color: theme.onPrimary,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    actionButton: {
      padding: 8,
      marginLeft: 12,
    },
    actionIcon: {
      fontSize: 22,
      color: theme.onPrimary,
    },
    searchContainer: {
      marginTop: 12,
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      borderRadius: 25,
      paddingHorizontal: 16,
      height: 45,
      flexDirection: 'row',
      alignItems: 'center',
    },
    searchIcon: {
      fontSize: 18,
      color: theme.onPrimary,
      marginRight: 12,
    },
    searchInput: {
      flex: 1,
      fontSize: 16,
      color: theme.onPrimary,
    },
    chatsList: {
      flex: 1,
    },
    chatItem: {
      marginHorizontal: 4,
      marginVertical: 2,
      borderRadius: 12,
      elevation: 1,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
    },
    chatContent: {
      flexDirection: 'row',
      paddingHorizontal: 16,
      paddingVertical: 14,
      alignItems: 'center',
    },
    avatarContainer: {
      position: 'relative',
      marginRight: 16,
    },
    avatar: {
      width: 52,
      height: 52,
      borderRadius: 26,
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 2,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.2,
      shadowRadius: 2,
    },
    avatarText: {
      color: '#FFFFFF',
      fontSize: 18,
      fontWeight: '700',
    },
    onlineIndicator: {
      position: 'absolute',
      bottom: 2,
      right: 2,
      width: 14,
      height: 14,
      borderRadius: 7,
      backgroundColor: '#4CAF50',
      borderWidth: 2,
      borderColor: theme.surface,
    },
    pinIcon: {
      position: 'absolute',
      top: -2,
      right: -2,
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: theme.warning,
      justifyContent: 'center',
      alignItems: 'center',
    },
    pinText: {
      fontSize: 10,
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
      fontSize: 17,
      fontWeight: '600',
      flex: 1,
    },
    timeContainer: {
      marginLeft: 8,
    },
    timeText: {
      fontSize: 13,
      fontWeight: '500',
    },
    messageRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    lastMessageContainer: {
      flex: 1,
      marginRight: 8,
    },
    messageContent: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    statusIcon: {
      fontSize: 12,
      marginRight: 6,
    },
    lastMessage: {
      fontSize: 15,
      flex: 1,
    },
    typingText: {
      fontSize: 15,
      fontStyle: 'italic',
      fontWeight: '500',
    },
    unreadBadge: {
      minWidth: 22,
      height: 22,
      borderRadius: 11,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 6,
    },
    unreadText: {
      fontSize: 12,
      fontWeight: '700',
    },
    fab: {
      position: 'absolute',
      bottom: 20,
      right: 20,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: theme.primary,
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 6,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.3,
      shadowRadius: 6,
    },
    fabIcon: {
      fontSize: 24,
      color: theme.onPrimary,
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 32,
    },
    emptyText: {
      fontSize: 18,
      color: theme.onSurfaceVariant,
      textAlign: 'center',
      marginTop: 16,
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        backgroundColor={theme.primary}
        barStyle={theme === theme ? 'light-content' : 'dark-content'}
      />

      {/* Header */}
      <Animated.View
        style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={styles.headerTop}>
          <Text style={styles.headerTitle}>Chats</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.actionButton} onPress={toggleSearch}>
              <Text style={styles.actionIcon}>🔍</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionButton}>
              <Text style={styles.actionIcon}>⋮</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Bar */}
        {isSearchVisible && (
          <Animated.View
            style={[
              styles.searchContainer,
              {
                opacity: searchAnim,
                transform: [{
                  translateY: searchAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-20, 0]
                  })
                }]
              }
            ]}
          >
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search chats..."
              placeholderTextColor="rgba(255, 255, 255, 0.7)"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
            />
          </Animated.View>
        )}
      </Animated.View>

      {/* Chat List */}
      <Animated.View
        style={[
          styles.chatsList,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        {filteredChats.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {searchQuery ? 'No chats found' : 'No chats yet'}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredChats}
            renderItem={({ item, index }) => <ChatItem item={item} index={index} />}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: 8 }}
          />
        )}
      </Animated.View>

      {/* Floating Action Button */}
      <Animated.View
        style={[
          {
            opacity: fadeAnim,
            transform: [{ scale: fadeAnim }]
          }
        ]}
      >
        <TouchableOpacity style={styles.fab} activeOpacity={0.8}>
          <Text style={styles.fabIcon}>✏️</Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
};

export default ChatScreen;