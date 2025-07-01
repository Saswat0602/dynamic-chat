import { useSelector } from "react-redux";
import { RootState } from "../../../redux/store";
import { Chat } from "../../../types/chatDashBoardTypes";
import { useTheme } from "../../../utils/themeHelper";
import { createStyles } from "../ChatDashboard.style";
import { useGlobalContext } from "../../../context/GlobalContext";
import { formatTime } from "../../../utils/helperUtils";
import { Text, View } from "react-native";
import { TouchableOpacity } from "react-native";
import { ContactAvatar } from "../../../components/common/ContactAvatar";
import React from "react";

export const ChatItem = React.memo(({
    chat,
    onPress,
    isLastItem
}: {
    chat: Chat;
    onPress: (chat: Chat) => void;
    isLastItem: boolean;
}) => {
    const theme = useTheme();
    const styles = createStyles(theme);
    const auth = useSelector((state: RootState) => state.auth);
    const { chatStatuses } = useGlobalContext();

    const lastMsg: any = chat.lastMessage;
    const lastMessageTime = lastMsg?.createdAt ? formatTime(lastMsg.createdAt) : '';

    // Determine online status for personal chats
    let isOnline = false;
    if (!chat.isGroup && chat.otherUser) {
        isOnline = !!chatStatuses?.[String(chat.otherUser.id)]?.isOnline;
    } else if (chat.isGroup) {
        // Optionally, group logic here
        isOnline = false;
    }

    let tickIcon = null;
    if (lastMsg?.sender?.id === auth.user.id) {
        if (lastMsg.deliveryStatus?.isRead && lastMsg.deliveryStatus.readBy?.length) {
            tickIcon = <Text style={{ color: '#2196F3', fontSize: 12, marginRight: 4, opacity: 0.9 }}>✓✓</Text>;
        } else if (lastMsg.deliveryStatus?.isDelivered && lastMsg.deliveryStatus.deliveredTo?.length) {
            tickIcon = <Text style={{ color: '#888', fontSize: 12, marginRight: 4, opacity: 0.8 }}>✓✓</Text>;
        } else {
            tickIcon = <Text style={{ color: theme.onPrimary, fontSize: 12, marginRight: 4, opacity: 0.8 }}>✓</Text>;
        }
    }

    let lastMessage = null;
    if (lastMsg && typeof lastMsg === 'object' && 'id' in lastMsg) {
        // Defensive: check for sender
        const sender = lastMsg.sender && typeof lastMsg.sender === 'object'
            ? {
                id: lastMsg.sender.id,
                name: lastMsg.sender.name,
                profilePicture: lastMsg.sender.profilePicture,
            }
            : undefined;
        // Defensive: check for readStatus
        const status: any[] = Array.isArray(lastMsg.readStatus)
            ? lastMsg.readStatus
            : [];
        const deliveredTo = status.filter((s: any) => s.isRead === false).map((s: any) => s.userId);
        const readBy = status.filter((s: any) => s.isRead === true).map((s: any) => s.userId);
        lastMessage = {
            id: lastMsg.id,
            content: lastMsg.content,
            createdAt: lastMsg.createdAt,
            sender,
            deliveryStatus: {
                isDelivered: deliveredTo.length > 0,
                deliveredTo,
                isRead: readBy.length > 0,
                readBy,
            },
            clientMessageId: lastMsg.clientMessageId,
        };
    }

    return (
        <View style={styles.chatItemContainer}>
            <TouchableOpacity
                style={styles.chatItem}
                activeOpacity={0.7}
                onPress={() => onPress(chat)}
            >
                <View style={styles.avatarContainer}>
                    <ContactAvatar
                        name={chat.name}
                        isOnline={isOnline}
                        imageUrl={chat.avatar}
                    />
                </View>

                <View style={styles.chatContentRow}>
                    <View style={styles.chatLeftColumn}>
                        <Text style={styles.chatName} numberOfLines={1}>
                            {chat.name}
                        </Text>
                        <View style={styles.lastMessageContainer}>
                            {tickIcon}
                            <Text
                                style={[
                                    styles.lastMessage,
                                    chat.unread > 0 && styles.unreadMessage
                                ]}
                                numberOfLines={1}
                            >
                                {chat.lastMessage}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.chatRightColumn}>
                        {lastMessageTime !== '' && (
                            <Text style={styles.chatTime}>{lastMessageTime}</Text>
                        )}
                        {chat.unread > 0 && (
                            <View style={styles.unreadBadge}>
                                <Text style={styles.unreadText}>
                                    {chat.unread > 99 ? '99+' : chat.unread.toString()}
                                </Text>
                            </View>
                        )}
                    </View>
                </View>
            </TouchableOpacity>

            {!isLastItem && <View style={styles.divider} />}
        </View>
    );
});