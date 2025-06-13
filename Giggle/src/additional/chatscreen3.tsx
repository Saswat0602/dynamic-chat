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
  ScrollView,
  Platform,
} from 'react-native';
import { useTheme } from '../../utils/themeHelper';

const { width, height } = Dimensions.get('window');

interface ChatItem {
  id: string;
  name: string;
  lastMessage: string;
  time: string;
  avatar: string;
  unreadCount: number;
  isOnline: boolean;
  chatColor: string;
  priority: 'high' | 'medium' | 'low';
  messageType: 'text' | 'voice' | 'image' | 'file';
  emotions: string[];
}

const ChatScreen: React.FC = () => {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState<'recent' | 'favorites' | 'groups'>('recent');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'card' | 'compact'>('card');
  
  const [chats] = useState<ChatItem[]>([
    {
      id: '1',
      name: 'Alexandra Sterling',
      lastMessage: 'Just finished the design mockups for the new project! 🎨',
      time: '2m',
      avatar: 'AS',
      unreadCount: 3,
      isOnline: true,
      chatColor: '#FF6B9D',
      priority: 'high',
      messageType: 'image',
      emotions: ['🎨', '✨', '💡']
    },
    {
      id: '2',
      name: 'Marcus Chen',
      lastMessage: 'Voice message about the meeting tomorrow',
      time: '15m',
      avatar: 'MC',
      unreadCount: 1,
      isOnline: true,
      chatColor: '#4ECDC4',
      priority: 'medium',
      messageType: 'voice',
      emotions: ['🎤', '📅']
    },
    {
      id: '3',
      name: 'Luna Rodriguez',
      lastMessage: 'Thanks for helping me with the code review! You\'re amazing',
      time: '1h',
      avatar: 'LR',
      unreadCount: 0,
      isOnline: false,
      chatColor: '#A8E6CF',
      priority: 'low',
      messageType: 'text',
      emotions: ['💚', '🙏']
    },
    {
      id: '4',
      name: 'Dev Squad',
      lastMessage: 'Sarah: Who\'s joining the hackathon this weekend?',
      time: '2h',
      avatar: 'DS',
      unreadCount: 7,
      isOnline: false,
      chatColor: '#FFB347',
      priority: 'high',
      messageType: 'text',
      emotions: ['💻', '🚀', '👥']
    },
    {
      id: '5',
      name: 'Emma Thompson',
      lastMessage: 'Document_final_v2.pdf',
      time: '3h',
      avatar: 'ET',
      unreadCount: 0,
      isOnline: true,
      chatColor: '#DDA0DD',
      priority: 'medium',
      messageType: 'file',
      emotions: ['📄']
    },
    {
      id: '6',
      name: 'Coffee Lovers',
      lastMessage: 'Jake: Found this amazing new coffee shop downtown!',
      time: '5h',
      avatar: 'CL',
      unreadCount: 12,
      isOnline: false,
      chatColor: '#87CEEB',
      priority: 'low',
      messageType: 'image',
      emotions: ['☕', '📍', '😋']
    }
  ]);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(100)).current;
  const headerAnim = useRef(new Animated.Value(-50)).current;

  useEffect(() => {
    Animated.stagger(200, [
      Animated.timing(headerAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const getMessageTypeIcon = (type: string): string => {
    switch (type) {
      case 'voice': return '🎵';
      case 'image': return '🖼️';
      case 'file': return '📎';
      default: return '💬';
    }
  };

  const getPriorityColor = (priority: string): string => {
    switch (priority) {
      case 'high': return '#FF4757';
      case 'medium': return '#FFA502';
      case 'low': return '#2ED573';
      default: return theme.onSurfaceVariant;
    }
  };

  const ChatCard: React.FC<{ item: ChatItem; index: number }> = ({ item, index }) => {
    const cardAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;

    useEffect(() => {
      Animated.parallel([
        Animated.timing(cardAnim, {
          toValue: 1,
          duration: 600,
          delay: index * 150,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          delay: index * 150,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }),
      ]).start();
    }, [index]);

    return (
      <Animated.View
        style={[
          {
            opacity: cardAnim,
            transform: [
              { scale: scaleAnim },
              {
                translateY: cardAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [50, 0],
                }),
              },
            ],
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.chatCard,
            {
              backgroundColor: theme.surface,
              borderLeftColor: item.chatColor,
            }
          ]}
          activeOpacity={0.8}
        >
          {/* Priority Indicator */}
          <View style={[styles.priorityBar, { backgroundColor: getPriorityColor(item.priority) }]} />
          
          {/* Main Content */}
          <View style={styles.cardContent}>
            {/* Header Row */}
            <View style={styles.cardHeader}>
              <View style={styles.avatarSection}>
                <View style={[styles.hexagonAvatar, { backgroundColor: item.chatColor }]}>
                  <Text style={styles.avatarText}>{item.avatar}</Text>
                </View>
                {item.isOnline && <View style={styles.pulseIndicator} />}
              </View>
              
              <View style={styles.nameSection}>
                <Text style={[styles.chatName, { color: theme.onSurface }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <View style={styles.emotionTags}>
                  {item.emotions.slice(0, 3).map((emotion, idx) => (
                    <Text key={idx} style={styles.emotionTag}>{emotion}</Text>
                  ))}
                </View>
              </View>
              
              <View style={styles.timeSection}>
                <Text style={[styles.timeText, { color: theme.primary }]}>{item.time}</Text>
                <Text style={styles.messageTypeIcon}>{getMessageTypeIcon(item.messageType)}</Text>
              </View>
            </View>

            {/* Message Preview */}
            <View style={styles.messagePreview}>
              <View style={styles.messageContent}>
                <View style={[styles.messagePill, { backgroundColor: `${item.chatColor}15` }]}>
                  <Text 
                    style={[
                      styles.lastMessage, 
                      { 
                        color: item.unreadCount > 0 ? theme.onSurface : theme.onSurfaceVariant,
                        fontWeight: item.unreadCount > 0 ? '600' : '400'
                      }
                    ]} 
                    numberOfLines={2}
                  >
                    {item.lastMessage}
                  </Text>
                </View>
              </View>
              
              {/* Unread Counter */}
              {item.unreadCount > 0 && (
                <View style={styles.unreadSection}>
                  <Animated.View 
                    style={[
                      styles.unreadBadge, 
                      { backgroundColor: item.chatColor }
                    ]}
                  >
                    <Text style={styles.unreadText}>{item.unreadCount}</Text>
                  </Animated.View>
                  <View style={[styles.unreadGlow, { backgroundColor: `${item.chatColor}30` }]} />
                </View>
              )}
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const CompactChatItem: React.FC<{ item: ChatItem; index: number }> = ({ item, index }) => {
    return (
      <TouchableOpacity 
        style={[styles.compactItem, { backgroundColor: theme.surface }]}
        activeOpacity={0.7}
      >
        <View style={[styles.compactAvatar, { backgroundColor: item.chatColor }]}>
          <Text style={styles.compactAvatarText}>{item.avatar}</Text>
        </View>
        
        <View style={styles.compactContent}>
          <Text style={[styles.compactName, { color: theme.onSurface }]} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={[styles.compactMessage, { color: theme.onSurfaceVariant }]} numberOfLines={1}>
            {item.lastMessage}
          </Text>
        </View>
        
        <View style={styles.compactMeta}>
          <Text style={[styles.compactTime, { color: theme.primary }]}>{item.time}</Text>
          {item.unreadCount > 0 && (
            <View style={[styles.compactBadge, { backgroundColor: item.chatColor }]}>
              <Text style={styles.compactBadgeText}>{item.unreadCount}</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      backgroundColor: theme.surface,
      paddingHorizontal: 24,
      paddingTop: 20,
      paddingBottom: 16,
      borderBottomLeftRadius: 32,
      borderBottomRightRadius: 32,
      elevation: 8,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
    },
    headerTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
    },
    headerTitle: {
      fontSize: 28,
      fontWeight: '800',
      color: theme.onSurface,
      letterSpacing: -0.5,
    },
    viewToggle: {
      flexDirection: 'row',
      backgroundColor: theme.inputBackground,
      borderRadius: 20,
      padding: 4,
    },
    toggleButton: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 16,
    },
    toggleButtonActive: {
      backgroundColor: theme.primary,
    },
    toggleText: {
      fontSize: 14,
      fontWeight: '600',
    },
    toggleTextActive: {
      color: theme.onPrimary,
    },
    searchContainer: {
      backgroundColor: theme.inputBackground,
      borderRadius: 24,
      paddingHorizontal: 20,
      paddingVertical: 12,
      marginBottom: 16,
      flexDirection: 'row',
      alignItems: 'center',
    },
    searchIcon: {
      fontSize: 18,
      marginRight: 12,
    },
    searchInput: {
      flex: 1,
      fontSize: 16,
      color: theme.onSurface,
    },
    tabContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    tabButton: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: 12,
      borderRadius: 16,
      marginHorizontal: 4,
    },
    tabButtonActive: {
      backgroundColor: `${theme.primary}20`,
    },
    tabText: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.onSurfaceVariant,
    },
    tabTextActive: {
      color: theme.primary,
    },
    contentContainer: {
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: 20,
    },
    chatCard: {
      marginBottom: 16,
      borderRadius: 20,
      borderLeftWidth: 6,
      elevation: 4,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      overflow: 'hidden',
    },
    priorityBar: {
      position: 'absolute',
      top: 0,
      right: 0,
      width: 4,
      height: '100%',
    },
    cardContent: {
      padding: 20,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 16,
    },
    avatarSection: {
      position: 'relative',
      marginRight: 16,
    },
    hexagonAvatar: {
      width: 50,
      height: 50,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      transform: [{ rotate: '0deg' }],
    },
    avatarText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '700',
    },
    pulseIndicator: {
      position: 'absolute',
      bottom: -2,
      right: -2,
      width: 16,
      height: 16,
      borderRadius: 8,
      backgroundColor: '#00FF88',
      borderWidth: 3,
      borderColor: '#FFFFFF',
    },
    nameSection: {
      flex: 1,
    },
    chatName: {
      fontSize: 18,
      fontWeight: '700',
      marginBottom: 4,
    },
    emotionTags: {
      flexDirection: 'row',
    },
    emotionTag: {
      fontSize: 12,
      marginRight: 4,
    },
    timeSection: {
      alignItems: 'flex-end',
    },
    timeText: {
      fontSize: 14,
      fontWeight: '600',
      marginBottom: 4,
    },
    messageTypeIcon: {
      fontSize: 16,
    },
    messagePreview: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
    },
    messageContent: {
      flex: 1,
      marginRight: 12,
    },
    messagePill: {
      borderRadius: 16,
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    lastMessage: {
      fontSize: 15,
      lineHeight: 20,
    },
    unreadSection: {
      position: 'relative',
    },
    unreadBadge: {
      minWidth: 28,
      height: 28,
      borderRadius: 14,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 8,
      zIndex: 2,
    },
    unreadText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },
    unreadGlow: {
      position: 'absolute',
      top: -4,
      left: -4,
      right: -4,
      bottom: -4,
      borderRadius: 18,
      zIndex: 1,
    },
    // Compact Mode Styles
    compactItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 14,
      marginBottom: 2,
      borderRadius: 12,
      marginHorizontal: 4,
    },
    compactAvatar: {
      width: 36,
      height: 36,
      borderRadius: 8,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    compactAvatarText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '600',
    },
    compactContent: {
      flex: 1,
    },
    compactName: {
      fontSize: 16,
      fontWeight: '600',
      marginBottom: 2,
    },
    compactMessage: {
      fontSize: 14,
    },
    compactMeta: {
      alignItems: 'flex-end',
    },
    compactTime: {
      fontSize: 12,
      fontWeight: '500',
      marginBottom: 4,
    },
    compactBadge: {
      minWidth: 20,
      height: 20,
      borderRadius: 10,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 6,
    },
    compactBadgeText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '700',
    },
    fab: {
      position: 'absolute',
      bottom: 24,
      right: 24,
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: theme.primary,
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 12,
      shadowColor: theme.primary,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 12,
    },
    fabIcon: {
      fontSize: 28,
      color: theme.onPrimary,
    },
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={theme.surface} barStyle="dark-content" />
      
      {/* Animated Header */}
      <Animated.View
        style={[
          styles.header,
          {
            transform: [{ translateY: headerAnim }]
          }
        ]}
      >
        <View style={styles.headerTop}>
          <Text style={styles.headerTitle}>Messages</Text>
          <View style={styles.viewToggle}>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                viewMode === 'card' && styles.toggleButtonActive
              ]}
              onPress={() => setViewMode('card')}
            >
              <Text style={[
                styles.toggleText,
                { color: theme.onSurfaceVariant },
                viewMode === 'card' && [styles.toggleTextActive]
              ]}>
                Cards
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                viewMode === 'compact' && styles.toggleButtonActive
              ]}
              onPress={() => setViewMode('compact')}
            >
              <Text style={[
                styles.toggleText,
                { color: theme.onSurfaceVariant },
                viewMode === 'compact' && [styles.toggleTextActive]
              ]}>
                List
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search conversations..."
            placeholderTextColor={theme.placeholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.tabContainer}>
          {['recent', 'favorites', 'groups'].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.tabButton,
                activeTab === tab && styles.tabButtonActive
              ]}
              onPress={() => setActiveTab(tab as any)}
            >
              <Text style={[
                styles.tabText,
                activeTab === tab && styles.tabTextActive
              ]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>

      {/* Chat List */}
      <Animated.View
        style={[
          styles.contentContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          {chats.map((item, index) => (
            viewMode === 'card' 
              ? <ChatCard key={item.id} item={item} index={index} />
              : <CompactChatItem key={item.id} item={item} index={index} />
          ))}
        </ScrollView>
      </Animated.View>

      {/* Floating Action Button */}
      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ scale: fadeAnim }]
        }}
      >
        <TouchableOpacity style={styles.fab}>
          <Text style={styles.fabIcon}>✨</Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
};

export default ChatScreen;