import React, {
  useState,
  useRef,
  useCallback,
  useMemo,
  useEffect,
  memo,
  startTransition,
} from 'react';
import {
  View,
  Text,
  SafeAreaView,
  Animated,
  ActivityIndicator,
  InteractionManager,
  Alert,
  AppState,
  Platform,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect } from '@react-navigation/native';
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
import { createThrottle, formatDateForHeader, processMessagesWithDates } from './chatHelperFunction';
import { DateHeader, FloatingDateIndicator } from './components/DateComponents';
import ChatSkeleton from '../../components/loaders/ChatSkeleton';
import ChatBottomItem from './components/ChatBottom';
import { useGlobalContext } from '../../context/GlobalContext';
import { useChatManager } from '../../hooks/useChatManager';
import useChatUserStatus from '../../hooks/useChatUserStatus';
import { ChatState, MessageWithDate, UIState, UserDetails } from '../../types/chatScreenTypes';

// Performance optimizations
const THROTTLE_SCROLL_MS = 16; // 60fps
const FLOATING_DATE_HIDE_DELAY = 2000;
const MESSAGE_LOAD_THRESHOLD = 0.1;
const ESTIMATED_MESSAGE_HEIGHT = 85;
const VISIBLE_CONTENT_POSITION_CONFIG = {
  minIndexForVisible: 0,
  autoscrollToTopThreshold: 10,
};



type ChatScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'chatScreen'>;
type ChatScreenRouteProp = RouteProp<RootStackParamList, 'chatScreen'>;

const ChatScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<ChatScreenNavigationProp>();
  const route = useRoute<ChatScreenRouteProp>();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const auth = useSelector((state: RootState) => state.auth);
  const { chatStatuses } = useGlobalContext();
  const { socket, isConnected } = useSocket();

  // Stable refs
  const flatListRef = useRef<any>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const floatingDateTimer = useRef<NodeJS.Timeout | null>(null);
  const scrollPositionRef = useRef(0);
  const isActiveRef = useRef(true);
  const throttledScrollHandler = useRef<any>(null);

  // User details - memoized and stable
  const userDetails: UserDetails = useMemo(() => ({
    id: route.params?.user?.id || '',
    name: route.params?.user?.name || 'Unknown User',
    phoneNumber: route.params?.user?.phoneNumber || '',
    profilePicture: route.params?.user?.profilePicture || '',
    username: route.params?.user?.username || '',
    isOnline: route.params?.user?.isOnline || false,
    lastSeen: route.params?.user?.lastSeen || '',
    about: route.params?.user?.about || '',
  }), [route.params?.user]);

  // Optimized state structure
  const [chatState, setChatState] = useState<ChatState>(() => ({
    conversation: null,
    messages: [],
    hasMore: true,
    nextCursor: undefined,
    loadingMore: false,
    initialLoading: true,
    showFloatingDate: false,
    floatingDateText: '',
    currentVisibleDate: '',
    error: null,
  }));

  const [uiState, setUIState] = useState<UIState>(() => ({
    message: '',
    modals: {
      emoji: false,
      options: false,
      menu: false,
      userDetails: false,
    },
  }));

  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // User status hook
  const chatUserStatus = useChatUserStatus(userDetails, chatStatuses);

  // Initialize chat manager only after conversation is ready
  const chatManager = useChatManager({
    socket,
    conversationId: chatState.conversation?.id || 0,
    currentUserId: auth?.user?.id || 0,
    onStateUpdate: useCallback((updates: Partial<ChatState>) => {
      if (!isActiveRef.current) return;

      startTransition(() => {
        setChatState(prev => ({ ...prev, ...updates }));
      });
    }, [])
  });

  // Processed messages with proper memoization
  const processedMessages = useMemo(() => {
    if (!chatState.messages.length) return [];

    const sorted = [...chatState.messages].sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return processMessagesWithDates(sorted);
  }, [chatState.messages]);

  // Chat initialization effect
  useEffect(() => {
    const initializeChat = async () => {
      if (!userDetails.id || !isActiveRef.current) return;

      try {
        const targetUserId = typeof userDetails.id === 'string'
          ? parseInt(userDetails.id, 10)
          : userDetails.id;

        if (isNaN(targetUserId)) {
          throw new Error('Invalid user ID');
        }

        const conversation = await conversationApi.createOrGetPersonalConversation(targetUserId);

        if (isActiveRef.current) {
          setChatState(prev => ({
            ...prev,
            conversation,
            initialLoading: false
          }));
        }
      } catch (error) {
        console.error('[ChatScreen] Initialization failed:', error);
        if (isActiveRef.current) {
          setChatState(prev => ({
            ...prev,
            initialLoading: false,
            error: 'Failed to initialize chat. Please try again.'
          }));
        }
      }
    };

    initializeChat();
  }, [userDetails.id]);


  // Process message statuses when screen is focused
  useFocusEffect(
    useCallback(() => {
      if (!chatManager || !chatState.conversation?.id) return;

      const processStatuses = () => {
        InteractionManager.runAfterInteractions(() => {
          chatManager.processMessageStatuses();
        });
      };

      // Process immediately and set up interval
      processStatuses();
      const intervalId = setInterval(processStatuses, 1000);

      return () => {
        clearInterval(intervalId);
      };
    }, [chatManager, chatState.conversation?.id])
  );

  // App state handling
  useEffect(() => {
    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === 'active' && chatManager && chatState.conversation?.id) {
        // Refresh message statuses when app becomes active
        InteractionManager.runAfterInteractions(() => {
          chatManager.processMessageStatuses();
        });
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => subscription?.remove();
  }, [chatManager, chatState.conversation?.id]);

  // Load more messages with proper error handling
  const loadMoreMessages = useCallback(async () => {
    if (!chatManager || !chatState.hasMore || chatState.loadingMore || chatState.initialLoading) {
      return;
    }

    setChatState(prev => ({ ...prev, loadingMore: true }));

    try {
      const result = await chatManager.loadMoreMessages();

      if (!result.success && isActiveRef.current) {
        setChatState(prev => ({
          ...prev,
          loadingMore: false,
          error: result.error || 'Failed to load messages'
        }));
      }
    } catch (error) {
      console.error('[ChatScreen] Load more failed:', error);
      if (isActiveRef.current) {
        setChatState(prev => ({
          ...prev,
          loadingMore: false,
          error: 'Failed to load messages'
        }));
      }
    }
  }, [chatManager, chatState.hasMore, chatState.loadingMore, chatState.initialLoading]);

  // Send message with optimistic updates
  const sendMessage = useCallback(async () => {
    const messageText = uiState.message.trim();
    if (!messageText || !chatManager || !isConnected) {
      if (!isConnected) {
        Alert.alert('Connection Error', 'Please check your internet connection and try again.');
      }
      return;
    }

    // Clear input immediately for better UX
    setUIState(prev => ({ ...prev, message: '' }));

    try {
      const success = await chatManager.sendMessage(messageText);

      if (!success) {
        // Restore message on failure
        setUIState(prev => ({ ...prev, message: messageText }));
        Alert.alert('Send Failed', 'Failed to send message. Please try again.');
      }
    } catch (error) {
      console.error('[ChatScreen] Send message error:', error);
      setUIState(prev => ({ ...prev, message: messageText }));
      Alert.alert('Send Failed', 'Failed to send message. Please try again.');
    }
  }, [uiState.message, chatManager, isConnected]);

  // Optimized scroll handler
  useEffect(() => {
    throttledScrollHandler.current = createThrottle((info: any) => {
      if (!isActiveRef.current) return;

      const { contentOffset, layoutMeasurement, contentSize } = info.nativeEvent;
      const scrollY = contentOffset.y;
      scrollPositionRef.current = scrollY;

      if (scrollY > 50 && processedMessages.length > 0) {
        const viewHeight = layoutMeasurement.height;
        const contentHeight = contentSize.height;
        const scrollRatio = scrollY / Math.max(contentHeight - viewHeight, 1);
        const visibleIndex = Math.floor(scrollRatio * processedMessages.length);
        const safeIndex = Math.min(Math.max(visibleIndex, 0), processedMessages.length - 1);
        const visibleMessage = processedMessages[safeIndex];

        if (visibleMessage && visibleMessage.createdAt) {
          const messageDate = new Date(visibleMessage.createdAt);
          const dateText = formatDateForHeader(messageDate);

          if (dateText !== chatState.currentVisibleDate) {
            setChatState(prev => ({
              ...prev,
              currentVisibleDate: dateText,
              floatingDateText: dateText,
              showFloatingDate: true
            }));

            // Clear previous timer
            if (floatingDateTimer.current) {
              clearTimeout(floatingDateTimer.current);
            }

            // Set new timer
            floatingDateTimer.current = setTimeout(() => {
              if (isActiveRef.current) {
                setChatState(prev => ({ ...prev, showFloatingDate: false }));
              }
            }, FLOATING_DATE_HIDE_DELAY);
          }
        }
      } else {
        setChatState(prev => ({ ...prev, showFloatingDate: false }));
      }
    }, THROTTLE_SCROLL_MS);

    return () => {
      throttledScrollHandler.current?.cancel();
    };
  }, [processedMessages, chatState.currentVisibleDate]);

  const handleScroll = useCallback((info: any) => {
    throttledScrollHandler.current?.(info);
  }, []);

  // Memoized render functions
  const renderMessage = useCallback(({ item }: { item: MessageWithDate }) => {
    return (
      <>
        {item.showDateHeader && (
          <DateHeader text={item.dateHeaderText!} theme={theme} />
        )}
        <MessageItem item={item} />
      </>
    );
  }, [theme]);

  const keyExtractor = useCallback((item: MessageWithDate, index: number) => {
    if (item.showDateHeader) {
      return `date-header-${item.dateHeaderText}-${index}`;
    }
    return `message-${item.id}-${item.createdAt}`;
  }, []);

  const getItemType = useCallback((item: MessageWithDate) => {
    return item.showDateHeader ? 'dateHeader' : 'message';
  }, []);

  const renderListHeaderComponent = useCallback(() => {
    if (!chatState.loadingMore) return null;

    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={theme.primary} />
        <Text style={styles.loadingText}>
          Loading...
        </Text>
      </View>
    );
  }, [chatState.loadingMore, theme, styles]);

  // Modal handlers
  const updateModal = useCallback((modal: keyof UIState['modals'], visible: boolean) => {
    setUIState(prev => ({
      ...prev,
      modals: { ...prev.modals, [modal]: visible }
    }));
  }, []);

  const handleEmojiSelected = useCallback((emoji: string) => {
    setUIState(prev => ({ ...prev, message: prev.message + emoji }));
  }, []);

  const handleViewContact = useCallback(() => {
    setUIState(prev => ({
      ...prev,
      modals: { ...prev.modals, menu: false, userDetails: true }
    }));
  }, []);


  // Loading state
  if (chatState.initialLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <ChatSkeleton />
      </SafeAreaView>
    );
  }

  // Error state
  if (chatState.error) {
    return (
      <SafeAreaView style={[styles.container, styles.errorContainer]}>
        <Text style={styles.errorText}>{chatState.error}</Text>
        <Text
          onPress={() => setChatState(prev => ({ ...prev, error: null, initialLoading: true }))}
          style={styles.retryButton}
        >
          Retry
        </Text>
      </SafeAreaView>
    );
  }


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
        setIsUserDetailsVisible={(visible) => updateModal('userDetails', visible)}
        setIsOptionsMenuVisible={(visible) => updateModal('menu', visible)}
      />

      <Animated.View
        style={[
          styles.messagesContainer,
          styles.animatedContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            marginBottom: keyboardHeight > 0 ? keyboardHeight : 0
          }
        ]}
      >
        <View style={styles.messagesBackground}>
          <FloatingDateIndicator
            visible={chatState.showFloatingDate}
            text={chatState.floatingDateText}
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
            onEndReachedThreshold={MESSAGE_LOAD_THRESHOLD}
            onScroll={handleScroll}
            scrollEventThrottle={THROTTLE_SCROLL_MS}
            showsVerticalScrollIndicator={false}
            ListFooterComponent={renderListHeaderComponent}
            maintainVisibleContentPosition={VISIBLE_CONTENT_POSITION_CONFIG}
            removeClippedSubviews={Platform.OS === 'android'}
            estimatedItemSize={ESTIMATED_MESSAGE_HEIGHT}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
          />
        </View>
      </Animated.View>

      <ChatBottomItem
        message={uiState.message}
        setMessage={(message) => setUIState(prev => ({ ...prev, message }))}
        setIsOptionsModalVisible={(visible) => updateModal('options', visible)}
        setIsEmojiPickerVisible={(visible) => updateModal('emoji', visible)}
        sendMessage={sendMessage}
      />

      {/* Modals */}
      <EmojiPicker
        isVisible={uiState.modals.emoji}
        onClose={() => updateModal('emoji', false)}
        onEmojiSelected={handleEmojiSelected}
      />

      <OptionsModal
        isVisible={uiState.modals.options}
        onClose={() => updateModal('options', false)}
        onSelectImage={() => updateModal('options', false)}
        onSelectVideo={() => updateModal('options', false)}
        onSelectDocument={() => updateModal('options', false)}
      />

      <OptionsMenuModal
        isVisible={uiState.modals.menu}
        onClose={() => updateModal('menu', false)}
        onViewContact={handleViewContact}
        onMuteNotifications={() => updateModal('menu', false)}
        onBlockContact={() => updateModal('menu', false)}
        onClearChat={() => updateModal('menu', false)}
      />

      <UserDetailsModal
        isVisible={uiState.modals.userDetails}
        onClose={() => updateModal('userDetails', false)}
        user={{
          ...userDetails,
          isOnline: chatUserStatus.isOnline,
          lastSeen: chatUserStatus.lastSeen,
        }}
      />
    </SafeAreaView>
  );
};

export default memo(ChatScreen);