import React, { useMemo } from 'react';
import { View, Text } from 'react-native';
import { styles } from '../ContactScree.style';
import { ContactAvatarProps } from '../../../types/contactScreenTypes';

export const ContactAvatar: React.FC<ContactAvatarProps> = React.memo(({ name, isOnline }) => {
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
}); 