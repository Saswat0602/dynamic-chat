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

    // Use chat.time for the last message time
    const lastMessageTime = chat.time ? formatTime(chat.time) : '';

    // Determine online status for personal chats
    let isOnline = false;
    if (!chat.isGroup && chat.otherUser) {
        isOnline = !!chatStatuses?.[String(chat.otherUser.id)]?.isOnline;
    } else if (chat.isGroup) {
        // Optionally, group logic here
        isOnline = false;
    }
    console.log("coming here", chat.lastMessageObj.deliveryStatus);
    let tickIcon = null;
    if (chat.lastMessageObj?.sender?.id === auth.user.id) {
        if (chat.lastMessageObj.deliveryStatus?.isRead && chat.lastMessageObj.deliveryStatus.readBy?.length) {
            tickIcon = <Text style={{ color: '#0e31e3', fontSize: 12, marginRight: 4, opacity: 0.9 }}>✓✓</Text>;
        } else if (chat.lastMessageObj.deliveryStatus?.isDelivered && chat.lastMessageObj.deliveryStatus.deliveredTo?.length) {
            tickIcon = <Text style={{ color: '#a8a8a8', fontSize: 12, marginRight: 4, opacity: 0.8 }}>✓✓</Text>;
        } else {
            console.log("3rd case")
            tickIcon = <Text style={{ color: "#a8a8a8", fontSize: 12, marginRight: 4, opacity: 0.8 }}>✓</Text>;
        }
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
                                {chat.lastMessageObj?.content || ''}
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