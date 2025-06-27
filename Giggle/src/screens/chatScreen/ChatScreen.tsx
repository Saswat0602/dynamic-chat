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
import { useSocket } from '../../context/SocketContext';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';
import MessageItem from './components/MessageItem';
import { formatDateForHeader, processMessagesWithDates } from './chatHelperFunction';
import { DateHeader, FloatingDateIndicator } from './components/DateComponents';
import ChatSkeleton from '../../components/loaders/ChatSkeleton';
import ChatBottomItem from './components/ChatBottom';
import { useGlobalContext } from '../../context/GlobalContext';

interface Message {
  id: number;
  content: string;
  senderId: number;
  conversationId: number;
  createdAt: string;
  type: string;
  sender?: any;
  deliveryStatus?: {
    isDelivered: boolean;
    deliveredTo: number[];
    isRead: boolean;
    readBy: number[];
    myStatus?: any;
  };
}

interface MessageWithDate extends Message {
  showDateHeader?: boolean;
  dateHeaderText?: string;
}

type ChatScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'chatScreen'>;
type ChatScreenRouteProp = RouteProp<RootStackParamList, 'chatScreen'>;

// Date Header Component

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
  const [showFloatingDate, setShowFloatingDate] = useState(false);
  const [floatingDateText, setFloatingDateText] = useState('');
  const [currentVisibleDate, setCurrentVisibleDate] = useState('');
  const flatListRef = useRef<any>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const auth = useSelector((state: RootState) => state.auth);
  const floatingDateTimer = useRef<NodeJS.Timeout | null>(null);
  const deliveredEmittedRef = useRef<Set<number>>(new Set());
  const readEmittedRef = useRef<Set<number>>(new Set());
  const { socket } = useSocket();
  const { chatStatuses } = useGlobalContext();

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

  // Add state for real-time chat user status (after userDetails is defined)
  const [chatUserStatus, setChatUserStatus] = useState({
    isOnline: userDetails.isOnline,
    lastSeen: userDetails.lastSeen,
  });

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

  useEffect(() => {
    let isMounted = true;
    const fetchOrCreateConversationAndMessages = async () => {
      setInitialLoading(true);
      try {
        let conv = conversation;
        if (!conv && userDetails && userDetails.id) {
          conv = await conversationApi.createOrGetPersonalConversation(userDetails.id);
          if (!isMounted) return;
          setConversation(conv);
        }
        if (conv && conv.id) {
          const { messages: msgs, hasMore, nextCursor } = await conversationApi.getMessages(conv.id);
          if (!isMounted) return;
          setMessages(msgs.reverse());
          setHasMore(hasMore);
          setNextCursor(nextCursor);
        }
      } catch (err) {
        if (isMounted) {
          setMessages([]);
          setHasMore(false);
          setNextCursor(null);
          console.error('Failed to get conversation or messages:', err);
        }
      } finally {
        if (isMounted) setInitialLoading(false);
      }
    };
    fetchOrCreateConversationAndMessages();
    return () => { isMounted = false; };
  }, [conversation, userDetails?.id]);

  // Listen for delivery/read events and update message state
  useEffect(() => {
    if (!socket) return;
    // Delivered
    socket.on('messageDelivered', (data: { messageId: number; deliveredTo: number[]; deliveredAt: string }) => {
      setMessages(prevMsgs => prevMsgs.map(msg =>
        msg.id === data.messageId
          ? {
              ...msg,
              deliveryStatus: {
                ...msg.deliveryStatus,
                isDelivered: true,
                deliveredTo: data.deliveredTo || [],
                isRead: msg.deliveryStatus?.isRead ?? false,
                readBy: msg.deliveryStatus?.readBy ?? [],
                myStatus: msg.deliveryStatus?.myStatus ?? {},
              },
            }
          : msg
      ));
    });
    // Read
    socket.on('messageRead', (data: { messageId: number; userId: number; readAt: string }) => {
      setMessages(prevMsgs => prevMsgs.map(msg => {
        if (msg.id === data.messageId) {
          const prevReadBy = msg.deliveryStatus?.readBy ?? [];
          return {
            ...msg,
            deliveryStatus: {
              ...msg.deliveryStatus,
              isRead: true,
              readBy: prevReadBy.includes(data.userId) ? prevReadBy : [...prevReadBy, data.userId],
              isDelivered: msg.deliveryStatus?.isDelivered ?? false,
              deliveredTo: msg.deliveryStatus?.deliveredTo ?? [],
              myStatus: msg.deliveryStatus?.myStatus ?? {},
            },
          };
        }
        return msg;
      }));
    });
    return () => {
      socket.off('messageDelivered');
      socket.off('messageRead');
    };
  }, []);

  // Emit delivery/read events for received messages (prevent infinite loop)
  useEffect(() => {
    if (!socket || !auth?.user?.id || !conversation?.id) return;
    messages.forEach(msg => {
      // If message is not sent by me and not delivered, emit delivered
      if (
        msg.senderId !== auth.user.id &&
        !(msg.deliveryStatus?.deliveredTo || []).includes(auth.user.id) &&
        !deliveredEmittedRef.current.has(msg.id)
      ) {
        socket.emit('messageDelivered', { messageId: msg.id, conversationId: conversation.id });
        deliveredEmittedRef.current.add(msg.id);
      }
      // If message is not sent by me and not read, emit read
      if (
        msg.senderId !== auth.user.id &&
        !(msg.deliveryStatus?.readBy || []).includes(auth.user.id) &&
        !readEmittedRef.current.has(msg.id)
      ) {
        socket.emit('messageRead', { messageId: msg.id, conversationId: conversation.id });
        readEmittedRef.current.add(msg.id);
      }
    });
  }, [messages, auth?.user?.id, conversation?.id]);

  // 2. Join conversation room when conversation is loaded and socket is ready
  useEffect(() => {
    if (socket && conversation?.id) {
      socket.emit('joinConversation', { conversationId: conversation.id });
      // Listen for new messages
      socket.on('newMessage', (msg: Message) => {
        setMessages(prev => {
          // Prevent duplicate messages by id
          if (prev.some(m => m.id === msg.id)) return prev;
          return [msg, ...prev];
        });
      });
    }
    // Cleanup listeners on unmount or when conversation/socket changes
    return () => {
      if (socket) {
        socket.off('newMessage');
        if (conversation?.id) {
          socket.emit('leaveConversation', { conversationId: conversation.id });
        }
      }
    };
  }, [conversation?.id]);

  // Update chatUserStatus when userDetails changes (e.g., on navigation)
  useEffect(() => {
    const next = { isOnline: userDetails.isOnline, lastSeen: userDetails.lastSeen };
    setChatUserStatus(next);
    console.log('[CHAT] chatUserStatus set from userDetails:', next);
  }, [userDetails.isOnline, userDetails.lastSeen]);

  useEffect(() => {
    // When chat opens, check global online status for this user
    const currentUserId = String(auth.user?.id);
    const otherUserId = String(userDetails.id);
    console.log('[CHAT] Current user ID:', currentUserId, 'Other user ID:', otherUserId);
    const status = chatStatuses?.[otherUserId];
    if (status) {
      setChatUserStatus({
        isOnline: status.isOnline,
        lastSeen: status.lastSeen,
      });
      console.log('[CHAT] chatUserStatus set from global chatStatuses:', status);
    } else {
      setChatUserStatus({
        isOnline: userDetails.isOnline,
        lastSeen: userDetails.lastSeen,
      });
      console.log('[CHAT] chatUserStatus set from userDetails:', { isOnline: userDetails.isOnline, lastSeen: userDetails.lastSeen });
    }
  }, [userDetails.id, chatStatuses, auth.user?.id]);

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
    } catch (err) {
      console.error('Failed to load more messages:', err);
    } finally {
      setLoadingMore(false);
    }
  }, [conversation?.id, hasMore, loadingMore, nextCursor]);

  console.log("oooo")

  // 3. Send message via socket if available, else fallback to HTTP
  const sendMessage = useCallback(async () => {
    if (!message.trim()) return;
    const messageText = message.trim();
    setMessage('');
    const messageType = 'TEXT'; // Always send as string
    if (!conversation) {
      try {
        const conv = await conversationApi.createOrGetPersonalConversation(userDetails.id);
        setConversation(conv);
        if (socket) {
          socket.emit('sendMessage', {
            conversationId: conv.id,
            senderId: auth.user.id,
            content: messageText,
            messageType,
          });
        } else {
          const sentMsg = await conversationApi.sendMessage(conv.id, messageText, messageType);
          setMessages(prev => [sentMsg, ...prev]);
        }
      } catch (err) {
        setMessage(messageText);
      }
    } else {
      try {
        if (socket) {
          socket.emit('sendMessage', {
            conversationId: conversation.id,
            senderId: auth.user.id,
            content: messageText,
            messageType,
          });
        } else {
          const sentMsg = await conversationApi.sendMessage(conversation.id, messageText, messageType);
          setMessages(prev => [sentMsg, ...prev]);
        }
      } catch (err) {
        setMessage(messageText);
      }
    }
  }, [message, conversation, userDetails.id, socket, auth.user?.id]);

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

  const keyExtractor = useCallback((item: MessageWithDate, index: number) => {
    if (item.showDateHeader) {
      // Use a unique key for date headers
      return `date-header-${item.dateHeaderText}-${index}`;
    }
    // Use id and createdAt for uniqueness
    return `${item.id}-${item.createdAt}`;
  }, []);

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
        <ChatSkeleton />
      </SafeAreaView>
    );
  }

  console.log('[CHAT] Rendering ChatHeader with:', { isOnline: chatUserStatus.isOnline, lastSeen: chatUserStatus.lastSeen });
  console.log('[CHAT] Rendering UserDetailsModal with:', { isOnline: chatUserStatus.isOnline, lastSeen: chatUserStatus.lastSeen });

  return (
    <SafeAreaView style={styles.container}>
      <ChatHeader
        navigation={navigation}
        userDetails={{
          ...userDetails,
          isOnline: chatUserStatus.isOnline,
          lastSeen: chatUserStatus.lastSeen,
        }}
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

      <ChatBottomItem
        message={message}
        setMessage={setMessage}
        setIsOptionsModalVisible={setIsOptionsModalVisible}
        setIsEmojiPickerVisible={setIsEmojiPickerVisible}
        sendMessage={sendMessage}
      />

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
        user={{
          ...userDetails,
          isOnline: chatUserStatus.isOnline,
          lastSeen: chatUserStatus.lastSeen,
        }}
      />
    </SafeAreaView>
  );
};

export default React.memo(ChatScreen);