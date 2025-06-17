import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Alert,
  Animated,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const { width } = Dimensions.get('window');

// Types
interface Contact {
  id: string;
  name: string;
  phoneNumber: string;
  avatar?: string;
  lastSeen?: string;
  isOnline?: boolean;
  about?: string;
}

interface ContactsScreenProps {
  onContactPress?: (contact: Contact) => void;
  onNewContactPress?: () => void;
  onInvitePress?: () => void;
  onHelpPress?: () => void;
  onSettingsPress?: () => void;
  onBackPress?: () => void;
}

// Sample data
const SAMPLE_CONTACTS: Contact[] = [
  {
    id: '1',
    name: 'John Doe',
    phoneNumber: '+1 234 567 8900',
    isOnline: true,
    about: 'Hey there! I am using Giggle.',
  },
  {
    id: '2',
    name: 'Jane Smith',
    phoneNumber: '+1 234 567 8901',
    lastSeen: '2 minutes ago',
    about: 'Busy',
  },
  {
    id: '3',
    name: 'Mike Johnson',
    phoneNumber: '+1 234 567 8902',
    lastSeen: '1 hour ago',
    about: 'Available',
  },
  {
    id: '4',
    name: 'Sarah Wilson',
    phoneNumber: '+1 234 567 8903',
    isOnline: true,
    about: 'At work',
  },
  {
    id: '5',
    name: 'David Brown',
    phoneNumber: '+1 234 567 8904',
    lastSeen: 'yesterday',
    about: 'Hey there! I am using Giggle.',
  },
  {
    id: '6',
    name: 'Emily Davis',
    phoneNumber: '+1 234 567 8905',
    lastSeen: '3 hours ago',
    about: 'Can\'t talk, Giggle only',
  },
  {
    id: '7',
    name: 'Alex Thompson',
    phoneNumber: '+1 234 567 8906',
    isOnline: true,
    about: 'Available',
  },
  {
    id: '8',
    name: 'Lisa Anderson',
    phoneNumber: '+1 234 567 8907',
    lastSeen: '5 minutes ago',
    about: 'Hey there! I am using Giggle.',
  },
];

// Avatar Component
const ContactAvatar = React.memo<{ name: string; isOnline?: boolean }>(
  ({ name, isOnline }) => {
    const initials = useMemo(() => {
      return name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }, [name]);

    const backgroundColor = useMemo(() => {
      const colors = [
        '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
        '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
      ];
      const index = name.charCodeAt(0) % colors.length;
      return colors[index];
    }, [name]);

    return (
      <View style={[styles.avatar, { backgroundColor }]}>
        <Text style={styles.avatarText}>{initials}</Text>
        {isOnline && <View style={styles.onlineIndicator} />}
      </View>
    );
  }
);

