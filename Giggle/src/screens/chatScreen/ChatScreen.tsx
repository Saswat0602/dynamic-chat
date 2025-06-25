import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Dimensions,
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
import { createStyles } from './ChactScree.style';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/Appnavigator';

interface Message {
  id: string;
  text: string;
  sent: boolean;
  time: string;
  status: string;
}

type ChatScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'chatScreen'>;
type ChatScreenRouteProp = RouteProp<RootStackParamList, 'chatScreen'>;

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
  
  // Get user data from navigation params
  const userDetails = route.params?.user || {
    name: 'Unknown User',
    avatar: 'https://via.placeholder.com/150',
    phone: 'No phone',
    about: 'No bio available'
  };

  // Format last seen date
  const formatLastSeen = (lastSeen: string) => {
    if (!lastSeen) return 'last seen recently';
    
    const date = new Date(lastSeen);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'last seen recently';
    if (diffInHours < 24) return `last seen ${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `last seen ${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
    
    return `last seen ${date.toLocaleDateString()}`;
  };

  // Get user initials for avatar
  const getUserInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const flatListRef = useRef<any>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Memoize handlers
  const handleEmojiSelected = useCallback((emoji: string) => {
    setMessage(prev => prev + emoji);
    setIsEmojiPickerVisible(false);
  }, []);

  const handleSelectImage = useCallback(() => {
    setIsOptionsModalVisible(false);
    console.log('Select image');
  }, []);

  const handleSelectVideo = useCallback(() => {
    setIsOptionsModalVisible(false);
    console.log('Select video');
  }, []);

  const handleSelectDocument = useCallback(() => {
    setIsOptionsModalVisible(false);
    console.log('Select document');
  }, []);

  const handleViewContact = useCallback(() => {
    setIsOptionsMenuVisible(false);
    setIsUserDetailsVisible(true);
  }, []);

  const handleMuteNotifications = useCallback(() => {
    setIsOptionsMenuVisible(false);
    console.log('Mute notifications');
  }, []);

  const handleBlockContact = useCallback(() => {
    setIsOptionsMenuVisible(false);
    console.log('Block contact');
  }, []);

  const handleClearChat = useCallback(() => {
    setIsOptionsMenuVisible(false);
    console.log('Clear chat');
  }, []);

  const sendMessage = useCallback(() => {
    if (message.trim()) {
      const newMessage = {
        id: Date.now().toString(),
        text: message,
        sent: true,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: 'sent'
      };

      setMessages(prev => [...prev, newMessage]);
      setMessage('');

      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [message]);

  // Memoize the MessageItem component
  const MessageItem = useCallback(({ item, index }: any) => {
    const messageAnim = useRef(new Animated.Value(1)).current;

    return (
      <Animated.View
        style={[
          styles.messageContainer,
          item.sent ? styles.sentMessage : styles.receivedMessage,
          { opacity: messageAnim }
        ]}
      >
        <View style={[
          styles.messageBubble,
          item.sent ?
            [styles.sentBubble, { backgroundColor: theme.primary }] :
            [styles.receivedBubble, { backgroundColor: theme.surface }]
        ]}>
          <Text style={[
            styles.messageText,
            { color: item.sent ? theme.onPrimary : theme.onSurface }
          ]}>
            {item.text}
          </Text>
          <View style={styles.messageFooter}>
            <Text style={[
              styles.timeText,
              { color: item.sent ? theme.onPrimary : theme.onSurfaceVariant }
            ]}>
              {item.time}
            </Text>
            {item.sent && (
              <Text style={[styles.statusIcon, { color: theme.onPrimary }]}>
                {item.status === 'sent' ? '✓' : item.status === 'delivered' ? '✓✓' : '✓✓'}
              </Text>
            )}
          </View>
        </View>
      </Animated.View>
    );
  }, [theme]);

  // Memoize the renderMessage function
  const renderMessage = useCallback(({ item, index }: any) => (
    <MessageItem item={item} index={index} />
  ), [MessageItem]);

  // Memoize the keyExtractor function
  const keyExtractor = useCallback((item: any) => item.id, []);

  // Add this new function to load older messages
  const loadOlderMessages = useCallback(async () => {
    if (isLoadingMore || !hasMoreMessages) return;

    console.log('Loading older messages...');
    setIsLoadingMore(true);

    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Simulate older messages
      const olderMessages = [
        {
          id: Date.now().toString() + '-1',
          text: 'This is an older message 1',
          sent: false,
          time: '10:20 AM',
          status: 'delivered'
        },
        {
          id: Date.now().toString() + '-2',
          text: 'This is an older message 2',
          sent: true,
          time: '10:19 AM',
          status: 'read'
        },
        {
          id: Date.now().toString() + '-3',
          text: 'This is an older message 3',
          sent: false,
          time: '10:18 AM',
          status: 'delivered'
        }
      ];

      // Add older messages to the beginning of the messages array
      setMessages(prevMessages => [...olderMessages, ...prevMessages]);

      // Simulate no more messages after 3 loads
      if (messages.length > 15) {
        setHasMoreMessages(false);
        console.log('No more messages to load');
      }
    } catch (error) {
      console.error('Error loading older messages:', error);
    } finally {
      setIsLoadingMore(false);
      setRefreshing(false);
    }
  }, [isLoadingMore, hasMoreMessages, messages.length]);

  const onRefresh = useCallback(() => {
    if (!isLoadingMore && hasMoreMessages) {
      setRefreshing(true);
      loadOlderMessages();
    }
  }, [isLoadingMore, hasMoreMessages, loadOlderMessages]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Custom Header */}
      <Animated.View
        style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-back" size={24} color={theme.onSurface} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerInfo}
          onPress={() => setIsUserDetailsVisible(true)}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {userDetails.profilePicture ? '' : getUserInitials(userDetails.name)}
            </Text>
          </View>
          <View style={styles.headerTextContainer}>
            <Text style={styles.contactName}>{userDetails.name}</Text>
            <Text style={styles.lastSeen}>
              {userDetails.isOnline ? 'online' : formatLastSeen(userDetails.lastSeen)}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.actionButton}>
            <Icon name="call" size={24} color={theme.onSurface} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Icon name="videocam" size={24} color={theme.onSurface} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setIsOptionsMenuVisible(true)}
          >
            <Icon name="more-vert" size={24} color={theme.onSurface} />
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Messages List */}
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
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          estimatedItemSize={80}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              progressViewOffset={10}
              colors={[theme.primary]}
              tintColor={theme.primary}
              title="Loading older messages..."
              titleColor={theme.onSurfaceVariant}
            />
          }
        />
      </Animated.View>

      {/* Input Area */}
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
        onEmojiSelected={handleEmojiSelected}
      />

      <OptionsModal
        isVisible={isOptionsModalVisible}
        onClose={() => setIsOptionsModalVisible(false)}
        onSelectImage={handleSelectImage}
        onSelectVideo={handleSelectVideo}
        onSelectDocument={handleSelectDocument}
      />

      <OptionsMenuModal
        isVisible={isOptionsMenuVisible}
        onClose={() => setIsOptionsMenuVisible(false)}
        onViewContact={handleViewContact}
        onMuteNotifications={handleMuteNotifications}
        onBlockContact={handleBlockContact}
        onClearChat={handleClearChat}
      />

      <UserDetailsModal
        isVisible={isUserDetailsVisible}
        onClose={() => setIsUserDetailsVisible(false)}
        user={userDetails}
      />
    </SafeAreaView>
  );
};

// Add these styles to your existing styles
const styles = StyleSheet.create({
  // ... existing styles ...
  loadingContainer: {
    padding: 10,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
  },
});

export default React.memo(ChatScreen);