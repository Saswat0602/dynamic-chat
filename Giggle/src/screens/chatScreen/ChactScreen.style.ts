import { Dimensions, StyleSheet } from "react-native";

const { width, height } = Dimensions.get('window');

export const createStyles = (theme: any) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.surface,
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
        color: theme.onSurface,
        fontWeight: 'bold',
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: theme.primaryContainer,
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
        color: theme.onSurface,
        fontSize: 18,
        fontWeight: '600',
    },
    lastSeen: {
        color: theme.onSurfaceVariant,
        fontSize: 12,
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
        color: theme.onSurface,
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
        flexShrink: 1,
        flexWrap: 'wrap',
    },
    messageFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        marginTop: 4,
    },
    timeText: {
        fontSize: 11,
        opacity: 0.7,
        marginLeft: 2,
    },
    statusIcon: {
        fontSize: 12,
        marginLeft: 4,
        opacity: 0.8,
        alignSelf: 'flex-end',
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
        borderRadius: 32,
        paddingHorizontal: 10,
        paddingVertical: 2,
        marginRight: 4,
        elevation: 1,
        shadowColor: theme.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        minHeight: 42,
        maxHeight: 54,
    },
    textInput: {
        flex: 1,
        fontSize: 16,
        color: theme.onSurface,
        maxHeight: 80,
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
    // Add styles for DateHeader
    dateHeaderContainer: {
        alignItems: 'center',
        marginVertical: 16,
    },
    dateHeaderBox: {
        backgroundColor: theme.surfaceVariant,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
        shadowColor: theme.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    dateHeaderText: {
        color: theme.onSurfaceVariant,
        fontSize: 12,
        fontWeight: '500',
    },
    // Add styles for FloatingDateIndicator
    floatingDateIndicator: {
        position: 'absolute',
        top: 80,
        alignSelf: 'center',
        zIndex: 1000,
        backgroundColor: theme.primary,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        shadowColor: theme.shadow,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 4,
    },
    floatingDateText: {
        color: theme.onPrimary,
        fontSize: 12,
        fontWeight: '600',
    },
    // Loading component styles
    loadingContainer: {
        alignItems: 'center',
        paddingVertical: 16,
        backgroundColor: theme.background,
    },
    loadingText: {
        color: theme.onSurfaceVariant,
        fontSize: 12,
        marginTop: 8,
    },
    // Error state styles
    errorContainer: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorText: {
        color: theme.error,
        marginBottom: 20,
    },
    retryButton: {
        color: theme.primary,
        fontSize: 16,
    },
    // Messages container background
    messagesBackground: {
        backgroundColor: theme.background,
        flex: 1,
    },
    // Animated container with keyboard adjustment
    animatedContainer: {
        opacity: 1,
        transform: [{ translateY: 0 }],
    },
})