// Contact Item Component
const ContactItem = React.memo<{
  contact: Contact;
  onPress: (contact: Contact) => void;
}>(({ contact, onPress }) => {
  const [pressed, setPressedState] = useState(false);
  const scaleAnim = useMemo(() => new Animated.Value(1), []);

  const handlePressIn = useCallback(() => {
    setPressedState(true);
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const handlePressOut = useCallback(() => {
    setPressedState(false);
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const handlePress = useCallback(() => {
    onPress(contact);
  }, [contact, onPress]);

  const statusText = useMemo(() => {
    if (contact.isOnline) return 'Online';
    if (contact.lastSeen) return `Last seen ${contact.lastSeen}`;
    return contact.about || 'Hey there! I am using Giggle.';
  }, [contact]);

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[styles.contactItem, pressed && styles.contactItemPressed]}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <ContactAvatar name={contact.name} isOnline={contact.isOnline} />
        <View style={styles.contactInfo}>
          <Text style={styles.contactName}>{contact.name}</Text>
          <Text style={styles.contactStatus} numberOfLines={1}>
            {statusText}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.callButton}
          onPress={() => Alert.alert('Call', `Calling ${contact.name}...`)}
        >
          <Icon name="call" size={24} color="#25D366" />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
});

// Menu Item Component
const MenuItem = React.memo<{
  icon: string;
  iconLibrary?: 'MaterialIcons' | 'MaterialCommunityIcons';
  title: string;
  subtitle?: string;
  onPress: () => void;
  iconColor?: string;
  iconBgColor?: string;
}>(({ icon, iconLibrary = 'MaterialIcons', title, subtitle, onPress, iconColor = '#25D366', iconBgColor = '#F0F8F0' }) => {
  const [pressed, setPressedState] = useState(false);
  const IconComponent = iconLibrary === 'MaterialCommunityIcons' 
    ? MaterialCommunityIcons 
    : Icon;

  return (
    <TouchableOpacity
      style={[styles.menuItem, pressed && styles.menuItemPressed]}
      onPress={onPress}
      onPressIn={() => setPressedState(true)}
      onPressOut={() => setPressedState(false)}
      activeOpacity={1}
    >
      <View style={[styles.menuIconContainer, { backgroundColor: iconBgColor }]}>
        <IconComponent name={icon} size={24} color={iconColor} />
      </View>
      <View style={styles.menuInfo}>
        <Text style={styles.menuTitle}>{title}</Text>
        {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
      </View>
    </TouchableOpacity>
  );
});

// Header Component
const Header = React.memo<{
  isSearchMode: boolean;
  searchQuery: string;
  onSearchPress: () => void;
  onBackPress: () => void;
  onMenuPress: () => void;
  onSearchChange: (text: string) => void;
  onSearchClear: () => void;
}>(({ isSearchMode, searchQuery, onSearchPress, onBackPress, onMenuPress, onSearchChange, onSearchClear }) => {
  const slideAnim = useMemo(() => new Animated.Value(0), []);

  React.useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: isSearchMode ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [isSearchMode, slideAnim]);

  const normalHeaderOpacity = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });

  const searchHeaderOpacity = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <View style={styles.headerContainer}>
      <Animated.View style={[styles.normalHeader, { opacity: normalHeaderOpacity }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={onBackPress} style={styles.headerButton}>
            <Icon name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.titleContainer}>
            <Text style={styles.headerTitle}>Contacts</Text>
            <Text style={styles.headerSubtitle}>Giggle</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={onSearchPress} style={styles.headerButton}>
            <Icon name="search" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={onMenuPress} style={styles.headerButton}>
            <Icon name="more-vert" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </Animated.View>

      <Animated.View style={[styles.searchHeader, { opacity: searchHeaderOpacity }]}>
        <TouchableOpacity onPress={onBackPress} style={styles.headerButton}>
          <Icon name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.searchInputContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search contacts..."
            placeholderTextColor="rgba(255, 255, 255, 0.7)"
            value={searchQuery}
            onChangeText={onSearchChange}
            autoFocus={isSearchMode}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={onSearchClear} style={styles.clearButton}>
              <Icon name="close" size={20} color="rgba(255, 255, 255, 0.7)" />
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    </View>
  );
});

