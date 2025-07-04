import { Platform, Text, TouchableOpacity, View } from 'react-native'
import React, { useMemo, useRef, useCallback } from 'react'
import Icon from 'react-native-vector-icons/MaterialIcons';
import { KeyboardAvoidingView } from 'react-native';
import { Animated } from 'react-native';
import { TextInput } from 'react-native-paper';
import { useTheme } from '../../../utils/themeHelper';
import { createStyles } from '../ChactScreen.style';
import { useSocket } from '../../../context/SocketContext';
import { useSelector } from 'react-redux';
import { RootState } from '../../../redux/store';

interface ChatBottomItemProps {
    message: string;
    setMessage: (msg: string) => void;
    setIsOptionsModalVisible: (visible: boolean) => void;
    setIsEmojiPickerVisible: (visible: boolean) => void;
    sendMessage: () => void;
    conversationId: number | undefined;
}

const ChatBottomItem: React.FC<ChatBottomItemProps> = ({
    message,
    setMessage,
    setIsOptionsModalVisible,
    setIsEmojiPickerVisible,
    sendMessage,
    conversationId
}) => {
    const theme = useTheme();
    const styles = useMemo(() => createStyles(theme), [theme]);
    const fadeAnim = useRef(new Animated.Value(1)).current;
    const slideAnim = useRef(new Animated.Value(0)).current;
    const { socket } = useSocket();
    // Debounce typing
    const typingTimeout = useRef<NodeJS.Timeout | null>(null);
    const handleTyping = useCallback((text: string) => {
        setMessage(text);
        if (socket && conversationId) {
            socket.emit('startTyping', { conversationId });
            if (typingTimeout.current) clearTimeout(typingTimeout.current);
            typingTimeout.current = setTimeout(() => {
                socket.emit('stopTyping', { conversationId });
            }, 1500);
        }
    }, [setMessage, socket, conversationId]);

    return (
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
                        mode="flat"
                        underlineColor="transparent"
                        activeUnderlineColor="transparent"
                        style={[
                            styles.textInput,
                            {
                                backgroundColor: 'transparent',
                                maxHeight: 100,
                                textAlignVertical: 'top',
                                color: theme.onSurface
                            }
                        ]}
                        placeholder="Type a message..."
                        placeholderTextColor={theme.placeholder}
                        value={message}
                        onChangeText={handleTyping}
                        multiline
                        maxLength={1000}
                        theme={{
                            colors: {
                                primary: theme.primary,
                                onSurface: theme.onSurface,
                                placeholder: theme.placeholder,
                                background: 'transparent',
                                surface: 'transparent',
                                onSurfaceVariant: theme.onSurfaceVariant,
                            }
                        }}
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
    )
}

export default ChatBottomItem
