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
import { useGetUserConversationsQuery} from '../../redux/slices/conversationsApi';
import { useGlobalContext } from '../../context/GlobalContext';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';
import { ChatItem } from './components/ChatItem';
import { Chat } from '../../types/chatDashBoardTypes';


type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'chatScreen', 'contactScreen'>;

interface TabType {
  key: string;
  label: string;
}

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
      const statusObj = chatStatuses[chat.id];
      let lastMessageObj = null;

      // Use lastMessageObj if it exists and is an object
      if (chat.lastMessageObj && typeof chat.lastMessageObj === 'object') {
        lastMessageObj = chat.lastMessageObj;
      } else {
        const lastMsg: any = chat.lastMessage;
        if (lastMsg && typeof lastMsg === 'object' && 'id' in lastMsg) {
          const sender = lastMsg.sender && typeof lastMsg.sender === 'object'
            ? {
                id: lastMsg.sender.id,
                name: lastMsg.sender.name,
                profilePicture: lastMsg.sender.profilePicture,
              }
            : undefined;
          const status: any[] = Array.isArray(lastMsg.readStatus)
            ? lastMsg.readStatus
            : [];
          const deliveredTo = status.filter((s: any) => s.isRead === false).map((s: any) => s.userId);
          const readBy = status.filter((s: any) => s.isRead === true).map((s: any) => s.userId);
          lastMessageObj = {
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
        } else if (typeof lastMsg === 'string' && lastMsg.length > 0) {
          lastMessageObj = {
            id: null,
            content: lastMsg,
            createdAt: chat.time || null,
            sender: chat.otherUser || null,
            deliveryStatus: {
              isDelivered: false,
              deliveredTo: [],
              isRead: false,
              readBy: [],
            },
            clientMessageId: null,
          };
        }
      }

      return {
        ...chat,
        unread: (statusObj && typeof statusObj.unread === 'number') ? statusObj.unread : chat.unread,
        lastMessageObj,
        lastMessage: (statusObj && statusObj.lastMessage && statusObj.lastMessage.content) ? statusObj.lastMessage.content : (lastMessageObj ? lastMessageObj.content : ''),
      };
    }));
    return result;
  }, [searchQuery, searchResults, chatData, chatStatuses, activeTab]);
  const handleChatPress = (chat: Chat) => {
    if (!chat.isGroup && chat.otherUser) {
      navigation.navigate('chatScreen', { user: chat.otherUser });
    } else {
      navigation.navigate('chatScreen', { user: chat });
    }
  };

  console.log(displayedChats,"displayedChats====")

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