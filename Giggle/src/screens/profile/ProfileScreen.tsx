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
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/Appnavigator';
import { styles } from './ProffileScreen.style';
import { PROFILE_COLORS } from '../../utils/themeHelper';



type ProfileScreenNavigationProp = StackNavigationProp<RootStackParamList, 'dashboard'>;

interface UserProfile {
  name: string;
  email: string;
  phone: string;
  about: string;
  profileImage: string;
}

const ProfileScreen = () => {
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: 'John Doe',
    email: 'john.doe@example.com',
    phone: '+1 234 567 8900',
    about: 'Hey there! I am using this app.',
    profileImage: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400',
  });

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editField, setEditField] = useState<keyof UserProfile>('name');
  const [editValue, setEditValue] = useState('');

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      const savedProfile = await AsyncStorage.getItem('userProfile');
      if (savedProfile) {
        setUserProfile(JSON.parse(savedProfile));
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const saveUserProfile = async (profile: UserProfile) => {
    try {
      await AsyncStorage.setItem('userProfile', JSON.stringify(profile));
      setUserProfile(profile);
    } catch (error) {
      console.error('Error saving profile:', error);
    }
  };

  const handleEditPress = (field: keyof UserProfile) => {
    setEditField(field);
    setEditValue(userProfile[field]);
    setEditModalVisible(true);
  };

  const handleSaveEdit = () => {
    const updatedProfile = { ...userProfile, [editField]: editValue };
    saveUserProfile(updatedProfile);
    setEditModalVisible(false);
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
              await AsyncStorage.removeItem('userToken');
              navigation.dispatch(
                CommonActions.reset({
                  index: 0,
                  routes: [{ name: 'Auth' }],
                })
              );
            } catch (error) {
              console.error('Error logging out:', error);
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
        <Text style={styles.iconText}>{icon}</Text>
      </View>
      <View style={styles.profileItemContent}>
        <Text style={styles.profileItemTitle}>{title}</Text>
        <Text style={styles.profileItemValue} numberOfLines={2}>{value}</Text>
      </View>
      {showEdit && (
        <TouchableOpacity style={styles.editIconContainer}>
          <Text style={styles.editIcon}>✏️</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );

  const SettingItem = ({ icon, title, onPress }: { icon: string; title: string; onPress?: () => void }) => (
    <TouchableOpacity style={styles.settingItem} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.settingIcon}>
        <Text style={styles.iconText}>{icon}</Text>
      </View>
      <Text style={styles.settingText}>{title}</Text>
      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.profileSection}>
          <View style={styles.profileCard}>
            <TouchableOpacity style={styles.profileImageContainer} activeOpacity={0.8}>
              <Image source={{ uri: userProfile.profileImage }} style={styles.profileImage} />
              <View style={styles.cameraIconContainer}>
                <Text style={styles.cameraIcon}>📷</Text>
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
              icon="👤"
              title="Name"
              value={userProfile.name}
              field="name"
            />
            <View style={styles.divider} />
            <ProfileItem
              icon="💬"
              title="About"
              value={userProfile.about}
              field="about"
            />
            <View style={styles.divider} />
            <ProfileItem
              icon="📧"
              title="Email"
              value={userProfile.email}
              field="email"
            />
            <View style={styles.divider} />
            <ProfileItem
              icon="📱"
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
            <SettingItem icon="🔒" title="Privacy & Security" />
            <View style={styles.divider} />
            <SettingItem icon="🔔" title="Notifications" />
            <View style={styles.divider} />
            <SettingItem icon="💾" title="Data & Storage" />
            <View style={styles.divider} />
            <SettingItem icon="🎨" title="Theme" />
            <View style={styles.divider} />
            <SettingItem icon="ℹ️" title="Help & Support" />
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
                <Text style={styles.iconText}>🚪</Text>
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
    </View>
  );
};



export default ProfileScreen;