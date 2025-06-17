import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Animated,
  FlatList,
  Alert,
  Dimensions,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { useTheme, getElevationStyle } from '../../utils/themeHelper';
import { contactScreenStyles } from './ContactScree.style';

const { width, height } = Dimensions.get('window');

// Type definitions
interface Contact {
  id: string;
  name: string;
  phone: string;
  avatar?: string | null;
  status: 'online' | 'offline' | 'away';
  lastSeen: string;
  about?: string;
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
  subtitle: string;
  icon: string;
  backgroundColor: string;
  onPress: () => void;
}

// Mock contacts data - replace with your actual contacts
const MOCK_CONTACTS: Contact[] = [
  { id: '1', name: 'Alice Johnson', phone: '+1 234 567 890', avatar: null, status: 'online', lastSeen: 'online', about: 'Available' },
  { id: '2', name: 'Bob Smith', phone: '+1 234 567 891', avatar: null, status: 'offline', lastSeen: 'last seen 2 hours ago', about: 'Busy' },
  { id: '3', name: 'Charlie Brown', phone: '+1 234 567 892', avatar: null, status: 'online', lastSeen: 'online', about: 'Hey there! I am using WhatsApp.' },
  { id: '4', name: 'Diana Prince', phone: '+1 234 567 893', avatar: null, status: 'away', lastSeen: 'last seen 30 minutes ago', about: 'At work' },
  { id: '5', name: 'Edward Norton', phone: '+1 234 567 894', avatar: null, status: 'offline', lastSeen: 'last seen yesterday', about: 'Available' },
  { id: '6', name: 'Fiona Apple', phone: '+1 234 567 895', avatar: null, status: 'online', lastSeen: 'online', about: 'Can\'t talk, WhatsApp only' },
  { id: '7', name: 'George Lucas', phone: '+1 234 567 896', avatar: null, status: 'away', lastSeen: 'last seen 5 minutes ago', about: 'Busy' },
  { id: '8', name: 'Helen Mirren', phone: '+1 234 567 897', avatar: null, status: 'offline', lastSeen: 'last seen 3 hours ago', about: 'Available' },
  { id: '9', name: 'Ian McKellen', phone: '+1 234 567 898', avatar: null, status: 'online', lastSeen: 'online', about: 'Hey there! I am using WhatsApp.' },
  { id: '10', name: 'Jane Doe', phone: '+1 234 567 899', avatar: null, status: 'offline', lastSeen: 'last seen yesterday', about: 'At work' },
  { id: '11', name: 'Kevin Hart', phone: '+1 234 567 800', avatar: null, status: 'online', lastSeen: 'online', about: 'Available' },
  { id: '12', name: 'Lisa Simpson', phone: '+1 234 567 801', avatar: null, status: 'away', lastSeen: 'last seen 1 hour ago', about: 'Studying' },
];

