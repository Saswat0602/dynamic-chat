import React from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { ContactItemProps } from '../../../types/contactScreenTypes';
import { ContactAvatar } from '../../../components/common/ContactAvatar';
import { createStyles } from '../ContactScree.style';
import { useTheme } from '../../../utils/themeHelper';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../navigation/Appnavigator';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'chatScreen'>;

export const ContactItem: React.FC<ContactItemProps> = React.memo(({ contact, onPress }) => {
  const navigation = useNavigation<NavigationProp>();

  const handlePress = () => navigation.navigate('chatScreen');
  const theme = useTheme();
  const styles = createStyles(theme);

  return (
    <View>
      <TouchableOpacity
        style={styles.contactItem}
        onPress={handlePress}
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
          <Icon name="call" size={24} color={theme.primary} />
        </TouchableOpacity>
      </TouchableOpacity>
    </View>
  );
}); 