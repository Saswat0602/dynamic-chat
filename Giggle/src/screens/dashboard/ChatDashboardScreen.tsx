import React, { useState, useRef, useCallback, useEffect } from 'react';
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
import { searchUsers } from '../../api/userSearchApi';
import SearchBar from '../../components/common/SearchBar';
import { fetchUserConversations } from '../../api/conversationApi';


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
  const [searchResults, setSearchResults] = useState<Chat[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [chatData, setChatData] = useState<Chat[]>([]);
  const [loadingChats, setLoadingChats] = useState(true);

  const tabs: TabType[] = [
    { key: 'all', label: 'All' },
    { key: 'personal', label: 'Personal' },
    { key: 'group', label: 'Groups' },
  ];

  useEffect(() => {
    const loadChats = async () => {
      setLoadingChats(true);
      try {
        const data = await fetchUserConversations();
        // Map API data to Chat type
        const mapped = (data || []).map((conv: any) => ({
          id: conv.id,
          name: conv.isGroup ? conv.name : (conv.participants?.find((p: any) => !p.isSelf)?.name || 'Unknown'),
          lastMessage: conv.lastMessage?.content || '',
          time: conv.lastMessage?.createdAt ? new Date(conv.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
          unread: 0, // You can update this if you have unread count in API
          avatar: conv.isGroup ? conv.icon : (conv.participants?.find((p: any) => !p.isSelf)?.profilePicture),
          status: 'offline', // You can update this if you have status in API
          type: conv.isGroup ? 'group' : 'personal',
          isGroup: conv.isGroup,
        }));
        setChatData(mapped);
      } catch (err) {
        setChatData([]);
        console.error('Failed to load conversations:', err);
      } finally {
        setLoadingChats(false);
      }
    };
    loadChats();
  }, []);

  // Memoized search function
  const handleUserSearch = useCallback((query: string) => {
    setSearchQuery(query);
    if (query.trim().length > 0) {
      setIsSearching(true);
      searchUsers(query.trim())
        .then(data => {
          // Map API data to Chat type
          const mapped = data.map((user: any) => ({
            id: user.id,
            name: user.name || user.username || '',
            lastMessage: '',
            time: '',
            unread: 0,
            avatar: user.profilePicture,
            status: 'offline',
            type: 'personal',
          }));
          setSearchResults(mapped);
        })
        .catch(err => {
          setSearchResults([]);
          console.error('User search error:', err);
        })
        .finally(() => setIsSearching(false));
    } else {
      setSearchResults([]);
      setIsSearching(false);
    }
  }, []);

  // Memoized displayed chats
  const displayedChats = React.useMemo(() => {
    if (searchQuery.trim().length > 0) {
      return searchResults;
    }
    return chatData.filter((chat: Chat) => {
      const matchesTab = activeTab === 'all' || chat.type === activeTab;
      return matchesTab;
    });
  }, [searchQuery, searchResults, chatData, activeTab]);

  const handleChatPress = (chat: Chat) => {
    navigation.navigate('chatScreen');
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
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 40 }}>
            <Text style={{ color: theme.onSurfaceVariant, fontSize: 16 }}>Loading conversations...</Text>
          </View>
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