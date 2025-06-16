import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Animated,
  SectionList,
  Alert,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { useTheme ,getElevationStyle } from '../../utils/themeHelper';


// Type definitions
interface Contact {
  id: string;
  name: string;
  phone: string;
  avatar?: string | null;
  status: 'online' | 'offline' | 'away';
  lastSeen: string;
}

interface ContactSection {
  title: string;
  data: Contact[];
}

interface ContactsScreenProps {
  navigation?: {
    goBack: () => void;
    navigate: (screen: string, params?: any) => void;
  };
  onContactSelect?: (contact: Contact) => void;
}

interface QuickAction {
  id: string;
  title: string;
  icon: string;
  backgroundColor: string;
  onPress: () => void;
}

// Mock contacts data - replace with your actual contacts
const MOCK_CONTACTS: Contact[] = [
  { id: '1', name: 'Alice Johnson', phone: '+1234567890', avatar: null, status: 'online', lastSeen: 'Online' },
  { id: '2', name: 'Bob Smith', phone: '+1234567891', avatar: null, status: 'offline', lastSeen: '2 hours ago' },
  { id: '3', name: 'Charlie Brown', phone: '+1234567892', avatar: null, status: 'online', lastSeen: 'Online' },
  { id: '4', name: 'Diana Prince', phone: '+1234567893', avatar: null, status: 'away', lastSeen: '30 min ago' },
  { id: '5', name: 'Edward Norton', phone: '+1234567894', avatar: null, status: 'offline', lastSeen: '1 day ago' },
  { id: '6', name: 'Fiona Apple', phone: '+1234567895', avatar: null, status: 'online', lastSeen: 'Online' },
  { id: '7', name: 'George Lucas', phone: '+1234567896', avatar: null, status: 'away', lastSeen: '5 min ago' },
  { id: '8', name: 'Helen Mirren', phone: '+1234567897', avatar: null, status: 'offline', lastSeen: '3 hours ago' },
  { id: '9', name: 'Ian McKellen', phone: '+1234567898', avatar: null, status: 'online', lastSeen: 'Online' },
  { id: '10', name: 'Jane Doe', phone: '+1234567899', avatar: null, status: 'offline', lastSeen: 'Yesterday' },
];

