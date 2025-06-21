import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  useColorScheme,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/Appnavigator';
import { useProfileStyles } from './ProffileScreen.style';
import { PROFILE_COLORS } from '../../utils/themeHelper';
import CustomHeader from '../../components/common/CustomHeader';
import { useSelector, useDispatch } from 'react-redux';
import { authApi } from '../../api/authApi';
import { clearAuthData } from '../../redux/slices/authSlice';
import ProfilePictureEditor from '../../components/profile/ProfilePictureEditor';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../utils/themeHelper';
import { updateUserProfile, uploadProfilePicture } from '../../api/userDataUpdate';

type ProfileScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Dashboard'>;

interface UserProfile {
  name: string;
  email: string;
  phone: string;
  about: string;
  profileImage: string;
}

const DEFAULT_PROFILE = {
  name: 'User',
  email: 'user@example.com',
  phone: 'Not set',
  about: 'Hey there! I am using this app.',
  profileImage: 'https://ui-avatars.com/api/?name=User&background=random',
};

const ProfileScreen = () => {
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const styles = useProfileStyles();
  const colorScheme = useColorScheme();
  const dispatch = useDispatch();
  const theme = useTheme();
  
  // Get user data from Redux store
  const user = useSelector((state: any) => state.auth.user);
  console.log(user,"user====")
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: user?.name || DEFAULT_PROFILE.name,
    email: user?.email || DEFAULT_PROFILE.email,
    phone: user?.phoneNumber || DEFAULT_PROFILE.phone,
    about: user?.bio || DEFAULT_PROFILE.about,
    profileImage: user?.profilePicture || DEFAULT_PROFILE.profileImage,
  });

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editField, setEditField] = useState<keyof UserProfile>('name');
  const [editValue, setEditValue] = useState('');
  const [isProfilePictureEditorVisible, setIsProfilePictureEditorVisible] = useState(false);

  useEffect(() => {
    if (user) {
      setUserProfile({
        name: user.name || DEFAULT_PROFILE.name,
        email: user.email || DEFAULT_PROFILE.email,
        phone: user.phoneNumber || DEFAULT_PROFILE.phone,
        about: user.bio || DEFAULT_PROFILE.about,
        profileImage: user.profilePicture || DEFAULT_PROFILE.profileImage,
      });
    }
  }, [user]);

  const handleEditPress = (field: keyof UserProfile) => {
    setEditField(field);
    setEditValue(userProfile[field]);
    setEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    try {
      if (editField === 'name' || editField === 'about') {
        const payload: any = {};
        if (editField === 'name') payload.name = editValue;
        if (editField === 'about') payload.bio = editValue;
        await updateUserProfile(payload);
        setUserProfile(prev => ({ ...prev, [editField]: editValue }));
        setEditModalVisible(false);
        Alert.alert('Success', 'Profile updated successfully.');
      }
    } catch (error) {
      console.log('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => { },
        },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              // Clear all auth data
              await authApi.logout();
              dispatch(clearAuthData());
              await AsyncStorage.clear();
              navigation.reset({
                index: 0,
                routes: [{ name: 'Auth' }],
              });
            } catch (error) {
              console.error('Error during logout:', error);
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleProfilePictureSelect = async (imageUri: string) => {
    try {
      if (!imageUri) {
        // Handle remove photo
        await updateUserProfile({ profilePicture: '' });
        setUserProfile(prev => ({ ...prev, profileImage: DEFAULT_PROFILE.profileImage }));
        Alert.alert('Success', 'Profile picture removed.');
        return;
      }
      // Prepare file object for upload
      const file = {
        uri: imageUri,
        type: 'image/jpeg', // You may want to detect type dynamically
        name: 'profile.jpg', // You may want to use a better name
      };
      console.log(file,"file")
      const response = await uploadProfilePicture(file);
      const url = response.data.url;
      await updateUserProfile({ profilePicture: url });
      setUserProfile(prev => ({ ...prev, profileImage: url }));
      Alert.alert('Success', 'Profile picture updated.');
    } catch (error) {
      console.error('Error updating profile picture:', error);
      Alert.alert('Error', 'Failed to update profile picture. Please try again.');
    }
  };

  const ProfileItem = ({
    icon,
    title,
    value,
    field,
    showEdit = true
  }: {
    icon: string;
    title: string;
    value: string;
    field: keyof UserProfile;
    showEdit?: boolean;
  }) => (
    <TouchableOpacity
      style={styles.profileItem}
      onPress={() => showEdit && handleEditPress(field)}
      disabled={!showEdit}
      activeOpacity={0.7}
    >
      <View style={styles.profileItemIcon}>
        <MaterialIcons name={icon} size={24} color={theme.primary} />
      </View>
      <View style={styles.profileItemContent}>
        <Text style={styles.profileItemTitle}>{title}</Text>
        <Text style={styles.profileItemValue} numberOfLines={2}>{value}</Text>
      </View>
      {showEdit && (
        <TouchableOpacity style={styles.editIconContainer}>
          <MaterialIcons name="edit" size={24} color={theme.onPrimary} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );

  const SettingItem = ({ icon, title, onPress }: { icon: string; title: string; onPress?: () => void }) => (
    <TouchableOpacity style={styles.settingItem} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.settingIcon}>
        <MaterialIcons name={icon} size={24} color={theme.primary} />
      </View>
      <Text style={styles.settingText}>{title}</Text>
      <MaterialIcons name="chevron-right" size={24} color={theme.onSurfaceVariant} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <CustomHeader 
        screenName="Profile"
        showGreeting={true}
        rightActions="profile"
        onSettingsPress={() => Alert.alert('Settings', 'Settings functionality')}
        onMorePress={() => Alert.alert('More', 'More options')}
      />
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.profileSection}>
          <View style={styles.profileCard}>
            <TouchableOpacity 
              style={styles.profileImageContainer} 
              activeOpacity={0.8}
              onPress={() => setIsProfilePictureEditorVisible(true)}
            >
              <Image 
                source={{ uri: userProfile.profileImage }} 
                style={styles.profileImage}
              />
              <View style={styles.cameraIconContainer}>
                <MaterialIcons name="camera-alt" size={24} color={theme.onPrimary} />
              </View>
            </TouchableOpacity>
            <Text style={styles.profileName}>{userProfile.name}</Text>
            <Text style={styles.profileStatus}>Online</Text>
          </View>
        </View>

        {/* Profile Information */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>PERSONAL INFO</Text>
          <View style={styles.card}>
            <ProfileItem
              icon="person"
              title="Name"
              value={userProfile.name}
              field="name"
            />
            <View style={styles.divider} />
            <ProfileItem
              icon="chat"
              title="About"
              value={userProfile.about}
              field="about"
            />
            <View style={styles.divider} />
            <ProfileItem
              icon="email"
              title="Email"
              value={userProfile.email}
              field="email"
            />
            <View style={styles.divider} />
            <ProfileItem
              icon="phone"
              title="Phone"
              value={userProfile.phone}
              field="phone"
              showEdit={false}
            />
          </View>
        </View>

        {/* Settings Section */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>SETTINGS</Text>
          <View style={styles.card}>
            <SettingItem icon="security" title="Privacy & Security" />
            <View style={styles.divider} />
            <SettingItem icon="notifications" title="Notifications" />
            <View style={styles.divider} />
            <SettingItem icon="storage" title="Data & Storage" />
            <View style={styles.divider} />
            <SettingItem icon="palette" title="Theme" />
            <View style={styles.divider} />
            <SettingItem icon="help" title="Help & Support" />
          </View>
        </View>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>ACCOUNT</Text>
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.logoutItem}
              onPress={handleLogout}
              activeOpacity={0.7}
            >
              <View style={styles.logoutIcon}>
                <MaterialIcons name="logout" size={24} color={theme.error} />
              </View>
              <Text style={styles.logoutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Edit Modal */}
      <Modal
        visible={editModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={() => setEditModalVisible(false)}
                style={styles.modalButton}
              >
                <Text style={styles.modalCancel}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Edit {editField}</Text>
              <TouchableOpacity
                onPress={handleSaveEdit}
                style={styles.modalButton}
              >
                <Text style={styles.modalSave}>Save</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <TextInput
                style={[
                  styles.editInput,
                  editField === 'about' && styles.multilineInput
                ]}
                value={editValue}
                onChangeText={setEditValue}
                placeholder={`Enter ${editField}`}
                placeholderTextColor={PROFILE_COLORS.onSurfaceVariant}
                multiline={editField === 'about'}
                numberOfLines={editField === 'about' ? 3 : 1}
                autoFocus={true}
                maxLength={editField === 'about' ? 139 : undefined}
              />
              {editField === 'about' && (
                <Text style={styles.characterCount}>{editValue.length}/139</Text>
              )}
              {editField === 'name' && (
                <Text style={styles.helperText}>
                  This name will be visible to your contacts.
                </Text>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Profile Picture Editor Modal */}
      <ProfilePictureEditor
        isVisible={isProfilePictureEditorVisible}
        onClose={() => setIsProfilePictureEditorVisible(false)}
        currentImage={userProfile.profileImage}
        onImageSelected={handleProfilePictureSelect}
        userName={userProfile.name}
      />
    </View>
  );
};

export default ProfileScreen;