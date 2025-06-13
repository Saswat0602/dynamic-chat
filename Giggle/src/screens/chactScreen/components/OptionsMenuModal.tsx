import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import Modal from 'react-native-modal';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../../utils/themeHelper';

interface OptionsMenuModalProps {
  isVisible: boolean;
  onClose: () => void;
  onViewContact: () => void;
  onMuteNotifications: () => void;
  onBlockContact: () => void;
  onClearChat: () => void;
}

const OptionsMenuModal: React.FC<OptionsMenuModalProps> = ({
  isVisible,
  onClose,
  onViewContact,
  onMuteNotifications,
  onBlockContact,
  onClearChat,
}) => {
  const theme = useTheme();

  const options = [
    {
      icon: 'person',
      label: 'View Contact',
      onPress: onViewContact,
    },
    {
      icon: 'notifications-off',
      label: 'Mute Notifications',
      onPress: onMuteNotifications,
    },
    {
      icon: 'block',
      label: 'Block Contact',
      onPress: onBlockContact,
    },
    {
      icon: 'delete',
      label: 'Clear Chat',
      onPress: onClearChat,
    },
  ];

  return (
    <Modal
      isVisible={isVisible}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      style={styles.modal}
      backdropOpacity={0.5}
      animationIn="fadeIn"
      animationOut="fadeOut"
    >
      <View style={[styles.container, { backgroundColor: theme.surface }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.onSurface }]}>
            Chat Options
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Icon name="close" size={24} color={theme.onSurfaceVariant} />
          </TouchableOpacity>
        </View>

        <View style={styles.optionsContainer}>
          {options.map((option, index) => (
            <TouchableOpacity
              key={index}
              style={styles.option}
              onPress={option.onPress}
            >
              <View style={[styles.iconContainer, { backgroundColor: theme.primaryContainer }]}>
                <Icon name={option.icon} size={24} color={theme.primary} />
              </View>
              <Text style={[styles.optionLabel, { color: theme.onSurface }]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modal: {
    margin: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: '80%',
    borderRadius: 20,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  closeButton: {
    padding: 4,
  },
  optionsContainer: {
    padding: 16,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  optionLabel: {
    fontSize: 16,
  },
});

export default OptionsMenuModal; 