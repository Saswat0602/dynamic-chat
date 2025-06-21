import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Platform,
  Alert,
  SafeAreaView,
  Dimensions,
  PermissionsAndroid,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../utils/themeHelper';
import { launchCamera, launchImageLibrary, ImageLibraryOptions, CameraOptions } from 'react-native-image-picker';
import { requestAllPermissions } from '../../utils/permissions';
import Modal from 'react-native-modal';

interface ProfilePictureEditorProps {
  isVisible: boolean;
  onClose: () => void;
  currentImage?: string;
  onImageSelected: (imageUri: string) => void;
  userName: string;
}

const { width, height } = Dimensions.get('window');

const ProfilePictureEditor: React.FC<ProfilePictureEditorProps> = ({
  isVisible,
  onClose,
  currentImage,
  onImageSelected,
  userName,
}) => {
  const theme = useTheme();
  const [isOptionsVisible, setIsOptionsVisible] = useState(false);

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
          onImageSelected(file);
          onClose();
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
          onImageSelected(file);
          onClose();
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

  const handleRemovePhoto = () => {
    Alert.alert(
      'Remove Photo',
      'Are you sure you want to remove your profile photo?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            onImageSelected('');
            onClose();
          },
        },
      ]
    );
  };

  const renderProfileContent = () => {
    if (currentImage) {
      return (
        <Image
          source={{ uri: currentImage }}
          style={styles.profileImage}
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
      <View style={[styles.avatarFallback, { backgroundColor: theme.secondary }]}>
        <Text style={[styles.avatarText, { color: theme.onSecondary }]}>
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
      style={styles.modal}
      backdropOpacity={1}
      backdropColor={theme.background}
      animationIn="fadeIn"
      animationOut="fadeOut"
      useNativeDriver
    >
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={onClose} 
            style={[styles.backButton, { backgroundColor: theme.surfaceVariant }]}
          >
            <Icon name="arrow-back" size={24} color={theme.onSurface} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.onSurface }]}>Profile Photo</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.content}>
          <View style={styles.imageContainer}>
            {renderProfileContent()}
            <TouchableOpacity
              style={[styles.editButton, { backgroundColor: theme.primary }]}
              onPress={() => setIsOptionsVisible(!isOptionsVisible)}
            >
              <Icon name="edit" size={20} color={theme.onPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        <Modal
          isVisible={isOptionsVisible}
          onBackdropPress={() => setIsOptionsVisible(false)}
          onBackButtonPress={() => setIsOptionsVisible(false)}
          style={styles.optionsModal}
          backdropOpacity={0.5}
          animationIn="slideInUp"
          animationOut="slideOutDown"
          useNativeDriver
        >
          <View style={[styles.optionsContainer, { backgroundColor: theme.surface }]}>
            <TouchableOpacity
              style={[styles.option, { backgroundColor: theme.surfaceVariant }]}
              onPress={() => {
                setIsOptionsVisible(false);
                handleImagePicker('camera');
              }}
            >
              <Icon name="camera-alt" size={24} color={theme.primary} />
              <Text style={[styles.optionText, { color: theme.onSurface }]}>
                Take Photo
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.option, { backgroundColor: theme.surfaceVariant }]}
              onPress={() => {
                setIsOptionsVisible(false);
                handleImagePicker('gallery');
              }}
            >
              <Icon name="photo-library" size={24} color={theme.primary} />
              <Text style={[styles.optionText, { color: theme.onSurface }]}>
                Choose from Gallery
              </Text>
            </TouchableOpacity>

            {currentImage && (
              <TouchableOpacity
                style={[styles.option, { backgroundColor: theme.surfaceVariant }]}
                onPress={() => {
                  setIsOptionsVisible(false);
                  handleRemovePhoto();
                }}
              >
                <Icon name="delete" size={24} color={theme.error} />
                <Text style={[styles.optionText, { color: theme.error }]}>
                  Remove Photo
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modal: {
    margin: 0,
  },
  optionsModal: {
    margin: 0,
    justifyContent: 'flex-end',
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: Platform.OS === 'ios' ? 44 : 56,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    width: width,
    height: width,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  profileImage: {
    width: width,
    height: width,
    backgroundColor:"purple",
    
  },
  avatarFallback: {
    width: width,
    height: width,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 120,
    fontWeight: 'bold',
  },
  editButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  optionsContainer: {
    padding: 16,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  optionText: {
    fontSize: 16,
    marginLeft: 16,
  },
});

export default ProfilePictureEditor; 