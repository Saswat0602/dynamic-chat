import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Alert,
} from 'react-native';
import { styles } from './ContactScree.style';
import { ContactsScreenProps, Contact } from '../../types/contactScreenTypes';
import { SAMPLE_CONTACTS } from './constants';
import { Header } from './components/Header';
import { ContactItem } from './components/ContactItem';
import { MenuItem } from './components/MenuItem';
import { FAB } from './components/FAB';

const ContactsScreen: React.FC<ContactsScreenProps> = ({
  onContactPress = () => { },
  onNewContactPress = () => { },
  onInvitePress = () => { },
  onHelpPress = () => { },
  onSettingsPress = () => { },
  onBackPress = () => { },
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
  ), [onNewContactPress, filteredContacts.length]);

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

      {/* <FAB onPress={() => Alert.alert('New Chat', 'Start a new conversation')} /> */}
    </View>
  );
};

export default React.memo(ContactsScreen);



