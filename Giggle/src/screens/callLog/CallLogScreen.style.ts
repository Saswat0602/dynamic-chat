import { StyleSheet } from "react-native";

export const createCallLogStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  contentContainer: {
    flex: 1,
    backgroundColor: theme.surface,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: theme.surface,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.inputBackground,
    borderRadius: 24,
    paddingHorizontal: 16,
    height: 48,
    borderWidth: 1,
    borderColor: theme.outline,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.outline,
    backgroundColor: 'transparent',
    marginBottom: 4,
  },
  tabButton: {
    paddingVertical: 8,
    paddingHorizontal: 24,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: theme.surfaceVariant,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 70,
    justifyContent: 'center',
  },
  activeTabButton: {
    backgroundColor: theme.primary,
    shadowColor: theme.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
    color: theme.onSurfaceVariant,
  },
  activeTabText: {
    color: theme.onPrimary,
    fontWeight: '600',
  },
  tabIndicator: {
    display: 'none',
  },
  callListContent: {
    paddingBottom: 100,
  },
  callItemContainer: {
    backgroundColor: theme.surface,
  },
  callItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: theme.surface,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.onSurfaceVariant,
  },
  callInfo: {
    flex: 1,
  },
  callHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  callName: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.onSurface,
    flex: 1,
    marginRight: 8,
  },
  timeContainer: {
    marginLeft: 8,
  },
  timeText: {
    fontSize: 12,
    color: theme.onSurfaceVariant,
  },
  callDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  callTypeIcon: {
    marginRight: 4,
  },
  callType: {
    fontSize: 14,
    marginRight: 8,
    color: theme.onSurfaceVariant,
  },
  groupTag: {
    fontSize: 12,
    fontWeight: '500',
    color: theme.primary,
  },
  callButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  divider: {
    height: 1,
    backgroundColor: theme.outline,
    marginLeft: 92,
    marginRight: 20,
  },
});