import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, Alert, Animated } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { styles } from '../ContactScree.style';
import { ContactItemProps } from '../../../types/contactScreenTypes';
import { ContactAvatar } from './ContactAvatar';

export const ContactItem: React.FC<ContactItemProps> = React.memo(({ contact, onPress }) => {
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