// Floating Action Button
const FAB = React.memo<{ onPress: () => void }>(({ onPress }) => {
  const [pressed, setPressedState] = useState(false);
  const scaleAnim = useMemo(() => new Animated.Value(1), []);

  const handlePressIn = useCallback(() => {
    setPressedState(true);
    Animated.spring(scaleAnim, {
      toValue: 0.9,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const handlePressOut = useCallback(() => {
    setPressedState(false);
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  return (
    <Animated.View style={[styles.fabContainer, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        style={styles.fab}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <Icon name="chat" size={24} color="#FFFFFF" />
      </TouchableOpacity>
    </Animated.View>
  );
});

// Main Component
const ContactsScreen: React.FC<ContactsScreenProps> = ({
  onContactPress = () => {},
  onNewContactPress = () => {},
  onInvitePress = () => {},
  onHelpPress = () => {},
  onSettingsPress = () => {},
  onBackPress = () => {},
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchMode, setIsSearchMode] = useState(false);

  const filteredContacts = useMemo(() => {
    if (!searchQuery.trim()) return SAMPLE_CONTACTS;
    
    return SAMPLE_CONTACTS.filter(contact =>
      contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.phoneNumber.includes(searchQuery)
    );
  }, [searchQuery]);

  const handleContactPress = useCallback((contact: Contact) => {
    onContactPress(contact);
  }, [onContactPress]);

  const handleSearchPress = useCallback(() => {
    setIsSearchMode(true);
  }, []);

  const handleBackPress = useCallback(() => {
    if (isSearchMode) {
      setIsSearchMode(false);
      setSearchQuery('');
    } else {
      onBackPress();
    }
  }, [isSearchMode, onBackPress]);

  const handleMenuPress = useCallback(() => {
    Alert.alert(
      'Menu',
      'Choose an option',
      [
        { text: 'Settings', onPress: onSettingsPress },
        { text: 'Help', onPress: onHelpPress },
        { text: 'Invite friends', onPress: onInvitePress },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  }, [onSettingsPress, onHelpPress, onInvitePress]);

  const handleSearchChange = useCallback((text: string) => {
    setSearchQuery(text);
  }, []);

  const handleSearchClear = useCallback(() => {
    setSearchQuery('');
  }, []);

  const renderContact = useCallback(({ item }: { item: Contact }) => (
    <ContactItem contact={item} onPress={handleContactPress} />
  ), [handleContactPress]);

  const keyExtractor = useCallback((item: Contact) => item.id, []);

  const getItemLayout = useCallback(
    (_: any, index: number) => ({
      length: 72,
      offset: 72 * index,
      index,
    }),
    []
  );

  const ListHeaderComponent = useMemo(() => (
    <View>
      <MenuItem
        icon="person-add"
        title="New contact"
        onPress={onNewContactPress}
        iconColor="#25D366"
        iconBgColor="#F0F8F0"
      />
      <MenuItem
        icon="group-add"
        title="New group"
        onPress={() => Alert.alert('New Group', 'Create new group functionality')}
        iconColor="#FF6B6B"
        iconBgColor="#FFF0F0"
      />
      <MenuItem
        icon="qr-code-scanner"
        iconLibrary="MaterialIcons"
        title="Scan QR code"
        onPress={() => Alert.alert('QR Code', 'QR code functionality')}
        iconColor="#4ECDC4"
        iconBgColor="#F0FCFC"
      />
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Contacts on Giggle ({filteredContacts.length})
        </Text>
      </View>
    </View>
  ), [onNewContactPress]);

  const ListFooterComponent = useMemo(() => (
    <View style={styles.footer}>
      <MenuItem
        icon="share"
        title="Invite friends"
        subtitle="Share Giggle with your friends"
        onPress={onInvitePress}
        iconColor="#45B7D1"
        iconBgColor="#F0F8FF"
      />
      <MenuItem
        icon="help"
        title="Contacts help"
        onPress={onHelpPress}
        iconColor="#96CEB4"
        iconBgColor="#F8FFF8"
      />
    </View>
  ), [onInvitePress, onHelpPress]);

  return (
    <View style={styles.container}>
      <Header
        isSearchMode={isSearchMode}
        searchQuery={searchQuery}
        onSearchPress={handleSearchPress}
        onBackPress={handleBackPress}
        onMenuPress={handleMenuPress}
        onSearchChange={handleSearchChange}
        onSearchClear={handleSearchClear}
      />
      
      <FlatList
        data={filteredContacts}
        renderItem={renderContact}
        keyExtractor={keyExtractor}
        ListHeaderComponent={ListHeaderComponent}
        ListFooterComponent={ListFooterComponent}
        getItemLayout={getItemLayout}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={10}
        removeClippedSubviews={true}
      />

      <FAB onPress={() => Alert.alert('New Chat', 'Start a new conversation')} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  headerContainer: {
    height: 56,
    backgroundColor: '#25D366',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    position: 'relative',
  },
  normalHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  searchHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
    borderRadius: 20,
  },
  titleContainer: {
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: -2,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    paddingHorizontal: 16,
    height: 36,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#FFFFFF',
  },
  clearButton: {
    padding: 4,
  },
  listContainer: {
    paddingBottom: 100,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    height: 72,
    backgroundColor: '#FFFFFF',
  },
  contactItemPressed: {
    backgroundColor: '#F5F5F5',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#25D366',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  contactInfo: {
    flex: 1,
    marginRight: 12,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000000',
    marginBottom: 2,
  },
  contactStatus: {
    fontSize: 14,
    color: '#8E8E93',
  },
  callButton: {
    padding: 8,
    borderRadius: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 0.5,
    borderBottomColor: '#E5E5EA',
  },
  menuItemPressed: {
    backgroundColor: '#F5F5F5',
  },
  menuIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuInfo: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000000',
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 14,
    color: '#8E8E93',
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F8F9FA',
    borderBottomWidth: 0.5,
    borderBottomColor: '#E5E5EA',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  footer: {
    marginTop: 20,
    borderTopWidth: 0.5,
    borderTopColor: '#E5E5EA',
  },
  fabContainer: {
    position: 'absolute',
    bottom: 20,
    right: 20,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#25D366',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default ContactsScreen;