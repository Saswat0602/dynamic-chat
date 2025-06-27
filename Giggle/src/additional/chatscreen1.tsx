import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  Animated,
  ActivityIndicator
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useTheme } from '../../utils/themeHelper';
import { useNavigation, useRoute } from '@react-navigation/native';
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

// Custom hook for debouncing
const useDebounce = (callback: (...args: any[]) => void, delay: number) => {
  const timeoutRef = useRef<NodeJS.Timeout>();
  
  return useCallback((...args: any[]) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => callback(...args), delay);
  }, [callback, delay]);
};

// Custom hook for managing chat state
const useChatState = (userDetails: any) => {
  const [conversation, setConversation] = useState<any>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [chatUserStatus, setChatUserStatus] = useState({
    isOnline: userDetails.isOnline,
    lastSeen: userDetails.lastSeen,
  });

  return {
    conversation,
    setConversation,
    messages,
    setMessages,
    hasMore,
    setHasMore,
    nextCursor,
    setNextCursor,
    loadingMore,
    setLoadingMore,
    initialLoading,
    setInitialLoading,
    chatUserStatus,
    setChatUserStatus,
  };
};

// Custom hook for socket management
const useSocketManagement = (
  socket: any,
  conversation: any,
  messages: Message[],
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>,
  auth: any,
  deliveredEmittedRef: React.MutableRefObject<Set<number>>,
  readEmittedRef: React.MutableRefObject<Set<number>>
) => {
  // Socket event handlers
  const handleMessageDelivered = useCallback((data: { messageId: number; deliveredTo: number[]; deliveredAt: string }) => {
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
  }, [setMessages]);

  const handleMessageRead = useCallback((data: { messageId: number; userId: number; readAt: string }) => {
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
  }, [setMessages]);

  const handleNewMessage = useCallback((msg: Message) => {
    setMessages(prev => {
      if (prev.some(m => m.id === msg.id)) return prev;
      return [msg, ...prev];
    });
  }, [setMessages]);

  // Emit delivery/read status for messages
  const emitMessageStatuses = useCallback(() => {
    if (!socket || !auth?.user?.id || !conversation?.id) return;
    
    messages.forEach(msg => {
      if (msg.senderId !== auth.user.id) {
        // Emit delivered status
        if (
          !(msg.deliveryStatus?.deliveredTo || []).includes(auth.user.id) &&
          !deliveredEmittedRef.current.has(msg.id)
        ) {
          socket.emit('messageDelivered', { messageId: msg.id, conversationId: conversation.id });
          deliveredEmittedRef.current.add(msg.id);
        }
        
        // Emit read status
        if (
          !(msg.deliveryStatus?.readBy || []).includes(auth.user.id) &&
          !readEmittedRef.current.has(msg.id)
        ) {
          socket.emit('messageRead', { messageId: msg.id, conversationId: conversation.id });
          readEmittedRef.current.add(msg.id);
        }
      }
    });
  }, [socket, auth?.user?.id, conversation?.id, messages, deliveredEmittedRef, readEmittedRef]);

  // Setup socket listeners and room management
  useEffect(() => {
    if (!socket) return;

    // Setup listeners
    socket.on('messageDelivered', handleMessageDelivered);
    socket.on('messageRead', handleMessageRead);
    socket.on('newMessage', handleNewMessage);

    // Join conversation room
    if (conversation?.id) {
      socket.emit('joinConversation', { conversationId: conversation.id });
    }

    // Emit message statuses
    emitMessageStatuses();

    return () => {
      socket.off('messageDelivered', handleMessageDelivered);
      socket.off('messageRead', handleMessageRead);
      socket.off('newMessage', handleNewMessage);
      
      if (conversation?.id) {
        socket.emit('leaveConversation', { conversationId: conversation.id });
      }
    };
  }, [socket, conversation?.id, handleMessageDelivered, handleMessageRead, handleNewMessage, emitMessageStatuses]);
};

