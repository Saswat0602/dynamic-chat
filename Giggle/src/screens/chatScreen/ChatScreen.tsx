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
  ActivityIndicator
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
import MessageItem from './components/MessageItem';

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
  const [initialLoading, setInitialLoading] = useState(true);
  const [socket, setSocket] = useState<any>(null);
  const flatListRef = useRef<any>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const auth = useSelector((state: RootState) => state.auth);
  const [noMoreMessages, setNoMoreMessages] = useState(false);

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

  useEffect(() => {
    const fetchOrCreateConversationAndMessages = async () => {
      setInitialLoading(true);
      try {
        if (conversation && conversation.id) {
          const { messages: msgs, hasMore, nextCursor } = await conversationApi.getMessages(conversation.id);
          setMessages(msgs.reverse()); // Reverse for inverted list
          setHasMore(hasMore);
          setNextCursor(nextCursor);
        } else if (userDetails && userDetails.id) {
          const conv = await conversationApi.createOrGetPersonalConversation(userDetails.id);
          setConversation(conv);
          const { messages: msgs, hasMore, nextCursor } = await conversationApi.getMessages(conv.id);
          setMessages(msgs.reverse()); // Reverse for inverted list
          setHasMore(hasMore);
          setNextCursor(nextCursor);
        }
      } catch (err) {
        setMessages([]);
        setHasMore(false);
        setNextCursor(null);
        console.error('Failed to get conversation or messages:', err);
      } finally {
        setInitialLoading(false);
      }
    };

    fetchOrCreateConversationAndMessages();
  }, [conversation?.id, userDetails?.id]);

  const handleScrollToTop = useCallback(() => {
    console.log('User scrolled to top - trigger your function here');
    setLoadingMore(true);

    // Simulate loading - replace this with your actual logic
    setTimeout(() => {
      setLoadingMore(false);
      // Add your pagination/loading logic here
    }, 2000);
  }, []);

  const loadMoreMessages = useCallback(async () => {
    if (!conversation?.id || !hasMore || loadingMore || !nextCursor) return;

    setLoadingMore(true);
    try {
      const { messages: olderMsgs, hasMore: more, nextCursor: newCursor } = await conversationApi.getMessages(conversation.id, nextCursor);

      // Add older messages to the end of the array (since list is inverted)
      setMessages(prev => [...prev, ...olderMsgs.reverse()]);
      setHasMore(more);
      setNextCursor(newCursor);

      if (!more) {
        setNoMoreMessages(true);
      }
    } catch (err) {
      console.error('Failed to load more messages:', err);
    } finally {
      setLoadingMore(false);
    }
  }, [conversation?.id, hasMore, loadingMore, nextCursor]);

  const sendMessage = useCallback(async () => {
    if (!message.trim()) return;

    const messageText = message.trim();
    setMessage(''); // Clear input immediately for better UX

    if (!conversation) {
      try {
        const conv = await conversationApi.createOrGetPersonalConversation(userDetails.id);
        setConversation(conv);

        // Send the message
        const sentMsg = await conversationApi.sendMessage(conv.id, messageText, 'TEXT');
        setMessages(prev => [sentMsg, ...prev]); // Add to beginning for inverted list
      } catch (err) {
        console.error('Failed to start conversation or send message:', err);
        setMessage(messageText); // Restore message on error
      }
    } else {
      try {
        const sentMsg = await conversationApi.sendMessage(conversation.id, messageText, 'TEXT');
        setMessages(prev => [sentMsg, ...prev]); // Add to beginning for inverted list
      } catch (err) {
        console.error('Failed to send message:', err);
        setMessage(messageText); // Restore message on error
      }
    }
  }, [message, conversation, userDetails.id]);

  const renderMessage = useCallback(({ item }: { item: Message }) => (
    <MessageItem item={item} />
  ), []);

  const keyExtractor = useCallback((item: Message) => item.id.toString(), []);

  const renderListHeaderComponent = useCallback(() => {
    if (!loadingMore) return null;
    return (
      <View style={{
        alignItems: 'center',
        paddingVertical: 16,
        backgroundColor: theme.background
      }}>
        <ActivityIndicator size="small" color={theme.primary} />
        <Text style={{
          color: theme.onSurfaceVariant,
          fontSize: 12,
          marginTop: 8
        }}>
          Loading...
        </Text>
      </View>
    );
  }, [loadingMore, theme]);

  if (initialLoading) {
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
        <View style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: theme.background
        }}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={{
            color: theme.onSurfaceVariant,
            fontSize: 14,
            marginTop: 16
          }}>
            Loading messages...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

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
        <View style={{ backgroundColor: theme.background, flex: 1 }}>
          <FlashList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={keyExtractor}
            inverted // This makes the list work like WhatsApp
            onEndReached={handleScrollToTop} // Trigger function when scrolling up
            onEndReachedThreshold={0.1}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: 8 }}
            ListFooterComponent={renderListHeaderComponent}
            maintainVisibleContentPosition={{
              minIndexForVisible: 0,
              autoscrollToTopThreshold: 10,
            }}
            estimatedItemSize={80}
            removeClippedSubviews={true}
          />
        </View>
      </Animated.View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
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
              style={[styles.textInput, {
                maxHeight: 100, // Limit height for multiline
                textAlignVertical: 'top'
              }]}
              placeholder="Type a message..."
              placeholderTextColor={theme.placeholder}
              value={message}
              onChangeText={setMessage}
              multiline
              maxLength={1000}
              returnKeyType="default"
              blurOnSubmit={false}
            />
            <TouchableOpacity
              style={styles.emojiButton}
              onPress={() => setIsEmojiPickerVisible(true)}
            >
              <Icon name="emoji-emotions" size={24} color={theme.onSurfaceVariant} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.sendButton, {
              backgroundColor: message.trim() ? theme.primary : theme.surfaceVariant
            }]}
            onPress={sendMessage}
            disabled={!message.trim()}
          >
            <Icon
              name="send"
              size={24}
              color={message.trim() ? theme.onPrimary : theme.onSurfaceVariant}
            />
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