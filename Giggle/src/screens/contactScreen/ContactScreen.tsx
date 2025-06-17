import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Alert,
} from 'react-native';
import { createStyles } from './ContactScree.style';
import { ContactsScreenProps, Contact } from '../../types/contactScreenTypes';
import { SAMPLE_CONTACTS } from './constants';
import { Header } from './components/Header';
import { ContactItem } from './components/ContactItem';
import { MenuItem } from './components/MenuItem';
import { useTheme } from '../../utils/themeHelper';
import CustomHeader from '../../components/common/CustomHeader';

const ContactsScreen: React.FC<ContactsScreenProps> = ({
  onContactPress = () => { },
  onNewContactPress = () => { },
  onInvitePress = () => { },
  onHelpPress = () => { },
  onSettingsPress = () => { },
  onBackPress = () => { },
}) => {
  const theme = useTheme();
  const styles = createStyles(theme);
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



