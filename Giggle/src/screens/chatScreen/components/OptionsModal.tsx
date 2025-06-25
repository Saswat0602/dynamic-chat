import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import Modal from 'react-native-modal';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../../utils/themeHelper';

interface OptionsModalProps {
  isVisible: boolean;
  onClose: () => void;
  onSelectImage: () => void;
  onSelectVideo: () => void;
  onSelectDocument: () => void;
}

const OptionsModal: React.FC<OptionsModalProps> = ({
  isVisible,
  onClose,
  onSelectImage,
  onSelectVideo,
  onSelectDocument,
}) => {
  const theme = useTheme();

  const options = [
    {
      icon: 'image',
      label: 'Photo',
      onPress: onSelectImage,
    },
    {
      icon: 'videocam',
      label: 'Video',
      onPress: onSelectVideo,
    },
    {
      icon: 'description',
      label: 'Document',
      onPress: onSelectDocument,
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
            Share Media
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

export default OptionsModal; 