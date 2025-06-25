import React from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { ContactItemProps } from '../../../types/contactScreenTypes';
import { ContactAvatar } from '../../../components/common/ContactAvatar';
import { createStyles } from '../ContactScree.style';
import { useTheme } from '../../../utils/themeHelper';

export const ContactItem: React.FC<ContactItemProps> = React.memo(({ contact, onPress }) => {
  const theme = useTheme();
  const styles = createStyles(theme);

  return (
    <View>
      <TouchableOpacity
        style={styles.contactItem}
        onPress={() => onPress(contact)}
      >
        <ContactAvatar name={contact.name} isOnline={contact.isOnline} imageUrl={contact.profilePicture} />
        <View style={styles.contactInfo}>
          <Text style={styles.contactName}>{contact.name}</Text>
          <Text style={styles.contactStatus} numberOfLines={1}>
            {contact.phoneNumber}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.callButton}
          onPress={() => Alert.alert('Call', `Calling ${contact.name}...`)}
        >
          <Icon name="call" size={24} color={theme.primary} />
        </TouchableOpacity>
      </TouchableOpacity>
    </View>
  );
}); 