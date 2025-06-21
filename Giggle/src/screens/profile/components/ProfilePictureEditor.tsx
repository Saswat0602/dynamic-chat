import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  Platform,
  Alert,
  SafeAreaView,
  Dimensions,
  PermissionsAndroid,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { launchCamera, launchImageLibrary, ImageLibraryOptions, CameraOptions } from 'react-native-image-picker';
import Modal from 'react-native-modal';
import { useTheme } from '../../../utils/themeHelper';
import { updateUserProfile, uploadProfilePicture } from '../../../api/userDataUpdate';
import { useProfileStyles } from '../ProffileScreen.style';

interface ProfilePictureEditorProps {
  isVisible: boolean;
  onClose: () => void;
  currentImage?: string;
  onImageUpdated: (url: string) => void;
  userName: string;
}

const ProfilePictureEditor: React.FC<ProfilePictureEditorProps> = ({
  isVisible,
  onClose,
  currentImage,
  onImageUpdated,
  userName,
}) => {
  const theme = useTheme();
  const styles = useProfileStyles();
  const [isOptionsVisible, setIsOptionsVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  const requestCameraPermission = async () => {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
          title: "Camera Permission",
          message: "App needs access to your camera to take photos",
          buttonNeutral: "Ask Me Later",
          buttonNegative: "Cancel",
          buttonPositive: "OK"
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn(err);
      return false;
    }
  };

  const requestStoragePermission = async () => {
    try {
      if (Platform.OS === 'android' && Platform.Version >= 33) {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
          {
            title: "Storage Permission",
            message: "App needs access to your photos",
            buttonNeutral: "Ask Me Later",
            buttonNegative: "Cancel",
            buttonPositive: "OK"
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } else {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
          {
            title: "Storage Permission",
            message: "App needs access to your photos",
            buttonNeutral: "Ask Me Later",
            buttonNegative: "Cancel",
            buttonPositive: "OK"
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      }
    } catch (err) {
      console.warn(err);
      return false;
    }
  };

  const handleImagePicker = async (type: 'camera' | 'gallery') => {
    try {
      let hasPermission = false;

      if (type === 'camera') {
        hasPermission = await requestCameraPermission();
      } else {
        hasPermission = await requestStoragePermission();
      }

      if (!hasPermission) {
        Alert.alert(
          'Permission Required',
          'Please grant the required permission to continue.',
          [
            {
              text: 'Cancel',
              style: 'cancel',
            },
            {
              text: 'Open Settings',
              onPress: () => {
                Alert.alert('Open Settings', 'Please enable the required permissions in your device settings.');
              },
            },
          ]
        );
        return;
      }

      const options: ImageLibraryOptions | CameraOptions = {
        mediaType: 'photo',
        includeBase64: false,
        maxHeight: 1000,
        maxWidth: 1000,
        quality: 0.8,
      };

      if (type === 'camera') {
        const result = await launchCamera(options as CameraOptions);
        if (result.assets && result.assets[0]?.uri) {
          const asset = result.assets[0];
          const file = {
            uri: asset.uri,
            type: asset.type || 'image/jpeg',
            name: asset.fileName || 'profile.jpg',
          };
          await handleProfilePictureUpdate(file);
        }
      } else {
        const result = await launchImageLibrary(options as ImageLibraryOptions);
        if (result.assets && result.assets[0]?.uri) {
          const asset = result.assets[0];
          const file = {
            uri: asset.uri,
            type: asset.type || 'image/jpeg',
            name: asset.fileName || 'profile.jpg',
          };
          await handleProfilePictureUpdate(file);
        }
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert(
        'Error',
        'Failed to pick image. Please make sure you have granted the required permissions.',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Try Again',
            onPress: () => handleImagePicker(type),
          },
        ]
      );
    }
  };

  const handleProfilePictureUpdate = async (file: any) => {
    try {
      setLoading(true);
      const { url } = await uploadProfilePicture(file);
      await updateUserProfile({ profilePicture: url });
      setLoading(false);
      Alert.alert('Success', 'Profile picture updated.');
      onImageUpdated(url);
      onClose();
    } catch (error: any) {
      setLoading(false);
      console.error('Error updating profile picture:', error);
      Alert.alert('Error', error?.message || 'Failed to update profile picture. Please try again.');
    }
  };

  const handleRemovePhoto = async () => {
    try {
      setLoading(true);
      await updateUserProfile({ profilePicture: '' });
      setLoading(false);
      Alert.alert('Success', 'Profile picture removed.');
      onImageUpdated('');
      onClose();
    } catch (error: any) {
      setLoading(false);
      console.error('Error removing profile picture:', error);
      Alert.alert('Error', error?.message || 'Failed to remove profile picture. Please try again.');
    }
  };

  const renderProfileContent = () => {
    if (currentImage) {
      return (
        <Image
          source={{ uri: currentImage }}
          style={styles.profilePictureImage}
          resizeMode="cover"
        />
      );
    }

    const initials = userName
      .split(' ')
      .map((name) => name[0])
      .join('')
      .toUpperCase();

    return (
      <View style={[styles.profilePictureAvatarFallback, { backgroundColor: theme.secondary }]}>
        <Text style={[styles.profilePictureAvatarText, { color: theme.onSecondary }]}>
          {initials}
        </Text>
      </View>
    );
  };

  return (
    <Modal
      isVisible={isVisible}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      style={styles.profilePictureModal}
      backdropOpacity={1}
      backdropColor={theme.background}
      animationIn="fadeIn"
      animationOut="fadeOut"
      useNativeDriver
    >
      <SafeAreaView style={styles.profilePictureContainer}>
        <View style={styles.profilePictureHeader}>
          <TouchableOpacity 
            onPress={onClose} 
            style={styles.profilePictureBackButton}
          >
            <Icon name="arrow-back" size={24} color={theme.onSurface} />
          </TouchableOpacity>
          <Text style={styles.profilePictureHeaderTitle}>Profile Photo</Text>
          <View style={styles.profilePictureHeaderPlaceholder} />
        </View>

        <View style={styles.profilePictureContent}>
          <View style={styles.profilePictureImageContainer}>
            {renderProfileContent()}
            <TouchableOpacity
              style={styles.profilePictureEditButton}
              onPress={() => setIsOptionsVisible(!isOptionsVisible)}
              disabled={loading}
            >
              <Icon name="edit" size={20} color={theme.onPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        <Modal
          isVisible={isOptionsVisible}
          onBackdropPress={() => setIsOptionsVisible(false)}
          onBackButtonPress={() => setIsOptionsVisible(false)}
          style={styles.profilePictureOptionsModal}
          backdropOpacity={0.5}
          animationIn="slideInUp"
          animationOut="slideOutDown"
          useNativeDriver
        >
          <View style={styles.profilePictureOptionsContainer}>
            <TouchableOpacity
              style={styles.profilePictureOption}
              onPress={() => {
                setIsOptionsVisible(false);
                handleImagePicker('camera');
              }}
              disabled={loading}
            >
              <Icon name="camera-alt" size={24} color={theme.primary} />
              <Text style={styles.profilePictureOptionText}>Take Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.profilePictureOption}
              onPress={() => {
                setIsOptionsVisible(false);
                handleImagePicker('gallery');
              }}
              disabled={loading}
            >
              <Icon name="photo-library" size={24} color={theme.primary} />
              <Text style={styles.profilePictureOptionText}>Choose from Gallery</Text>
            </TouchableOpacity>

            {currentImage && (
              <TouchableOpacity
                style={styles.profilePictureOption}
                onPress={() => {
                  setIsOptionsVisible(false);
                  handleRemovePhoto();
                }}
                disabled={loading}
              >
                <Icon name="delete" size={24} color={theme.error} />
                <Text style={styles.profilePictureOptionTextDestructive}>Remove Photo</Text>
              </TouchableOpacity>
            )}
          </View>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
};

export default ProfilePictureEditor; 