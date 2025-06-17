import { StyleSheet } from "react-native";


export const contactScreenStyles = (theme: any) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
    },
    header: {
        backgroundColor: theme.surface,
        paddingTop: 12,
        paddingBottom: 12,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: theme.divider,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    backButton: {
        marginRight: 16,
        padding: 8,
    },
    backButtonText: {
        fontSize: 24,
        color: theme.onSurface,
        fontWeight: '400',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: theme.onSurface,
        flex: 1,
    },
    contactCount: {
        fontSize: 14,
        color: theme.onSurfaceVariant,
        marginTop: 2,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    searchButton: {
        padding: 8,
        marginLeft: 8,
    },
    searchIcon: {
        fontSize: 20,
        color: theme.onSurface,
    },
    moreButton: {
        padding: 8,
        marginLeft: 8,
    },
    moreButtonText: {
        fontSize: 20,
        color: theme.onSurface,
    },
    searchContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        backgroundColor: theme.surface,
        paddingTop: 12,
        paddingBottom: 12,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: theme.divider,
    },
    searchInputContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.surfaceVariant,
        borderRadius: 12,
        paddingHorizontal: 12,
        marginLeft: 12,
        height: 40,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        color: theme.onSurface,
        paddingVertical: 0,
    },
    clearButton: {
        padding: 4,
    },
    clearButtonText: {
        fontSize: 18,
        color: theme.onSurfaceVariant,
    },
    content: {
        flex: 1,
        backgroundColor: theme.background,
    },
    quickActionsContainer: {
        backgroundColor: theme.surface,
        paddingVertical: 8,
    },
    quickAction: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: theme.surface,
    },
    quickActionIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    quickActionIconText: {
        fontSize: 22,
        color: theme.onPrimary,
    },
    quickActionContent: {
        flex: 1,
    },
    quickActionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: theme.onSurface,
        marginBottom: 2,
    },
    quickActionSubtitle: {
        fontSize: 14,
        color: theme.onSurfaceVariant,
    },
    divider: {
        height: 1,
        backgroundColor: theme.divider,
        marginLeft: 80,
    },
    contactsList: {
        flex: 1,
    },
    contactsHeader: {
        backgroundColor: theme.surface,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: theme.divider,
    },
    contactsHeaderText: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.primary,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    contactItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: theme.surface,
        minHeight: 72,
    },
    avatarContainer: {
        position: 'relative',
        marginRight: 16,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
    },
    avatarPlaceholder: {
        backgroundColor: theme.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {
        fontSize: 18,
        fontWeight: '500',
        color: theme.onPrimary,
    },
    statusIndicator: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 14,
        height: 14,
        borderRadius: 7,
        borderWidth: 2,
        borderColor: theme.surface,
    },
    contactInfo: {
        flex: 1,
        justifyContent: 'center',
    },
    contactName: {
        fontSize: 16,
        fontWeight: '600',
        color: theme.onSurface,
        marginBottom: 4,
    },
    contactAbout: {
        fontSize: 14,
        color: theme.onSurfaceVariant,
        lineHeight: 18,
    },
    emptyState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
        paddingVertical: 60,
    },
    emptyStateIcon: {
        fontSize: 48,
        marginBottom: 16,
        opacity: 0.5,
    },
    emptyStateText: {
        fontSize: 16,
        color: theme.onSurfaceVariant,
        textAlign: 'center',
        lineHeight: 24,
    },
});