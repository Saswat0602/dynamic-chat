import React, { useMemo } from "react";
import { Text } from "react-native";
import { View } from "react-native";
import { createStyles } from "../ChactScreen.style";
import { useTheme } from "../../../utils/themeHelper";
import { useSelector } from "react-redux";
import { RootState } from "../../../redux/store";

interface Message {
    id: number;
    content: string;
    senderId: number;
    conversationId: number;
    createdAt: string;
    type: string;
    sender?: any;
}

const MessageItem = React.memo(({ item }: { item: Message }) => {

    const auth = useSelector((state: RootState) => state.auth);

    const theme = useTheme();
    const styles = useMemo(() => createStyles(theme), [theme]);
    const isSent = item.senderId === auth.user.id;

    return (
        <View
            style={[
                styles.messageContainer,
                isSent ? styles.sentMessage : styles.receivedMessage,
            ]}
        >
            <View
                style={[
                    styles.messageBubble,
                    isSent
                        ? [styles.sentBubble, { backgroundColor: theme.primary }]
                        : [styles.receivedBubble, { backgroundColor: theme.surface }],
                    { maxWidth: '80%', padding: 10, position: 'relative' }
                ]}
            >
                <Text
                    style={[
                        styles.messageText,
                        {
                            color: isSent ? theme.onPrimary : theme.onSurface,
                            paddingRight: 60,
                            fontSize: 16,
                            lineHeight: 20
                        }
                    ]}
                >
                    {item.content}
                </Text>
                <View style={{
                    position: 'absolute',
                    right: 8,
                    bottom: 6,
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: 'transparent'
                }}>
                    <Text
                        style={[
                            styles.timeText,
                            {
                                color: isSent ? theme.onPrimary : theme.onSurfaceVariant,
                                fontSize: 11,
                                opacity: 0.8
                            }
                        ]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                    >
                        {item.createdAt
                            ? new Date(item.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true
                            })
                            : ''}
                    </Text>
                    {isSent && (
                        <Text style={[
                            styles.statusIcon,
                            {
                                color: theme.onPrimary,
                                fontSize: 12,
                                marginLeft: 4,
                                opacity: 0.8
                            }
                        ]}>
                            ✓
                        </Text>
                    )}
                </View>
            </View>
        </View>
    );
});
export default MessageItem;