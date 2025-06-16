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
import { createStyles } from './ChactScree.style';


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
  const styles = useMemo(() => createStyles(theme), [theme]);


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