const ContactsScreen: React.FC<ContactsScreenProps> = ({ navigation, onContactSelect }) => {
  const theme = useTheme();
  const styles = useMemo(() => contactScreenStyles(theme), [theme]);


  // State with proper types
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [contacts, setContacts] = useState<Contact[]>(MOCK_CONTACTS);
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>(MOCK_CONTACTS);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  // Animation values
  const fadeAnim = useRef<Animated.Value>(new Animated.Value(0)).current;
  const slideAnim = useRef<Animated.Value>(new Animated.Value(-30)).current;
  const searchAnim = useRef<Animated.Value>(new Animated.Value(0)).current;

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
  }, []);

  useEffect(() => {
    // Filter contacts based on search query
    if (searchQuery.trim() === '') {
      setFilteredContacts(contacts);
    } else {
      const filtered = contacts.filter((contact: Contact) =>
        contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        contact.phone.includes(searchQuery)
      );
      setFilteredContacts(filtered);
    }
  }, [searchQuery, contacts]);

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
    if (onContactSelect) {
      onContactSelect(contact);
    } else {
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

  const handleNewContactPress = (): void => {
    Alert.alert('New Contact', 'Add a new contact', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Add', onPress: () => console.log('Adding new contact') }
    ]);
  };

  const handleBackPress = (): void => {
    if (isSearching) {
      setIsSearching(false);
      setSearchQuery('');
      Animated.timing(searchAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
      }).start();
    } else if (navigation?.goBack) {
      navigation.goBack();
    }
  };

  const handleSearchPress = (): void => {
    setIsSearching(true);
    Animated.timing(searchAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };


  const quickActions: QuickAction[] = [
    {
      id: 'new-group',
      title: 'New group',
      subtitle: 'Create a group chat',
      icon: '👥',
      backgroundColor: theme.primary,
      onPress: handleNewGroupPress,
    },
    {
      id: 'new-contact',
      title: 'New contact',
      subtitle: 'Add a contact',
      icon: '👤',
      backgroundColor: theme.secondary,
      onPress: handleNewContactPress,
    },
  ];

  const renderContactItem = ({ item, index }: { item: Contact; index: number }) => (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{
          translateY: slideAnim.interpolate({
            inputRange: [0, 30],
            outputRange: [0, 30 + (index * 1)]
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
          <Text style={styles.contactAbout} numberOfLines={2}>
            {item.about || item.lastSeen}
          </Text>
        </View>
      </TouchableOpacity>

      {index < filteredContacts.length - 1 && (
        <View style={styles.divider} />
      )}
    </Animated.View>
  );

  const renderQuickActions = (): React.ReactElement => (
    <>
      {quickActions.map((action: QuickAction, index: number) => (
        <View key={action.id}>
          <TouchableOpacity
            style={styles.quickAction}
            onPress={action.onPress}
            activeOpacity={0.7}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: action.backgroundColor }]}>
              <Text style={styles.quickActionIconText}>{action.icon}</Text>
            </View>
            <View style={styles.quickActionContent}>
              <Text style={styles.quickActionTitle}>{action.title}</Text>
              <Text style={styles.quickActionSubtitle}>{action.subtitle}</Text>
            </View>
          </TouchableOpacity>
          {index < quickActions.length - 1 && <View style={styles.divider} />}
        </View>
      ))}
      <View style={[styles.divider, { marginLeft: 0, height: 8, backgroundColor: theme.background }]} />
    </>
  );

  return (
    <View style={styles.container}>
      {/* Main Header */}
      <Animated.View
        style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBackPress}
            activeOpacity={0.7}
          >
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Select contact</Text>
            <Text style={styles.contactCount}>
              {filteredContacts.length} contact{filteredContacts.length !== 1 ? 's' : ''}
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.searchButton}
            onPress={handleSearchPress}
            activeOpacity={0.7}
          >
            <Text style={styles.searchIcon}>🔍</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.moreButton}
            activeOpacity={0.7}
          >
            <Text style={styles.moreButtonText}>⋮</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Search Header (Animated) */}
      <Animated.View
        style={[
          styles.searchContainer,
          {
            opacity: searchAnim,
            transform: [{
              translateY: searchAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [-100, 0]
              })
            }]
          }
        ]}
        pointerEvents={isSearching ? 'auto' : 'none'}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBackPress}
          activeOpacity={0.7}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>

        <View style={styles.searchInputContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search contacts..."
            placeholderTextColor={theme.placeholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus={isSearching}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setSearchQuery('')}
            >
              <Text style={styles.clearButtonText}>×</Text>
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>

      {/* Content */}
      <View style={styles.content}>
        {/* Quick Actions */}
        <View style={styles.quickActionsContainer}>
          {renderQuickActions()}
        </View>

        {/* Contacts Header */}
        {/* <View style={styles.contactsHeader}>
          <Text style={styles.contactsHeaderText}>Contacts on GIGGLE</Text>
        </View> */}

        {/* Contacts List */}
        {filteredContacts.length > 0 ? (
          <FlatList
            data={filteredContacts}
            keyExtractor={(item: Contact) => item.id}
            renderItem={renderContactItem}
            style={styles.contactsList}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
          />
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateIcon}>👥</Text>
            <Text style={styles.emptyStateText}>
              {searchQuery ? 'No contacts found matching your search.' : 'No contacts available.\nAdd some contacts to get started.'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

export default ContactsScreen;