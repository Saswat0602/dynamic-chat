import { StyleSheet } from "react-native";
import { useTheme } from "../../utils/themeHelper";

export const useProfileStyles = () => {
  const theme = useTheme();

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    scrollView: {
      flex: 1,
    },
    profileSection: {
      paddingHorizontal: 16,
      paddingTop: 24,
    },
    profileCard: {
      backgroundColor: theme.surface,
      borderRadius: 16,
      alignItems: 'center',
      paddingVertical: 32,
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.22,
      shadowRadius: 2.22,
    },
    profileImageContainer: {
      position: 'relative',
      marginBottom: 16,
    },
    profileImage: {
      width: 100,
      height: 100,
      borderRadius: 50,
      borderWidth: 3,
      borderColor: theme.primary,
    },
    cameraIconContainer: {
      position: 'absolute',
      bottom: 0,
      right: 0,
      backgroundColor: theme.primary,
      width: 32,
      height: 32,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 2,
      borderColor: theme.surface,
    },
    cameraIcon: {
      fontSize: 14,
    },
    profileName: {
      fontSize: 24,
      fontWeight: '500',
      color: theme.onSurface,
      marginBottom: 4,
    },
    profileStatus: {
      fontSize: 14,
      color: theme.success,
      fontWeight: '400',
    },
    section: {
      paddingHorizontal: 16,
      marginTop: 24,
    },
    sectionHeader: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.primary,
      marginBottom: 8,
      letterSpacing: 0.5,
    },
    card: {
      backgroundColor: theme.surface,
      borderRadius: 12,
      elevation: 1,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.18,
      shadowRadius: 1.5,
    },
    profileItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 16,
    },
    profileItemIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.surfaceVariant,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 16,
    },
    iconText: {
      fontSize: 16,
    },
    profileItemContent: {
      flex: 1,
    },
    profileItemTitle: {
      fontSize: 12,
      color: theme.onSurfaceVariant,
      marginBottom: 4,
      fontWeight: '400',
    },
    profileItemValue: {
      fontSize: 16,
      color: theme.onSurface,
      fontWeight: '400',
    },
    editIconContainer: {
      padding: 8,
      marginLeft: 8,
    },
    editIcon: {
      fontSize: 16,
    },
    divider: {
      height: 1,
      backgroundColor: theme.outline,
      marginLeft: 72,
    },
    settingItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 16,
    },
    settingIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.surfaceVariant,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 16,
    },
    settingText: {
      fontSize: 16,
      color: theme.onSurface,
      flex: 1,
      fontWeight: '400',
    },
    chevron: {
      fontSize: 20,
      color: theme.onSurfaceVariant,
      fontWeight: '300',
    },
    logoutItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 16,
    },
    logoutIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.surfaceVariant,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 16,
    },
    logoutText: {
      fontSize: 16,
      color: theme.error,
      fontWeight: '400',
    },
    bottomPadding: {
      height: 24,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      justifyContent: 'flex-end',
    },
    modalContent: {
      backgroundColor: theme.surface,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      minHeight: 300,
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.outline,
    },
    modalButton: {
      padding: 4,
    },
    modalCancel: {
      color: theme.onSurfaceVariant,
      fontSize: 16,
      fontWeight: '400',
    },
    modalTitle: {
      fontSize: 18,
      fontWeight: '500',
      color: theme.onSurface,
    },
    modalSave: {
      color: theme.primary,
      fontSize: 16,
      fontWeight: '600',
    },
    modalBody: {
      padding: 20,
    },
    editInput: {
      borderBottomWidth: 2,
      borderBottomColor: theme.primary,
      fontSize: 16,
      paddingVertical: 12,
      color: theme.onSurface,
      fontWeight: '400',
    },
    multilineInput: {
      minHeight: 80,
      textAlignVertical: 'top',
    },
    characterCount: {
      textAlign: 'right',
      color: theme.onSurfaceVariant,
      fontSize: 12,
      marginTop: 8,
      fontWeight: '400',
    },
    helperText: {
      color: theme.onSurfaceVariant,
      fontSize: 14,
      marginTop: 16,
      lineHeight: 20,
      fontWeight: '400',
    },
  });
};