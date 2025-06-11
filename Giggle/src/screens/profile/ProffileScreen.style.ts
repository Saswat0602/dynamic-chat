import { StyleSheet } from "react-native";
import { PROFILE_COLORS } from "../../utils/themeHelper";



export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PROFILE_COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  profileSection: {
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  profileCard: {
    backgroundColor: PROFILE_COLORS.surface,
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
    borderColor: PROFILE_COLORS.primary,
  },
  cameraIconContainer: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: PROFILE_COLORS.primary,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: PROFILE_COLORS.surface,
  },
  cameraIcon: {
    fontSize: 14,
  },
  profileName: {
    fontSize: 24,
    fontWeight: '500',
    color: PROFILE_COLORS.onSurface,
    marginBottom: 4,
  },
  profileStatus: {
    fontSize: 14,
    color: PROFILE_COLORS.success,
    fontWeight: '400',
  },
  section: {
    paddingHorizontal: 16,
    marginTop: 24,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '600',
    color: PROFILE_COLORS.primary,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: PROFILE_COLORS.surface,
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
    backgroundColor: PROFILE_COLORS.surfaceVariant,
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
    color: PROFILE_COLORS.onSurfaceVariant,
    marginBottom: 4,
    fontWeight: '400',
  },
  profileItemValue: {
    fontSize: 16,
    color: PROFILE_COLORS.onSurface,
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
    backgroundColor: PROFILE_COLORS.outline,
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
    backgroundColor: PROFILE_COLORS.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  settingText: {
    fontSize: 16,
    color: PROFILE_COLORS.onSurface,
    flex: 1,
    fontWeight: '400',
  },
  chevron: {
    fontSize: 20,
    color: PROFILE_COLORS.onSurfaceVariant,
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
    backgroundColor: PROFILE_COLORS.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  logoutText: {
    fontSize: 16,
    color: PROFILE_COLORS.error,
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
    backgroundColor: PROFILE_COLORS.surface,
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
    borderBottomColor: PROFILE_COLORS.outline,
  },
  modalButton: {
    padding: 4,
  },
  modalCancel: {
    color: PROFILE_COLORS.onSurfaceVariant,
    fontSize: 16,
    fontWeight: '400',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '500',
    color: PROFILE_COLORS.onSurface,
  },
  modalSave: {
    color: PROFILE_COLORS.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  modalBody: {
    padding: 20,
  },
  editInput: {
    borderBottomWidth: 2,
    borderBottomColor: PROFILE_COLORS.primary,
    fontSize: 16,
    paddingVertical: 12,
    color: PROFILE_COLORS.onSurface,
    fontWeight: '400',
  },
  multilineInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  characterCount: {
    textAlign: 'right',
    color: PROFILE_COLORS.onSurfaceVariant,
    fontSize: 12,
    marginTop: 8,
    fontWeight: '400',
  },
  helperText: {
    color: PROFILE_COLORS.onSurfaceVariant,
    fontSize: 14,
    marginTop: 16,
    lineHeight: 20,
    fontWeight: '400',
  },
});