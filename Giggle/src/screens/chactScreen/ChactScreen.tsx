import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TextInput, 
  TouchableOpacity, 
  SafeAreaView,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { useTheme } from '../../utils/themeHelper';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import EmojiPicker from './components/EmojiPicker';
import OptionsModal from './components/OptionsModal';
import OptionsMenuModal from './components/OptionsMenuModal';
import UserDetailsModal from './components/UserDetailsModal';

const { width, height } = Dimensions.get('window');

const ChatScreen = () => {
  const theme = useTheme();
  const navigation = useNavigation();
  const [message, setMessage] = useState('');
  const [isEmojiPickerVisible, setIsEmojiPickerVisible] = useState(false);
  const [isOptionsModalVisible, setIsOptionsModalVisible] = useState(false);
  const [isOptionsMenuVisible, setIsOptionsMenuVisible] = useState(false);
  const [isUserDetailsVisible, setIsUserDetailsVisible] = useState(false);
  const [userDetails] = useState({
    name: 'John Doe',
    avatar: 'https://via.placeholder.com/150',
    phone: '+1 234 567 8900',
    about: 'Hey there! I am using Giggle.'
  });
  const [messages, setMessages] = useState([
    {
      id: '1',
      text: 'Hey! How are you doing?',
      sent: false,
      time: '10:30 AM',
      status: 'delivered'
    },
    {
      id: '2',
      text: 'I\'m doing great! Just finished my project. What about you?',
      sent: true,
      time: '10:32 AM',
      status: 'read'
    },
    {
      id: '3',
      text: 'That\'s awesome! I\'m just chilling at home today. Want to grab coffee later?',
      sent: false,
      time: '10:35 AM',
      status: 'delivered'
    },
    {
      id: '4',
      text: 'Sure! How about 3 PM at our usual spot?',
      sent: true,
      time: '10:36 AM',
      status: 'read'
    },
    {
      id: '5',
      text: 'Perfect! See you there 😊',
      sent: false,
      time: '10:37 AM',
      status: 'delivered'
    }
  ]);

  const flatListRef = useRef<any>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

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
    const messageAnim = useRef(new Animated.Value(0)).current;
    
    useEffect(() => {
      Animated.timing(messageAnim, {
        toValue: 1,
        duration: 300,
        delay: index * 100,
        useNativeDriver: true,
      }).start();
    }, [index]);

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

  // Memoize the styles
  const styles = useMemo(() => StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.primary,
      paddingHorizontal: 16,
      paddingVertical: 12,
      elevation: 4,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
    },
    backButton: {
      padding: 8,
      marginRight: 8,
    },
    backIcon: {
      fontSize: 20,
      color: theme.onPrimary,
      fontWeight: 'bold',
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.secondary,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    avatarText: {
      color: theme.onPrimary,
      fontSize: 16,
      fontWeight: 'bold',
    },
    headerInfo: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
    },
    headerTextContainer: {
      flex: 1,
    },
    contactName: {
      color: theme.onPrimary,
      fontSize: 18,
      fontWeight: '600',
    },
    lastSeen: {
      color: theme.onPrimary,
      fontSize: 12,
      opacity: 0.8,
    },
    headerActions: {
      flexDirection: 'row',
    },
    actionButton: {
      padding: 8,
      marginLeft: 8,
    },
    actionIcon: {
      fontSize: 20,
      color: theme.onPrimary,
    },
    messagesContainer: {
      flex: 1,
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    messageContainer: {
      marginVertical: 4,
    },
    sentMessage: {
      alignItems: 'flex-end',
    },
    receivedMessage: {
      alignItems: 'flex-start',
    },
    messageBubble: {
      maxWidth: width * 0.75,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 18,
      elevation: 1,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
    },
    sentBubble: {
      borderBottomRightRadius: 4,
    },
    receivedBubble: {
      borderBottomLeftRadius: 4,
      borderWidth: 1,
      borderColor: theme.outline,
    },
    messageText: {
      fontSize: 16,
      lineHeight: 20,
    },
    messageFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      marginTop: 4,
    },
    timeText: {
      fontSize: 12,
      opacity: 0.7,
    },
    statusIcon: {
      fontSize: 12,
      marginLeft: 4,
      opacity: 0.8,
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: theme.surface,
      borderTopWidth: 1,
      borderTopColor: theme.outline,
      elevation: 8,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: -2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
    },
    attachButton: {
      padding: 8,
      marginRight: 8,
    },
    attachIcon: {
      fontSize: 24,
      color: theme.primary,
    },
    textInputContainer: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.inputBackground,
      borderRadius: 24,
      paddingHorizontal: 16,
      paddingVertical: 8,
      marginRight: 8,
      elevation: 1,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
    },
    textInput: {
      flex: 1,
      fontSize: 16,
      color: theme.onSurface,
      maxHeight: 100,
    },
    emojiButton: {
      padding: 4,
      marginLeft: 8,
    },
    emojiIcon: {
      fontSize: 20,
      color: theme.onSurfaceVariant,
    },
    sendButton: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: theme.primary,
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 3,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
    },
    sendIcon: {
      fontSize: 20,
      color: theme.onPrimary,
      fontWeight: 'bold',
    },
  }), [theme]);

  // Initial animation
  useEffect(() => {
    const animation = Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      })
    ]);

    animation.start();

    return () => {
      animation.stop();
    };
  }, []);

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
          <Icon name="arrow-back" size={24} color={theme.onPrimary} />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.headerInfo}
          onPress={() => setIsUserDetailsVisible(true)}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>JD</Text>
          </View>
          <View style={styles.headerTextContainer}>
            <Text style={styles.contactName}>{userDetails.name}</Text>
            <Text style={styles.lastSeen}>last seen today at 10:37 AM</Text>
          </View>
        </TouchableOpacity>
        
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.actionButton}>
            <Icon name="call" size={24} color={theme.onPrimary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Icon name="videocam" size={24} color={theme.onPrimary} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => setIsOptionsMenuVisible(true)}
          >
            <Icon name="more-vert" size={24} color={theme.onPrimary} />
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
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={keyExtractor}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          removeClippedSubviews={true}
          maxToRenderPerBatch={10}
          windowSize={10}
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

export default React.memo(ChatScreen);