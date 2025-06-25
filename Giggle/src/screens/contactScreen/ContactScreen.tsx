import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  Alert,
  PermissionsAndroid,
  Platform,
  NativeModules,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { createStyles } from './ContactScree.style';
import { ContactsScreenProps, Contact } from '../../types/contactScreenTypes';
import { ContactItem } from './components/ContactItem';
import { MenuItem } from './components/MenuItem';
import { useTheme } from '../../utils/themeHelper';
import CustomHeader from '../../components/common/CustomHeader';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/Appnavigator';
import { useFetchMatchedContactsMutation } from '../../redux/slices/contactsApi';
import { useAppSelector } from '../../redux/hooks';
import ContactListSkeleton from '../../components/loaders/ContactListSkeleton';

const { ContactsModule } = NativeModules;

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'chatScreen'>;

const ContactsScreen: React.FC<ContactsScreenProps> = ({
  onContactPress = () => { },
  onNewContactPress = () => { },
  onInvitePress = () => { },
  onHelpPress = () => { },
  onSettingsPress = () => { },
}) => {
  const theme = useTheme();
  const styles = createStyles(theme);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchMode, setIsSearchMode] = useState(false);
  const navigation = useNavigation<NavigationProp>();
  const [matchedContacts, setMatchedContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchMatchedContacts] = useFetchMatchedContactsMutation();
  const user = useAppSelector(state => state.auth.user);
  const accessToken = useAppSelector(state => state.auth.accessToken);
  const isLoaded = useAppSelector(state => state.auth.isLoaded);

  useEffect(() => {
    const loadContacts = async () => {
      // Wait for auth state to be loaded
      if (!isLoaded) {
        console.log('Auth state not loaded yet, waiting...'); // DEBUG
        return;
      }

      // Check if we have a valid token
      if (!accessToken) {
        console.log('No access token available, skipping API call'); // DEBUG
        setLoading(false);
        return;
      }

      if (Platform.OS === 'android') {
        try {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
            {
              title: 'Contacts Permission',
              message: 'This app needs access to your contacts',
              buttonPositive: 'OK',
            }
          );
          if (granted === PermissionsAndroid.RESULTS.GRANTED) {
            const deviceContacts = await ContactsModule.getContacts();
            const phoneNumbers = deviceContacts.map((c: any) => c.phoneNumber).filter(Boolean);
            
            console.log('Current access token:', accessToken); // DEBUG
            console.log('Phone numbers to fetch:', phoneNumbers); // DEBUG
            
            setLoading(true);
            try {
              const users = await fetchMatchedContacts(phoneNumbers).unwrap();
              console.log('Successfully fetched users:', users); // DEBUG
              setMatchedContacts(users.map((u: any) => ({
                id: String(u.id),
                name: u.name,
                phoneNumber: u.phoneNumber,
                profilePicture: u.profilePicture || '',
                username: u.username || '',
                isOnline: u.isOnline ?? false,
                lastSeen: u.lastSeen || '',
                about: u.about || '',
              })));
            } catch (err) {
              console.error('Error fetching matched contacts:', err);
              console.error('Error details:', JSON.stringify(err, null, 2)); // DEBUG
              setMatchedContacts([]);
            } finally {
              setLoading(false);
            }
          }
        } catch (error) {
          console.error('Error loading contacts:', error);
          setLoading(false);
        }
      }
    };

    loadContacts();
  }, [fetchMatchedContacts, accessToken, isLoaded]); // Add isLoaded to dependencies

  const filteredContacts = useMemo(() => {
    if (!searchQuery.trim()) return matchedContacts;
    return matchedContacts.filter(contact =>
      contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.phoneNumber.includes(searchQuery)
    );
  }, [searchQuery, matchedContacts]);

  const handleContactPress = useCallback((contact: Contact) => {
    navigation.navigate('chatScreen', {
      user: {
        id: contact.id,
        name: contact.name,
        phoneNumber: contact.phoneNumber,
        profilePicture: contact.profilePicture || '',
        username: contact.username || '',
        isOnline: contact.isOnline ?? false,
        lastSeen: contact.lastSeen || '',
        about: contact.about || '',
      }
    });
  }, [navigation]);

  const handleSearchPress = useCallback(() => {
    setIsSearchMode(true);
  }, []);

  const handleBackPress = useCallback(() => {
    if (isSearchMode) {
      setIsSearchMode(false);
      setSearchQuery('');
    } else {
      navigation.goBack();
    }
  }, [isSearchMode, navigation]);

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
    setIsSearchMode(false);
    setSearchQuery('');
  }, []);

  const renderContact = useCallback(({ item }: { item: Contact }) => (
    <ContactItem contact={item} onPress={handleContactPress} />
  ), [handleContactPress]);

  const keyExtractor = useCallback((item: Contact) => item.id, []);


  const ListHeaderComponent = useMemo(() => (
    <View>
      <MenuItem
        icon="person-add"
        title="New contact"
        onPress={onNewContactPress}
        iconColor="#4A8BC2"
        iconBgColor="#EAF4FB"
      />
      <MenuItem
        icon="group-add"
        title="New group"
        onPress={() => Alert.alert('New Group', 'Create new group functionality')}
        iconColor='#5E5CE6'
        iconBgColor='#EFEFFD'
      />
      <MenuItem
        icon="qr-code-scanner"
        iconLibrary="MaterialIcons"
        title="Scan QR code"
        onPress={() => Alert.alert('QR Code', 'QR code functionality')}
        iconColor="#4ECDC4"
        iconBgColor="#E6FCFB"
      />
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Contacts on Giggle ({filteredContacts.length})
        </Text>
      </View>
    </View>
  ), [onNewContactPress, filteredContacts.length]);

  const ListFooterComponent = useMemo(() => (
    <View style={styles.footer}>
      <MenuItem
        icon="share"
        title="Invite friends"
        subtitle="Share Giggle with your friends"
        onPress={onInvitePress}
        iconColor="#64B5F6"
        iconBgColor="#E3F2FD"
      />
      <MenuItem
        icon="help"
        title="Contacts help"
        onPress={onHelpPress}
        iconColor="#7FB3D5"
        iconBgColor="#EAF6FB"
      />
    </View>
  ), [onInvitePress, onHelpPress]);

  return (
    <View style={styles.container}>
      <CustomHeader
        screenName="Contacts"
        showBackButton={true}
        onBackPress={handleBackPress}
        rightActions="default"
        onSearchPress={handleSearchPress}
        onSettingsPress={onSettingsPress}
        onMorePress={handleMenuPress}
        isSearchMode={isSearchMode}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onSearchClear={handleSearchClear}
      />

      {loading ? (
        <ContactListSkeleton />
      ) : (
        <>
          {ListHeaderComponent}
          {filteredContacts.length === 0 ? (
            <>
              <View style={{ alignItems: 'center', marginTop: 40 }}>
                <Text>No contacts found on Giggle.</Text>
              </View>
              {ListFooterComponent}
            </>
          ) : (
            <FlashList
              data={filteredContacts}
              renderItem={renderContact}
              keyExtractor={keyExtractor}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContainer}
              estimatedItemSize={72}
              ListFooterComponent={ListFooterComponent}
            />
          )}
        </>
      )}
    </View>
  );
};

export default React.memo(ContactsScreen);



