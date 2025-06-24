import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/Appnavigator';
import { useProfileStyles } from './ProffileScreen.style';
import CustomHeader from '../../components/common/CustomHeader';
import { useSelector, useDispatch } from 'react-redux';
import { authApi } from '../../api/authApi';
import { clearAuthData } from '../../redux/slices/authSlice';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../utils/themeHelper';
import { updateUserProfile, uploadProfilePicture } from '../../api/userDataUpdate';
import ProfileDataUpdate from './components/ProfileDataUpdate';
import ProfilePictureEditor from './components/ProfilePictureEditor';
import ProfileSkeleton from '../../components/loaders/ProfileSkeleton';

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
  const dispatch = useDispatch();
  const theme = useTheme();

  // Get user data from Redux store
  const user = useSelector((state: any) => state.auth.user);
  console.log(user, "user====")
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: user?.name || DEFAULT_PROFILE.name,
    email: user?.email || DEFAULT_PROFILE.email,
    phone: user?.phoneNumber || DEFAULT_PROFILE.phone,
    about: user?.bio || DEFAULT_PROFILE.about,
    profileImage: user?.profilePicture || DEFAULT_PROFILE.profileImage,
  });

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editField, setEditField] = useState<'name' | 'about'>('name');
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
    if (field === 'name' || field === 'about') {
      setEditField(field);
      setEditValue(userProfile[field]);
      setEditModalVisible(true);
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
      {showEdit && (field === 'name' || field === 'about') && (
        <TouchableOpacity style={styles.editIconContainer} onPress={() => handleEditPress(field)}>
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

  if (!user) {
    return <ProfileSkeleton />;
  }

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
              showEdit={false}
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

      <ProfileDataUpdate
        isVisible={editModalVisible}
        field={editField}
        value={editValue}
        onClose={() => {
          setEditModalVisible(false);
          if (user) {
            setUserProfile({
              name: user.name || DEFAULT_PROFILE.name,
              email: user.email || DEFAULT_PROFILE.email,
              phone: user.phoneNumber || DEFAULT_PROFILE.phone,
              about: user.bio || DEFAULT_PROFILE.about,
              profileImage: user.profilePicture || DEFAULT_PROFILE.profileImage,
            });
          }
        }}
      />

      <ProfilePictureEditor
        isVisible={isProfilePictureEditorVisible}
        onClose={() => setIsProfilePictureEditorVisible(false)}
        currentImage={userProfile.profileImage}
        onImageUpdated={(url) => {
          setUserProfile(prev => ({ ...prev, profileImage: url || DEFAULT_PROFILE.profileImage }));
        }}
        userName={userProfile.name}
      />
    </View>
  );
};

export default ProfileScreen;