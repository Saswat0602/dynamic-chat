import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  KeyboardAvoidingView,
  Platform,
  RefreshControl
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useTheme } from '../../utils/themeHelper';
import { useNavigation, useRoute } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import EmojiPicker from './components/EmojiPicker';
import OptionsModal from './components/OptionsModal';
import OptionsMenuModal from './components/OptionsMenuModal';
import UserDetailsModal from './components/UserDetailsModal';
import { createStyles } from './ChactScreen.style';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/Appnavigator';
import ChatHeader from './components/ChatHeader';
import { conversationApi } from '../../api/conversationApi';
import io from 'socket.io-client';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';

interface Message {
  id: number;
  content: string;
  senderId: number;
  conversationId: number;
  createdAt: string;
  type: string;
  sender?: any;
}

type ChatScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'chatScreen'>;
type ChatScreenRouteProp = RouteProp<RootStackParamList, 'chatScreen'>;

const SOCKET_URL = 'http://192.168.43.134:5050/chat'; 

const ChatScreen = () => {
  const theme = useTheme();
  const navigation = useNavigation<ChatScreenNavigationProp>();
  const route = useRoute<ChatScreenRouteProp>();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [message, setMessage] = useState('');
  const [isEmojiPickerVisible, setIsEmojiPickerVisible] = useState(false);
  const [isOptionsModalVisible, setIsOptionsModalVisible] = useState(false);
  const [isOptionsMenuVisible, setIsOptionsMenuVisible] = useState(false);
  const [isUserDetailsVisible, setIsUserDetailsVisible] = useState(false);
  const [conversation, setConversation] = useState<any>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [socket, setSocket] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const flatListRef = useRef<any>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const auth = useSelector((state: RootState) => state.auth);
  const [noMoreMessages, setNoMoreMessages] = useState(false);

  // Get user data from navigation params
  const userDetails = route.params?.user || {
    id: '',
    name: 'Unknown User',
    phoneNumber: '',
    profilePicture: '',
    username: '',
    isOnline: false,
    lastSeen: '',
    about: '',
  };

  // Fetch messages when ChatScreen is opened or conversation/user changes
  useEffect(() => {
    const fetchOrCreateConversationAndMessages = async () => {
      if (conversation && conversation.id) {
        try {
          const { messages: msgs, hasMore, nextCursor } = await conversationApi.getMessages(conversation.id);
          setMessages(msgs);
          setHasMore(hasMore);
          setNextCursor(nextCursor);
        } catch (err) {
          setMessages([]);
          setHasMore(false);
          setNextCursor(null);
          console.error('Failed to fetch messages:', err);
        }
      } else if (userDetails && userDetails.id) {
        try {
          const conv = await conversationApi.createOrGetPersonalConversation(userDetails.id);
          setConversation(conv);
          const { messages: msgs, hasMore, nextCursor } = await conversationApi.getMessages(conv.id);
          setMessages(msgs);
          setHasMore(hasMore);
          setNextCursor(nextCursor);
        } catch (err) {
          setMessages([]);
          setHasMore(false);
          setNextCursor(null);
          console.error('Failed to get conversation or messages:', err);
        }
      }
    };
    fetchOrCreateConversationAndMessages();
    // eslint-disable-next-line
  }, [conversation?.id, userDetails?.id]);

  // Load more messages (pagination)
  const loadMoreMessages = useCallback(async () => {
    if (!conversation?.id || !hasMore || loadingMore || !nextCursor) return;
    setLoadingMore(true);
    try {
      const { messages: olderMsgs, hasMore: more, nextCursor: newCursor } = await conversationApi.getMessages(conversation.id, nextCursor);
      setMessages(prev => [...olderMsgs, ...prev]);
      setHasMore(more);
      setNextCursor(newCursor);
      if (!more) setNoMoreMessages(true);
    } catch (err) {
      console.error('Failed to load more messages:', err);
    } finally {
      setLoadingMore(false);
    }
  }, [conversation?.id, hasMore, loadingMore, nextCursor]);

  const sendMessage = useCallback(async () => {
    if (!message.trim()) return;

    if (!conversation) {
      try {
        const conv = await conversationApi.createOrGetPersonalConversation(userDetails.id);
        setConversation(conv);
        // Fetch messages for the new conversation
        const msgs = await conversationApi.getMessages(conv.id);
        setMessages(msgs);
        // Send the message
        const sentMsg = await conversationApi.sendMessage(conv.id, message, 'TEXT');
        setMessages(prev => [...prev, sentMsg]);
      } catch (err) {
        console.error('Failed to start conversation or send message:', err);
      }
    } else {
      try {
        const sentMsg = await conversationApi.sendMessage(conversation.id, message, 'TEXT');
        setMessages(prev => [...prev, sentMsg]);
      } catch (err) {
        console.error('Failed to send message:', err);
      }
    }
    setMessage('');
  }, [message, conversation, userDetails.id]);

  // Memoize the MessageItem component
  const MessageItem = useCallback(({ item }: { item: Message }) => {
    const messageAnim = useRef(new Animated.Value(1)).current;
    const isSent = item.senderId === auth.user.id;
    return (
      <Animated.View
        style={[
          styles.messageContainer,
          isSent ? styles.sentMessage : styles.receivedMessage,
          { opacity: messageAnim }
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            isSent ? [styles.sentBubble, { backgroundColor: theme.primary }] : [styles.receivedBubble, { backgroundColor: theme.surface }],
            { maxWidth: '80%', padding: 10, position: 'relative' }
          ]}
        >
          <Text
            style={[
              styles.messageText,
              { color: isSent ? theme.onPrimary : theme.onSurface, paddingRight: 60 }
            ]}
          >
            {item.content}
          </Text>
          <View style={{
            position: 'absolute',
            right: 8,
            bottom: 6,
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: 'transparent'
          }}>
            <Text
              style={[
                styles.timeText,
                { color: isSent ? theme.onPrimary : theme.onSurfaceVariant, fontSize: 11 }
              ]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {item.createdAt
                ? new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
                : ''}
            </Text>
            {isSent && (
              <Text style={[styles.statusIcon, { color: theme.onPrimary, fontSize: 12, marginLeft: 4 }]}>✓</Text>
            )}
          </View>
        </View>
      </Animated.View>
    );
  }, [theme, auth.user.id]);

  const renderMessage = useCallback(({ item }: { item: Message }) => (
    <MessageItem item={item} />
  ), [MessageItem]);

  const keyExtractor = useCallback((item: Message) => item.id.toString(), []);

  return (
    <SafeAreaView style={styles.container}>
      <ChatHeader
        navigation={navigation}
        userDetails={userDetails}
        fadeAnim={fadeAnim}
        slideAnim={slideAnim}
        setIsUserDetailsVisible={setIsUserDetailsVisible}
        setIsOptionsMenuVisible={setIsOptionsMenuVisible}
      />
      <Animated.View
        style={[
          styles.messagesContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <FlashList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={keyExtractor}
          // inverted
          onEndReached={loadMoreMessages}
          onEndReachedThreshold={0.2}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          style={{ backgroundColor: theme.background, flex: 1 }}
          ListFooterComponent={
            loadingMore ? (
              <View style={{ alignItems: 'center', padding: 8 }}>
                <Text style={{ color: theme.onSurfaceVariant, fontSize: 12 }}>Loading more...</Text>
              </View>
            ) : noMoreMessages ? (
              <View style={{ alignItems: 'center', padding: 8 }}>
                <Text style={{ color: theme.onSurfaceVariant, fontSize: 12 }}>No more messages</Text>
              </View>
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              progressViewOffset={10}
              colors={[theme.primary]}
              tintColor={theme.primary}
              title="Loading older messages..."
              titleColor={theme.onSurfaceVariant}
            />
          }
        />
      </Animated.View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Animated.View
          style={[
            styles.inputContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }
          ]}
        >
          <TouchableOpacity
            style={styles.attachButton}
            onPress={() => setIsOptionsModalVisible(true)}
          >
            <Icon name="attach-file" size={24} color={theme.primary} />
          </TouchableOpacity>
          <View style={styles.textInputContainer}>
            <TextInput
              style={styles.textInput}
              placeholder="Type a message..."
              placeholderTextColor={theme.placeholder}
              value={message}
              onChangeText={setMessage}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity
              style={styles.emojiButton}
              onPress={() => setIsEmojiPickerVisible(true)}
            >
              <Icon name="emoji-emotions" size={24} color={theme.onSurfaceVariant} />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.sendButton}
            onPress={sendMessage}
          >
            <Icon name="send" size={24} color={theme.onPrimary} />
          </TouchableOpacity>
        </Animated.View>
      </KeyboardAvoidingView>
      {/* Modals */}
      <EmojiPicker
        isVisible={isEmojiPickerVisible}
        onClose={() => setIsEmojiPickerVisible(false)}
        onEmojiSelected={emoji => setMessage(prev => prev + emoji)}
      />
      <OptionsModal
        isVisible={isOptionsModalVisible}
        onClose={() => setIsOptionsModalVisible(false)}
        onSelectImage={() => setIsOptionsModalVisible(false)}
        onSelectVideo={() => setIsOptionsModalVisible(false)}
        onSelectDocument={() => setIsOptionsModalVisible(false)}
      />
      <OptionsMenuModal
        isVisible={isOptionsMenuVisible}
        onClose={() => setIsOptionsMenuVisible(false)}
        onViewContact={() => {
          setIsOptionsMenuVisible(false);
          setIsUserDetailsVisible(true);
        }}
        onMuteNotifications={() => setIsOptionsMenuVisible(false)}
        onBlockContact={() => setIsOptionsMenuVisible(false)}
        onClearChat={() => setIsOptionsMenuVisible(false)}
      />
      <UserDetailsModal
        isVisible={isUserDetailsVisible}
        onClose={() => setIsUserDetailsVisible(false)}
        user={userDetails}
      />
    </SafeAreaView>
  );
};

export default React.memo(ChatScreen);