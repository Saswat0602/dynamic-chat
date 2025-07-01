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
    deliveryStatus?: {
        isDelivered: boolean;
        deliveredTo: number[];
        isRead: boolean;
        readBy: number[];
        myStatus?: any;
    };
}

const MessageItem = React.memo(({ item }: { item: Message }) => {
    const auth = useSelector((state: RootState) => state.auth);
    const theme = useTheme();
    const styles = useMemo(() => createStyles(theme), [theme]);
    const isSent = item.senderId === auth.user.id;

    let tickIcon = null;
    if (isSent) {
        if (item.deliveryStatus?.isRead && item.deliveryStatus.readBy && item.deliveryStatus.readBy.length > 0) {
            tickIcon = (
                <Text style={[styles.statusIcon, { color: '#0e31e3', fontSize: 12, marginLeft: 4, opacity: 0.9 }]}>✓✓</Text>
            );
        } else if (item.deliveryStatus?.isDelivered && item.deliveryStatus.deliveredTo && item.deliveryStatus.deliveredTo.length > 0) {
            console.log("Message is delivered to recipient");
            tickIcon = (
                <Text style={[styles.statusIcon, { color: '#a8a8a8', fontSize: 12, marginLeft: 4, opacity: 0.8 }]}>✓✓</Text>
            );
        } else {
            console.log("Message is sent but not delivered or read");
            tickIcon = (
                <Text style={[styles.statusIcon, { color: theme.onPrimary, fontSize: 12, marginLeft: 4, opacity: 0.8 }]}>✓</Text>
            );
        }
    }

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
                    {isSent && tickIcon}
                </View>
            </View>
        </View>
    );
});
export default MessageItem;