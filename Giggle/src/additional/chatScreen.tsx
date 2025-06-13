import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TextInput, 
  TouchableOpacity, 
  SafeAreaView,
  StatusBar,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { useTheme } from '../../utils/themeHelper';

const { width, height } = Dimensions.get('window');

const ChatScreen = () => {
  const theme = useTheme();
  const [message, setMessage] = useState('');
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

  const flatListRef = useRef(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    Animated.parallel([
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
    ]).start();
  }, []);

  const sendMessage = () => {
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
      
      // Auto scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const MessageItem = ({ item, index, theme }) => {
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
  };

  const renderMessage = ({ item, index }) => (
    <MessageItem item={item} index={index} theme={theme} />
  );

  const styles = StyleSheet.create({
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
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor={theme.primary} barStyle="light-content" />
      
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
        <TouchableOpacity style={styles.backButton}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>JD</Text>
        </View>
        
        <View style={styles.headerInfo}>
          <Text style={styles.contactName}>John Doe</Text>
          <Text style={styles.lastSeen}>last seen today at 10:37 AM</Text>
        </View>
        
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.actionButton}>
            <Text style={styles.actionIcon}>📞</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Text style={styles.actionIcon}>📹</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Text style={styles.actionIcon}>⋮</Text>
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
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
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
          <TouchableOpacity style={styles.attachButton}>
            <Text style={styles.attachIcon}>📎</Text>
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
            <TouchableOpacity style={styles.emojiButton}>
              <Text style={styles.emojiIcon}>😊</Text>
            </TouchableOpacity>
          </View>
          
          <TouchableOpacity 
            style={styles.sendButton}
            onPress={sendMessage}
          >
            <Text style={styles.sendIcon}>→</Text>
          </TouchableOpacity>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ChatScreen;