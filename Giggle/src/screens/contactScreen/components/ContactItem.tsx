import React from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { styles } from '../ContactScree.style';
import { ContactItemProps } from '../../../types/contactScreenTypes';
import { ContactAvatar } from './ContactAvatar';

export const ContactItem: React.FC<ContactItemProps> = React.memo(({ contact, onPress }) => {
  const handlePress=()=>{}

  return (
    <View>
      <TouchableOpacity
        style={styles.contactItem}
      >
        <ContactAvatar name={contact.name} isOnline={contact.isOnline} />
        <View style={styles.contactInfo}>
          <Text style={styles.contactName}>{contact.name}</Text>
          <Text style={styles.contactStatus} numberOfLines={1}>
            {""}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.callButton}
          onPress={() => Alert.alert('Call', `Calling ${contact.name}...`)}
        >
          <Icon name="call" size={24} color="#25D366" />
        </TouchableOpacity>
      </TouchableOpacity>
    </View>
  );
}); 