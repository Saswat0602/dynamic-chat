import React, { useMemo } from 'react';
import { View, Text, Image } from 'react-native';
import { useTheme } from '../../utils/themeHelper';
import { ContactAvatarProps } from '../../types/contactScreenTypes';
import { createStyles } from '../../screens/contactScreen/ContactScree.style';

export const ContactAvatar: React.FC<ContactAvatarProps> = React.memo(({ name, isOnline, imageUrl }) => {
  const theme = useTheme();
  const styles = createStyles(theme);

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
      theme.primary,
      theme.secondary,
      theme.info,
      theme.success,
      theme.warning,
      theme.error,
      theme.accent,
      theme.primaryVariant,
      theme.surfaceVariant,
      theme.primaryContainer
    ];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  }, [name, theme]);

  if (imageUrl) {
    return (
      <View style={styles.avatar}>
        <Image 
          source={{ uri: imageUrl }} 
          style={[styles.avatar, { borderRadius: styles.avatar.borderRadius }]} 
        />
        {isOnline && <View style={styles.onlineIndicator} />}
      </View>
    );
  }

  return (
    <View style={[styles.avatar, { backgroundColor }]}>
      <Text style={styles.avatarText}>{initials}</Text>
      {isOnline && <View style={styles.onlineIndicator} />}
    </View>
  );
});

