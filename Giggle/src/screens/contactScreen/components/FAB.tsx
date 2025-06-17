import React from 'react';
import { TouchableOpacity,  } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { styles } from '../ContactScree.style';
import { FABProps } from '../../../types/contactScreenTypes';
import { View } from 'react-native';

export const FAB: React.FC<FABProps> = React.memo(({ onPress }) => {


  return (
    <View style={styles.fabContainer}>
      <TouchableOpacity
        style={styles.fab}
        onPress={onPress}
        activeOpacity={1}
      >
        <Icon name="chat" size={24} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}); 