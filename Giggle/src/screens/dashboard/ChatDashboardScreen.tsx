import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useTheme } from '../../utils/themeHelper';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/Appnavigator';
import { createStyles } from './ChatDashboard.style';
import { ContactAvatar } from '../../components/common/ContactAvatar';
import CustomHeader from '../../components/common/CustomHeader';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import SearchBar from '../../components/common/SearchBar';
import { useSearchUsers } from '../../hooks/useSearchUsers';
import ChatListSkeleton from '../../components/loaders/ChatListSkeleton';
import { useGetUserConversationsQuery, Chat } from '../../redux/slices/conversationsApi';
import io from 'socket.io-client';


type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'chatScreen', 'contactScreen'>;

interface TabType {
  key: string;
  label: string;
}

const ChatItem = React.memo(({
  chat,
  onPress,
  isLastItem
}: {
  chat: Chat;
  onPress: (chat: Chat) => void;
  isLastItem: boolean;
}) => {
  const theme = useTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.chatItemContainer}>
      <TouchableOpacity
        style={styles.chatItem}
        activeOpacity={0.7}
        onPress={() => onPress(chat)}
      >
        <View style={styles.avatarContainer}>
          <ContactAvatar
            name={chat.name}
            isOnline={chat.status === 'online'}
            imageUrl={chat.avatar}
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

      {!isLastItem && <View style={styles.divider} />}
    </View>
  );
});

const ChatDashboardScreen: React.FC = () => {
  const theme = useTheme();
  const styles = createStyles(theme);
  const navigation = useNavigation<NavigationProp>();
  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const { data: conversations = [], isLoading: loadingChats, error: conversationsError } = useGetUserConversationsQuery();
  const { results: searchResults, loading: isSearching, error: searchError, search: searchUsers, clear: clearSearch } = useSearchUsers();
  const [socket, setSocket] = useState<any>(null);
  const [chatStatuses, setChatStatuses] = useState<Record<string, { isOnline: boolean; lastSeen: string | null }>>({});

  const tabs: TabType[] = [
    { key: 'all', label: 'All' },
    { key: 'personal', label: 'Personal' },
    { key: 'group', label: 'Groups' },
  ];

  const chatData: Chat[] = conversations;

  const handleUserSearch = useCallback((query: string) => {
    setSearchQuery(query);
    if (query.trim().length > 0) {
      searchUsers(query.trim());
    } else {
      clearSearch();
    }
  }, [searchUsers, clearSearch]);

  // Initialize socket connection once
  React.useEffect(() => {
    const newSocket = io('http://192.168.43.134:5050/chat', {
      auth: { token: '' }, // Optionally add auth token if needed
      transports: ['websocket'],
      forceNew: true,
    });
    setSocket(newSocket);
    return () => {
      newSocket.disconnect();
    };
  }, []);

  // Listen for userStatusChanged events globally
  React.useEffect(() => {
    if (!socket) return;
    const handleUserStatusChanged = (data: { userId: string | number; status: 'online' | 'offline'; timestamp: string | null }) => {
      setChatStatuses(prev => ({
        ...prev,
        [String(data.userId)]: {
          isOnline: data.status === 'online',
          lastSeen: data.status === 'offline' ? data.timestamp : null,
        },
      }));
    };
    socket.on('userStatusChanged', handleUserStatusChanged);
    return () => {
      socket.off('userStatusChanged', handleUserStatusChanged);
    };
  }, [socket]);

  // Listen for onlineUsers event on connect
  React.useEffect(() => {
    if (!socket) return;
    const handleOnlineUsers = (data: { users: { userId: number, lastSeen: string | null }[] }) => {
      setChatStatuses(prev => {
        const updated = { ...prev };
        data.users.forEach(u => {
          updated[String(u.userId)] = { isOnline: true, lastSeen: u.lastSeen };
        });
        return updated;
      });
    };
    socket.on('onlineUsers', handleOnlineUsers);
    return () => {
      socket.off('onlineUsers', handleOnlineUsers);
    };
  }, [socket]);

  // Memoized displayed chats
  const displayedChats = React.useMemo(() => {
    if (searchQuery.trim().length > 0) {
      return searchResults;
    }
    return chatData.filter((chat: Chat) => {
      const matchesTab = activeTab === 'all' || chat.type === activeTab;
      return matchesTab;
    }).map(chat => {
      // For personal chats, update status from chatStatuses
      if (!chat.isGroup && chat.otherUser) {
        const status = chatStatuses[String(chat.otherUser.id)];
        return {
          ...chat,
          status: status?.isOnline ? 'online' : 'offline',
          otherUser: {
            ...chat.otherUser,
            isOnline: status?.isOnline ?? chat.otherUser.isOnline,
            lastSeen: status?.lastSeen ?? chat.otherUser.lastSeen,
          },
        };
      }
      return chat;
    });
  }, [searchQuery, searchResults, chatData, activeTab, chatStatuses]);

  const handleChatPress = (chat: Chat) => {
    // For personal chats, pass the otherUser as the user param
    if (!chat.isGroup && chat.otherUser) {
      navigation.navigate('chatScreen', { user: chat.otherUser });
    } else {
      navigation.navigate('chatScreen', { user: chat });
    }
  };

  const renderChatItem = useCallback(({ item, index }: { item: Chat; index: number }) => (
    <ChatItem
      chat={item}
      onPress={handleChatPress}
      isLastItem={index === displayedChats.length - 1}
    />
  ), [displayedChats.length, handleChatPress]);

  return (
    <View style={styles.container}>
      <CustomHeader
        screenName="Messages"
        subtitle={`${displayedChats.length} conversation${displayedChats.length !== 1 ? 's' : ''}`}
        rightActions="chat"
        onSearchPress={() => setSearchQuery('')}
        onMorePress={() => Alert.alert('More', 'More options')}
      />

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <SearchBar
          value={searchQuery}
          onChangeText={handleUserSearch}
          onClear={() => handleUserSearch('')}
          placeholder="Search ..."
        />
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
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
      </View>

      {/* Chat List */}
      <View style={styles.chatListContainer}>
        {loadingChats ? (
          <ChatListSkeleton />
        ) : isSearching ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 40 }}>
            <Text style={{ color: theme.onSurfaceVariant, fontSize: 16 }}>Searching...</Text>
          </View>
        ) : displayedChats.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 40 }}>
            <Text style={{ color: theme.onSurfaceVariant, fontSize: 16 }}>No conversations yet. Start a new chat!</Text>
          </View>
        ) : (
          <FlashList
            data={displayedChats}
            renderItem={renderChatItem}
            keyExtractor={(item) => item.id.toString()}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.chatListContent}
            estimatedItemSize={80}
          />
        )}
      </View>

      <View style={styles.fabContainer}>
        <TouchableOpacity
          style={styles.fab}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('contactScrreen')}
        >
          <MaterialIcons name="chat" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ChatDashboardScreen;