const ChatScreen = () => {
  const theme = useTheme();
  const navigation = useNavigation<ChatScreenNavigationProp>();
  const route = useRoute<ChatScreenRouteProp>();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { socket } = useSocket();
  const { chatStatuses } = useGlobalContext();
  const auth = useSelector((state: RootState) => state.auth);

  // UI State
  const [message, setMessage] = useState('');
  const [isEmojiPickerVisible, setIsEmojiPickerVisible] = useState(false);
  const [isOptionsModalVisible, setIsOptionsModalVisible] = useState(false);
  const [isOptionsMenuVisible, setIsOptionsMenuVisible] = useState(false);
  const [isUserDetailsVisible, setIsUserDetailsVisible] = useState(false);
  const [showFloatingDate, setShowFloatingDate] = useState(false);
  const [floatingDateText, setFloatingDateText] = useState('');
  const [currentVisibleDate, setCurrentVisibleDate] = useState('');

  // Refs
  const flatListRef = useRef<any>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const floatingDateTimer = useRef<NodeJS.Timeout | null>(null);
  const deliveredEmittedRef = useRef<Set<number>>(new Set());
  const readEmittedRef = useRef<Set<number>>(new Set());

  const userDetails = useMemo(() => route.params?.user || {
    id: '',
    name: 'Unknown User',
    phoneNumber: '',
    profilePicture: '',
    username: '',
    isOnline: false,
    lastSeen: '',
    about: '',
  }, [route.params?.user]);

  // Custom hooks
  const {
    conversation,
    setConversation,
    messages,
    setMessages,
    hasMore,
    setHasMore,
    nextCursor,
    setNextCursor,
    loadingMore,
    setLoadingMore,
    initialLoading,
    setInitialLoading,
    chatUserStatus,
    setChatUserStatus,
  } = useChatState(userDetails);

  // Socket management
  useSocketManagement(
    socket,
    conversation,
    messages,
    setMessages,
    auth,
    deliveredEmittedRef,
    readEmittedRef
  );

  // Memoized processed messages
  const processedMessages = useMemo(() => 
    processMessagesWithDates(messages), 
    [messages]
  );

  // Combined initialization effect
  useEffect(() => {
    let isMounted = true;

    const initialize = async () => {
      setInitialLoading(true);
      
      try {
        // Fetch or create conversation and messages
        let conv = conversation;
        if (!conv && userDetails?.id) {
          conv = await conversationApi.createOrGetPersonalConversation(userDetails.id);
          if (!isMounted) return;
          setConversation(conv);
        }

        if (conv?.id) {
          const { messages: msgs, hasMore, nextCursor } = await conversationApi.getMessages(conv.id);
          if (!isMounted) return;
          setMessages(msgs.reverse());
          setHasMore(hasMore);
          setNextCursor(nextCursor);
        }

        // Update chat user status
        const currentUserId = String(auth.user?.id);
        const otherUserId = String(userDetails.id);
        const globalStatus = chatStatuses?.[otherUserId];
        
        const statusToSet = globalStatus || {
          isOnline: userDetails.isOnline,
          lastSeen: userDetails.lastSeen,
        };
        
        setChatUserStatus(statusToSet);
        
      } catch (err) {
        if (isMounted) {
          setMessages([]);
          setHasMore(false);
          setNextCursor(null);
          console.error('Failed to initialize chat:', err);
        }
      } finally {
        if (isMounted) setInitialLoading(false);
      }
    };

    initialize();

    return () => {
      isMounted = false;
      if (floatingDateTimer.current) {
        clearTimeout(floatingDateTimer.current);
      }
    };
  }, [userDetails.id, chatStatuses, auth.user?.id]); // Reduced dependencies

  // Debounced scroll handler
  const debouncedScrollHandler = useDebounce((info: any) => {
    const { contentOffset, layoutMeasurement, contentSize } = info.nativeEvent;
    const scrollY = contentOffset.y;
    const viewHeight = layoutMeasurement.height;
    const contentHeight = contentSize.height;

    if (scrollY > 50 && processedMessages.length > 0) {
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

        if (floatingDateTimer.current) {
          clearTimeout(floatingDateTimer.current);
        }

        floatingDateTimer.current = setTimeout(() => {
          setShowFloatingDate(false);
        }, 1500);
      }
    } else {
      setShowFloatingDate(false);
    }
  }, 100);

  // Optimized callbacks
  const loadMoreMessages = useCallback(async () => {
    if (!conversation?.id || !hasMore || loadingMore || !nextCursor) return;

    setLoadingMore(true);
    try {
      const { messages: olderMsgs, hasMore: more, nextCursor: newCursor } = 
        await conversationApi.getMessages(conversation.id, nextCursor);

      setMessages(prev => [...prev, ...olderMsgs.reverse()]);
      setHasMore(more);
      setNextCursor(newCursor);
    } catch (err) {
      console.error('Failed to load more messages:', err);
    } finally {
      setLoadingMore(false);
    }
  }, [conversation?.id, hasMore, loadingMore, nextCursor]);

  const sendMessage = useCallback(async () => {
    if (!message.trim()) return;
    
    const messageText = message.trim();
    setMessage('');
    const messageType = 'TEXT';

    try {
      let conv = conversation;
      if (!conv) {
        conv = await conversationApi.createOrGetPersonalConversation(userDetails.id);
        setConversation(conv);
      }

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
      setMessage(messageText); // Restore message on error
      console.error('Failed to send message:', err);
    }
  }, [message, conversation, userDetails.id, socket, auth.user?.id]);

  // Memoized render functions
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
      return `date-header-${item.dateHeaderText}-${index}`;
    }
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

  // Memoized user details with status
  const userDetailsWithStatus = useMemo(() => ({
    ...userDetails,
    isOnline: chatUserStatus.isOnline,
    lastSeen: chatUserStatus.lastSeen,
  }), [userDetails, chatUserStatus]);

  if (initialLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <ChatSkeleton />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ChatHeader
        navigation={navigation}
        userDetails={userDetailsWithStatus}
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
            inverted
            onEndReached={loadMoreMessages}
            onEndReachedThreshold={0.1}
            onScroll={debouncedScrollHandler}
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
        user={userDetailsWithStatus}
      />
    </SafeAreaView>
  );
};

export default React.memo(ChatScreen);