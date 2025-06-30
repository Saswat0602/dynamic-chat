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
import { useSocket } from '../../context/SocketContext';
import { useGlobalContext } from '../../context/GlobalContext';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';
import { formatTime } from '../../utils/helperUtils';


type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'chatScreen', 'contactScreen'>;

interface TabType {
  key: string;
  label: string;
}

export const ChatItem = React.memo(({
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
  const auth = useSelector((state: RootState) => state.auth);
  const { chatStatuses } = useGlobalContext();

  const lastMsg: any = chat.lastMessage;
  const lastMessageTime = lastMsg?.createdAt ? formatTime(lastMsg.createdAt) : '';

  // Determine online status for personal chats
  let isOnline = false;
  if (!chat.isGroup && chat.otherUser) {
    isOnline = !!chatStatuses?.[String(chat.otherUser.id)]?.isOnline;
  } else if (chat.isGroup) {
    // Optionally, group logic here
    isOnline = false;
  }

  let tickIcon = null;
  if (lastMsg?.sender?.id === auth.user.id) {
    if (lastMsg.deliveryStatus?.isRead && lastMsg.deliveryStatus.readBy?.length) {
      tickIcon = <Text style={{ color: '#2196F3', fontSize: 12, marginRight: 4, opacity: 0.9 }}>✓✓</Text>;
    } else if (lastMsg.deliveryStatus?.isDelivered && lastMsg.deliveryStatus.deliveredTo?.length) {
      tickIcon = <Text style={{ color: '#888', fontSize: 12, marginRight: 4, opacity: 0.8 }}>✓✓</Text>;
    } else {
      tickIcon = <Text style={{ color: theme.onPrimary, fontSize: 12, marginRight: 4, opacity: 0.8 }}>✓</Text>;
    }
  }

  let lastMessage = null;
  if (lastMsg && typeof lastMsg === 'object' && 'id' in lastMsg) {
    // Defensive: check for sender
    const sender = lastMsg.sender && typeof lastMsg.sender === 'object'
      ? {
          id: lastMsg.sender.id,
          name: lastMsg.sender.name,
          profilePicture: lastMsg.sender.profilePicture,
        }
      : undefined;
    // Defensive: check for readStatus
    const status: any[] = Array.isArray(lastMsg.readStatus)
      ? lastMsg.readStatus
      : [];
    const deliveredTo = status.filter((s: any) => s.isRead === false).map((s: any) => s.userId);
    const readBy = status.filter((s: any) => s.isRead === true).map((s: any) => s.userId);
    lastMessage = {
      id: lastMsg.id,
      content: lastMsg.content,
      createdAt: lastMsg.createdAt,
      sender,
      deliveryStatus: {
        isDelivered: deliveredTo.length > 0,
        deliveredTo,
        isRead: readBy.length > 0,
        readBy,
      },
      clientMessageId: lastMsg.clientMessageId,
    };
  }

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
            isOnline={isOnline}
            imageUrl={chat.avatar}
          />
        </View>

        {/* Main content: left (name/message) and right (time/badge) */}
        <View style={styles.chatContentRow}>
          {/* Left: name and message */}
          <View style={styles.chatLeftColumn}>
            <Text style={styles.chatName} numberOfLines={1}>
              {chat.name}
            </Text>
            <View style={styles.lastMessageContainer}>
              {tickIcon}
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
          </View>

          {/* Right: time and unread badge */}
          <View style={styles.chatRightColumn}>
            {lastMessageTime !== '' && (
              <Text style={styles.chatTime}>{lastMessageTime}</Text>
            )}
            {chat.unread > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>
                  {chat.unread > 99 ? '99+' : chat.unread.toString()}
                </Text>
              </View>
            )}
          </View>
        </View>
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
  const { chatStatuses } = useGlobalContext();
  const auth = useSelector((state: RootState) => state.auth);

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
  // Memoized displayed chats
  const displayedChats = React.useMemo(() => {
    const result = (searchQuery.trim().length > 0 ? searchResults : chatData.filter((chat: Chat) => {
      const matchesTab = activeTab === 'all' || chat.type === activeTab;
      return matchesTab;
    }).map(chat => {
      // For personal chats, update status and unread/tick from chatStatuses
      const statusObj = chatStatuses[chat.id];
      let lastMessage = null;
      const lastMsg: any = chat.lastMessage;
      if (lastMsg && typeof lastMsg === 'object' && 'id' in lastMsg) {
        // Defensive: check for sender
        const sender = lastMsg.sender && typeof lastMsg.sender === 'object'
          ? {
              id: lastMsg.sender.id,
              name: lastMsg.sender.name,
              profilePicture: lastMsg.sender.profilePicture,
            }
          : undefined;
        // Defensive: check for readStatus
        const status: any[] = Array.isArray(lastMsg.readStatus)
          ? lastMsg.readStatus
          : [];
        const deliveredTo = status.filter((s: any) => s.isRead === false).map((s: any) => s.userId);
        const readBy = status.filter((s: any) => s.isRead === true).map((s: any) => s.userId);
        lastMessage = {
          id: lastMsg.id,
          content: lastMsg.content,
          createdAt: lastMsg.createdAt,
          sender,
          deliveryStatus: {
            isDelivered: deliveredTo.length > 0,
            deliveredTo,
            isRead: readBy.length > 0,
            readBy,
          },
          clientMessageId: lastMsg.clientMessageId,
        };
      }
      return {
        ...chat,
        unread: (statusObj && typeof statusObj.unread === 'number') ? statusObj.unread : chat.unread,
        lastMessageObj: lastMessage,
        lastMessage: (statusObj && statusObj.lastMessage && statusObj.lastMessage.content) ? statusObj.lastMessage.content : chat.lastMessage,
        // Optionally, update deliveryStatus if needed
      };
    }));
    return result;
  }, [searchQuery, searchResults, chatData, activeTab, chatStatuses, auth.user?.id]);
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