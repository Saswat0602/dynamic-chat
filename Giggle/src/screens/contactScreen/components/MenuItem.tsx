import React, { useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { MenuItemProps } from '../../../types/contactScreenTypes';
import { useTheme } from '../../../utils/themeHelper';
import { createStyles } from '../ContactScree.style';

export const MenuItem: React.FC<MenuItemProps> = React.memo(({
  icon,
  iconLibrary = 'MaterialIcons',
  title,
  subtitle,
  onPress,
  iconColor = '#25D366',
  iconBgColor = '#F0F8F0'
}) => {
    const theme = useTheme();
    const styles = createStyles(theme);
  const [pressed, setPressedState] = useState(false);
  const IconComponent = iconLibrary === 'MaterialCommunityIcons' 
    ? MaterialCommunityIcons 
    : Icon;

  return (
    <TouchableOpacity
      style={[styles.menuItem, pressed && styles.menuItemPressed]}
      onPress={onPress}
      onPressIn={() => setPressedState(true)}
      onPressOut={() => setPressedState(false)}
      activeOpacity={1}
    >
      <View style={[styles.menuIconContainer, { backgroundColor: iconBgColor }]}>
        <IconComponent name={icon} size={24} color={iconColor} />
      </View>
      <View style={styles.menuInfo}>
        <Text style={styles.menuTitle}>{title}</Text>
        {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
      </View>
    </TouchableOpacity>
  );
}); 