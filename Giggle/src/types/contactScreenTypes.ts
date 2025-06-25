export interface Contact {
  id: string;
  name: string;
  phoneNumber: string;
  profilePicture?: string;
  username?: string;
  isOnline?: boolean;
  lastSeen?: string;
  about?: string;
}

export interface ContactsScreenProps {
  onContactPress?: (contact: Contact) => void;
  onNewContactPress?: () => void;
  onInvitePress?: () => void;
  onHelpPress?: () => void;
  onSettingsPress?: () => void;
  onBackPress?: () => void;
}

export interface ContactItemProps {
  contact: Contact;
  onPress: (contact: Contact) => void;
}

export interface MenuItemProps {
  icon: string;
  iconLibrary?: 'MaterialIcons' | 'MaterialCommunityIcons';
  title: string;
  subtitle?: string;
  onPress: () => void;
  iconColor?: string;
  iconBgColor?: string;
}

export interface HeaderProps {
  isSearchMode: boolean;
  searchQuery: string;
  onSearchPress: () => void;
  onBackPress: () => void;
  onMenuPress: () => void;
  onSearchChange: (text: string) => void;
  onSearchClear: () => void;
}

export interface ContactAvatarProps {
  name: string;
  isOnline?: boolean;
  imageUrl?: string;
}

export interface FABProps {
  onPress: () => void;
} 