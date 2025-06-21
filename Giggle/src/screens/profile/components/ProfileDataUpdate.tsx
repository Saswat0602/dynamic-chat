import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, Dimensions } from 'react-native';
import Modal from 'react-native-modal';
import { useTheme } from '../../../utils/themeHelper';
import { updateUserProfile } from '../../../api/userDataUpdate';
import { useProfileStyles } from '../ProffileScreen.style';

const { width } = Dimensions.get('window');

interface ProfileDataUpdateProps {
  isVisible: boolean;
  field: 'name' | 'about';
  value: string;
  onClose: () => void;
}

const ProfileDataUpdate: React.FC<ProfileDataUpdateProps> = ({ isVisible, field, value, onClose }) => {
  const styles = useProfileStyles();
  const theme = useTheme();
  const [editValue, setEditValue] = useState(value);
  const [loading, setLoading] = useState(false);

  // Reset editValue when modal is closed
  const handleClose = () => {
    setEditValue(value);
    onClose();
  };

  const handleSaveEdit = async () => {
    try {
      setLoading(true);
      const payload: any = {};
      if (field === 'name') payload.name = editValue;
      if (field === 'about') payload.bio = editValue;
      await updateUserProfile(payload);
      setLoading(false);
      Alert.alert('Success', 'Profile updated successfully.');
      onClose();
    } catch (error) {
      setLoading(false);
      console.log('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    }
  };

  return (
    <Modal
      isVisible={isVisible}
      onBackdropPress={handleClose}
      onBackButtonPress={handleClose}
      useNativeDriver
      hideModalContentWhileAnimating
      onModalShow={() => setEditValue(value)}
      animationIn="zoomIn"
      animationOut="zoomOut"
      backdropTransitionOutTiming={0}
    >
      <View style={[styles.modalCard, { width: '100%' }]}>
        <Text style={[styles.modalTitle, { marginBottom: 16 }]}>Edit {field === 'name' ? 'Name' : 'About'}</Text>
        <TextInput
          style={[
            styles.editInput,
            field === 'about' && styles.multilineInput,
            styles.modalInput,
            { color: theme.onSurface, backgroundColor: theme.inputBackground },
          ]}
          value={editValue}
          onChangeText={setEditValue}
          placeholder={`Enter ${field}`}
          placeholderTextColor={theme.placeholder}
          multiline={field === 'about'}
          numberOfLines={field === 'about' ? 3 : 1}
          autoFocus={true}
          maxLength={field === 'about' ? 139 : undefined}
        />
        {field === 'about' && (
          <Text style={[styles.characterCount, { alignSelf: 'flex-end', marginBottom: 8 }]}>{editValue.length}/139</Text>
        )}
        {field === 'name' && (
          <Text style={[styles.helperText, { alignSelf: 'flex-start', marginBottom: 8 }]}>This name will be visible to your contacts.</Text>
        )}
        <View style={styles.modalButtonRow}>
          <TouchableOpacity
            onPress={handleClose}
            style={[styles.modalButtonCancel]}
            disabled={loading}
          >
            <Text style={styles.modalButtonCancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleSaveEdit}
            style={[styles.modalButtonSave]}
            disabled={loading}
          >
            <Text style={styles.modalButtonSaveText}>{loading ? 'Saving...' : 'Save'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default ProfileDataUpdate;