const ContactsScreen: React.FC<ContactsScreenProps> = ({ navigation, onContactSelect }) => {
  const theme = useTheme();
  
  // State with proper types
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [contacts, setContacts] = useState<Contact[]>(MOCK_CONTACTS);
  const [filteredContacts, setFilteredContacts] = useState<ContactSection[]>([]);
  const [selectedContacts, setSelectedContacts] = useState<Contact[]>([]);
  
  // Animation values
  const fadeAnim = useRef<Animated.Value>(new Animated.Value(0)).current;
  const slideAnim = useRef<Animated.Value>(new Animated.Value(-30)).current;

  useEffect(() => {
    // Animate screen entrance
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Initialize filtered contacts
    groupContactsByAlphabet(contacts);
  }, []);

  useEffect(() => {
    // Filter contacts based on search query
    if (searchQuery.trim() === '') {
      groupContactsByAlphabet(contacts);
    } else {
      const filtered = contacts.filter((contact: Contact) =>
        contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        contact.phone.includes(searchQuery)
      );
      groupContactsByAlphabet(filtered);
    }
  }, [searchQuery, contacts]);

  const groupContactsByAlphabet = (contactsList: Contact[]): void => {
    interface GroupedContacts {
      [key: string]: Contact[];
    }

    const grouped: GroupedContacts = contactsList.reduce((acc: GroupedContacts, contact: Contact) => {
      const firstLetter = contact.name.charAt(0).toUpperCase();
      if (!acc[firstLetter]) {
        acc[firstLetter] = [];
      }
      acc[firstLetter].push(contact);
      return acc;
    }, {});

    const sections: ContactSection[] = Object.keys(grouped)
      .sort()
      .map((letter: string) => ({
        title: letter,
        data: grouped[letter].sort((a: Contact, b: Contact) => a.name.localeCompare(b.name)),
      }));

    setFilteredContacts(sections);
  };

  const getInitials = (name: string): string => {
    return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getStatusColor = (status: Contact['status']): string => {
    switch (status) {
      case 'online': return theme.success;
      case 'away': return theme.warning;
      case 'offline': return theme.outline;
      default: return theme.outline;
    }
  };

  const handleContactPress = (contact: Contact): void => {
    // Handle single contact selection (start chat)
    if (onContactSelect) {
      onContactSelect(contact);
    } else {
      // Navigate to chat screen with this contact
      Alert.alert('Start Chat', `Start conversation with ${contact.name}?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start', onPress: () => console.log('Starting chat with:', contact.name) }
      ]);
    }
  };

  const handleNewGroupPress = (): void => {
    Alert.alert('New Group', 'Create a new group chat', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Create', onPress: () => console.log('Creating new group') }
    ]);
  };

  const handleInviteFriendsPress = (): void => {
    Alert.alert('Invite Friends', 'Invite friends to join the app', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Invite', onPress: () => console.log('Inviting friends') }
    ]);
  };

  const handleBackPress = (): void => {
    if (navigation?.goBack) {
      navigation.goBack();
    }
  };

  const handleClearSearch = (): void => {
    setSearchQuery('');
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      backgroundColor: theme.surface,
      paddingTop: 50,
      paddingBottom: 16,
      paddingHorizontal: 20,
      ...getElevationStyle(theme, 1),
    },
    headerContent: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    backButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.surfaceVariant,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backButtonText: {
      fontSize: 18,
      color: theme.onSurface,
      fontWeight: '600',
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.onSurface,
      flex: 1,
      textAlign: 'center',
      marginHorizontal: 16,
    },
    moreButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.surfaceVariant,
      alignItems: 'center',
      justifyContent: 'center',
    },
    moreButtonText: {
      fontSize: 18,
      color: theme.onSurface,
      fontWeight: '600',
    },
    searchContainer: {
      backgroundColor: theme.surface,
      paddingHorizontal: 20,
      paddingBottom: 16,
    },
    searchInputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.inputBackground,
      borderRadius: 12,
      paddingHorizontal: 16,
      height: 44,
    },
    searchIcon: {
      width: 20,
      height: 20,
      marginRight: 12,
    },
    searchIconCircle: {
      width: 16,
      height: 16,
      borderRadius: 8,
      borderWidth: 2,
      borderColor: theme.placeholder,
    },
    searchInput: {
      flex: 1,
      fontSize: 16,
      color: theme.onSurface,
      paddingVertical: 0,
    },
    clearButton: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: theme.placeholder,
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: 8,
    },
    clearButtonText: {
      color: theme.surface,
      fontSize: 16,
      fontWeight: '600',
    },
    quickActionsContainer: {
      backgroundColor: theme.surface,
      paddingHorizontal: 20,
      paddingBottom: 8,
    },
    quickAction: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.divider,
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
      fontSize: 20,
      fontWeight: '600',
      color: theme.onPrimary,
    },
    quickActionText: {
      fontSize: 16,
      fontWeight: '500',
      color: theme.onSurface,
    },
    contactsList: {
      flex: 1,
      backgroundColor: theme.surface,
    },
    sectionHeader: {
      backgroundColor: theme.surfaceVariant,
      paddingHorizontal: 20,
      paddingVertical: 8,
    },
    sectionHeaderText: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.onSurfaceVariant,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    contactItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 12,
      backgroundColor: theme.surface,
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
      backgroundColor: theme.primaryContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.primary,
    },
    statusIndicator: {
      position: 'absolute',
      bottom: 2,
      right: 2,
      width: 12,
      height: 12,
      borderRadius: 6,
      borderWidth: 2,
      borderColor: theme.surface,
    },
    contactInfo: {
      flex: 1,
    },
    contactName: {
      fontSize: 16,
      fontWeight: '500',
      color: theme.onSurface,
      marginBottom: 2,
    },
    contactStatus: {
      fontSize: 14,
      color: theme.onSurfaceVariant,
    },
    divider: {
      height: 1,
      backgroundColor: theme.divider,
      marginLeft: 84,
    },
    emptyState: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 40,
    },
    emptyStateText: {
      fontSize: 16,
      color: theme.onSurfaceVariant,
      textAlign: 'center',
      marginTop: 16,
    },
    contactCount: {
      backgroundColor: theme.surfaceVariant,
      paddingHorizontal: 20,
      paddingVertical: 8,
    },
    contactCountText: {
      fontSize: 14,
      color: theme.onSurfaceVariant,
      textAlign: 'center',
    },
  });

  const renderSectionHeader = ({ section: { title } }: { section: ContactSection }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionHeaderText}>{title}</Text>
    </View>
  );

  const renderContactItem = ({ item, index }: { item: Contact; index: number }) => (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{
          translateY: slideAnim.interpolate({
            inputRange: [0, 30],
            outputRange: [0, 30 + (index * 2)]
          })
        }]
      }}
    >
      <TouchableOpacity
        style={styles.contactItem}
        activeOpacity={0.7}
        onPress={() => handleContactPress(item)}
      >
        <View style={styles.avatarContainer}>
          {item.avatar ? (
            <Image source={{ uri: item.avatar }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Text style={styles.avatarText}>
                {getInitials(item.name)}
              </Text>
            </View>
          )}
          <View 
            style={[
              styles.statusIndicator,
              { backgroundColor: getStatusColor(item.status) }
            ]} 
          />
        </View>
        
        <View style={styles.contactInfo}>
          <Text style={styles.contactName} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.contactStatus} numberOfLines={1}>
            {item.lastSeen}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  const quickActions: QuickAction[] = [
    {
      id: 'new-group',
      title: 'New Group',
      icon: '👥',
      backgroundColor: theme.primary,
      onPress: handleNewGroupPress,
    },
    {
      id: 'invite-friends',
      title: 'Invite Friends',
      icon: '📤',
      backgroundColor: theme.secondary,
      onPress: handleInviteFriendsPress,
    },
  ];

  const renderQuickActions = (): React.ReactElement => (
    <Animated.View 
      style={[
        styles.quickActionsContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      {quickActions.map((action: QuickAction) => (
        <TouchableOpacity 
          key={action.id}
          style={styles.quickAction}
          onPress={action.onPress}
          activeOpacity={0.7}
        >
          <View style={[styles.quickActionIcon, { backgroundColor: action.backgroundColor }]}>
            <Text style={styles.quickActionIconText}>{action.icon}</Text>
          </View>
          <Text style={styles.quickActionText}>{action.title}</Text>
        </TouchableOpacity>
      ))}
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <Animated.View 
        style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={handleBackPress}
            activeOpacity={0.7}
          >
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Select Contact</Text>
          <TouchableOpacity 
            style={styles.moreButton}
            activeOpacity={0.7}
          >
            <Text style={styles.moreButtonText}>⋮</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Search Bar */}
      <Animated.View 
        style={[
          styles.searchContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={styles.searchInputContainer}>
          <View style={styles.searchIcon}>
            <View style={styles.searchIconCircle} />
          </View>
          <TextInput
            style={styles.searchInput}
            placeholder="Search contacts..."
            placeholderTextColor={theme.placeholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity 
              style={styles.clearButton}
              onPress={handleClearSearch}
            >
              <Text style={styles.clearButtonText}>×</Text>
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>

      {/* Quick Actions */}
      {renderQuickActions()}

      {/* Contact Count */}
      <View style={styles.contactCount}>
        <Text style={styles.contactCountText}>
          {contacts.length} contact{contacts.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Contacts List */}
      {filteredContacts.length > 0 ? (
        <SectionList<Contact, ContactSection>
          sections={filteredContacts}
          keyExtractor={(item: Contact) => item.id}
          renderItem={renderContactItem}
          renderSectionHeader={renderSectionHeader}
          style={styles.contactsList}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={true}
          ItemSeparatorComponent={() => <View style={styles.divider} />}
        />
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>
            {searchQuery ? 'No contacts found' : 'No contacts available'}
          </Text>
        </View>
      )}
    </View>
  );
};

export default ContactsScreen;