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

interface MessageWithDate extends Message {
  showDateHeader?: boolean;
  dateHeaderText?: string;
}

type ChatScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'chatScreen'>;
type ChatScreenRouteProp = RouteProp<RootStackParamList, 'chatScreen'>;

const SOCKET_URL = 'http://192.168.43.134:5050/chat';

// Date utility functions - Optimized for performance and accuracy
const formatDateForHeader = (date: Date): string => {
  const now = new Date();
  const messageDate = new Date(date);
  
  // Get the start of today and yesterday in local timezone
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  // Get the start of message date in local timezone
  const messageDateStart = new Date(messageDate.getFullYear(), messageDate.getMonth(), messageDate.getDate());
  
  const todayTime = today.getTime();
  const yesterdayTime = yesterday.getTime();
  const messageDateTime = messageDateStart.getTime();
  
  if (messageDateTime === todayTime) {
    return 'Today';
  } else if (messageDateTime === yesterdayTime) {
    return 'Yesterday';
  } else {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return `${messageDate.getDate()} ${months[messageDate.getMonth()]} ${messageDate.getFullYear()}`;
  }
};

// Fast date comparison using date strings for better performance
const getDateKey = (date: Date): string => {
  const d = new Date(date);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const processMessagesWithDates = (messages: Message[]): MessageWithDate[] => {
  if (messages.length === 0) return [];

  // Process in chronological order
  const chronological = [...messages].reverse();
  const processedMessages: MessageWithDate[] = [];
  let lastDateKey = '';

  for (let i = 0; i < chronological.length; i++) {
    const currentMessage = chronological[i];
    const currentDate = new Date(currentMessage.createdAt);
    const currentDateKey = getDateKey(currentDate);

    let showDateHeader = false;
    let dateHeaderText = '';

    if (i === 0 || currentDateKey !== lastDateKey) {
      showDateHeader = true;
      dateHeaderText = formatDateForHeader(currentDate);
      lastDateKey = currentDateKey;
    }

    processedMessages.push({
      ...currentMessage,
      showDateHeader,
      dateHeaderText
    });
  }

  // Reverse back for inverted list (newest first)
  return processedMessages.reverse();
};

// Date Header Component
const DateHeader = React.memo(({ text, theme }: { text: string; theme: any }) => (
  <View style={{
    alignItems: 'center',
    marginVertical: 16,
  }}>
    <View style={{
      backgroundColor: theme.surfaceVariant,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 12,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
      elevation: 2,
    }}>
      <Text style={{
        color: theme.onSurfaceVariant,
        fontSize: 12,
        fontWeight: '500',
      }}>
        {text}
      </Text>
    </View>
  </View>
));

// Floating Date Indicator Component
const FloatingDateIndicator = React.memo(({ 
  visible, 
  text, 
  theme 
}: { 
  visible: boolean; 
  text: string; 
  theme: any 
}) => {
  const opacity = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: visible ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [visible, opacity]);
  
  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: 80,
        alignSelf: 'center',
        zIndex: 1000,
        opacity,
        backgroundColor: theme.primary,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        shadowColor: theme.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 4,
      }}
      pointerEvents="none"
    >
      <Text style={{
        color: theme.onPrimary,
        fontSize: 12,
        fontWeight: '600',
      }}>
        {text}
      </Text>
    </Animated.View>
  );
});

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
  const [showFloatingDate, setShowFloatingDate] = useState(false);
  const [floatingDateText, setFloatingDateText] = useState('');
  const [currentVisibleDate, setCurrentVisibleDate] = useState('');
  const flatListRef = useRef<any>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const auth = useSelector((state: RootState) => state.auth);
  const [noMoreMessages, setNoMoreMessages] = useState(false);
  const floatingDateTimer = useRef<NodeJS.Timeout | null>(null);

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

  // Process messages whenever raw messages change - Optimized with useMemo
  const processedMessages = useMemo(() => {
    return processMessagesWithDates(messages);
  }, [messages]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (floatingDateTimer.current) {
        clearTimeout(floatingDateTimer.current);
      }
    };
  }, []);

  // Remove the separate useEffect for processing messages since we're using useMemo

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

  // Handle scroll events for floating date - Optimized for performance
  const handleScroll = useCallback((info: any) => {
    const { contentOffset, layoutMeasurement, contentSize } = info.nativeEvent;
    const scrollY = contentOffset.y;
    const viewHeight = layoutMeasurement.height;
    const contentHeight = contentSize.height;
    
    // Show floating date when scrolling and there are messages
    if (scrollY > 50 && processedMessages.length > 0) {
      // Calculate approximate visible message index more accurately
      const scrollRatio = scrollY / (contentHeight - viewHeight);
      const visibleIndex = Math.floor(scrollRatio * processedMessages.length);
      const safeIndex = Math.min(Math.max(visibleIndex, 0), processedMessages.length - 1);
      
      const visibleMessage = processedMessages[safeIndex];
      
      if (visibleMessage) {
        const messageDate = new Date(visibleMessage.createdAt);
        const dateText = formatDateForHeader(messageDate);
        
        if (dateText !== currentVisibleDate) {
          setCurrentVisibleDate(dateText);
          setFloatingDateText(dateText);
        }
        
        setShowFloatingDate(true);
        
        // Clear existing timer
        if (floatingDateTimer.current) {
          clearTimeout(floatingDateTimer.current);
        }
        
        // Hide floating date after 1.5 seconds of no scrolling
        floatingDateTimer.current = setTimeout(() => {
          setShowFloatingDate(false);
        }, 1500);
      }
    } else {
      setShowFloatingDate(false);
    }
  }, [processedMessages, currentVisibleDate]);

  const renderMessage = useCallback(({ item }: { item: MessageWithDate }) => (
    <>
      {item.showDateHeader && (
        <DateHeader text={item.dateHeaderText!} theme={theme} />
      )}
      <MessageItem item={item} />
    </>
  ), [theme]);

  const keyExtractor = useCallback((item: MessageWithDate) => item.id.toString(), []);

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

  const getItemType = useCallback((item: MessageWithDate) => {
    return item.showDateHeader ? 'messageWithDate' : 'message';
  }, []);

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
          <FloatingDateIndicator 
            visible={showFloatingDate} 
            text={floatingDateText} 
            theme={theme} 
          />
          
          <FlashList
            ref={flatListRef}
            data={processedMessages}
            renderItem={renderMessage}
            keyExtractor={keyExtractor}
            getItemType={getItemType}
            inverted // This makes the list work like WhatsApp
            onEndReached={handleScrollToTop} // Trigger function when scrolling up
            onEndReachedThreshold={0.1}
            onScroll={handleScroll}
            scrollEventThrottle={16}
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