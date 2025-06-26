import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Animated,
  Dimensions,
  ScrollView,
  Image,
  StatusBar,
  Platform,
  SafeAreaView,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../../utils/themeHelper';

const { width, height } = Dimensions.get('window');
// const HEADER_HEIGHT = 280;
const HEADER_HEIGHT = 280;

interface User {
  name: string;
  avatar?: string;
  phoneNumber: string;
  bio?: string;
  username?: string;
  lastSeen?: string;
  isOnline?: boolean;
  statusMessage?: string;
}

interface UserDetailsModalProps {
  isVisible: boolean;
  onClose: () => void;
  user: User;
}

type TabType = 'Media' | 'Links' | 'Docs';

interface MediaItem {
  id: string;
  type: 'image' | 'video' | 'document';
  uri?: string;
  thumbnail?: string;
}

const UserDetailsModal = ({ isVisible, onClose, user }:any) => {
  const theme = useTheme();
  const [selectedTab, setSelectedTab] = useState('Media');
  
  // Animation values
  const slideAnim = useRef(new Animated.Value(height)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const headerScaleAnim = useRef(new Animated.Value(0.8)).current;
  const avatarScaleAnim = useRef(new Animated.Value(0)).current;
  const contentOpacityAnim = useRef(new Animated.Value(0)).current;

  // Tab animations
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;
  // Ref to track if entrance animation has run
  const entranceRan = useRef(false);

  // Function to run entrance animation
  const runEntranceAnimation = () => {
    // Reset animations
    slideAnim.setValue(height);
    fadeAnim.setValue(0);
    headerScaleAnim.setValue(0.8);
    avatarScaleAnim.setValue(0);
    contentOpacityAnim.setValue(0);
    // Start entrance animations
    const entranceAnimation = Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(headerScaleAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]);
    entranceAnimation.start(() => {
      // Sequential animations after entrance
      Animated.sequence([
        Animated.timing(avatarScaleAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(contentOpacityAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    });
    entranceRan.current = true;
  };

  // Run entrance animation if modal is visible and hasn't run yet
  if (isVisible && !entranceRan.current) {
    runEntranceAnimation();
  }
  // Reset flag when modal is hidden
  if (!isVisible && entranceRan.current) {
    entranceRan.current = false;
  }

  const handleClose = () => {
    const exitAnimation = Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: height,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]);

    exitAnimation.start(() => {
      onClose();
    });
  };

  const handleTabPress = (tab:any, index:number) => {
    setSelectedTab(tab);
    Animated.timing(tabIndicatorAnim, {
      toValue: index * (width / 3),
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const handleCall = () => {
    Alert.alert('Voice Call', `Calling ${user.name}...`);
  };

  const handleVideoCall = () => {
    Alert.alert('Video Call', `Video calling ${user.name}...`);
  };

  const handleMute = () => {
    Alert.alert('Mute Notifications', `Notifications muted for ${user.name}`);
  };

  const handleBlock = () => {
    Alert.alert(
      'Block Contact',
      `Are you sure you want to block ${user.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Block', style: 'destructive', onPress: () => console.log('Blocked') },
      ]
    );
  };

  // Format last seen date
  const formatLastSeen = (lastSeen: string) => {
    if (!lastSeen) return 'Recently';
    
    const date = new Date(lastSeen);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Recently';
    if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString();
  };

  // Get user initials for avatar
  const getUserInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map((n: any) => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const renderTabContent = () => {
    switch (selectedTab) {
      case 'Media':
        return (
          <View style={styles.tabContent}>
            <View style={styles.mediaGrid}>
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <View key={item} style={[styles.mediaItem, { backgroundColor: theme.surfaceVariant }]}>
                  <Icon name="image" size={24} color={theme.onSurfaceVariant} />
                </View>
              ))}
            </View>
          </View>
        );
      case 'Links':
        return (
          <View style={styles.tabContent}>
            <View style={styles.emptyState}>
              <Icon name="link" size={48} color={theme.onSurfaceVariant} />
              <Text style={[styles.emptyText, { color: theme.onSurfaceVariant }]}>
                No links shared yet
              </Text>
            </View>
          </View>
        );
      case 'Docs':
        return (
          <View style={styles.tabContent}>
            <View style={styles.emptyState}>
              <Icon name="description" size={48} color={theme.onSurfaceVariant} />
              <Text style={[styles.emptyText, { color: theme.onSurfaceVariant }]}>
                No documents shared yet
              </Text>
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  const styles = StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContainer: {
      flex: 1,
      backgroundColor: theme.background,
    },
    header: {
      height: HEADER_HEIGHT,
      backgroundColor: theme.primary,
      position: 'relative',
      overflow: 'hidden',
    },
    headerGradient: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      opacity: 0.1,
    },
    headerTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: Platform.OS === 'ios' ? 50 : StatusBar.currentHeight && StatusBar.currentHeight + 10,
      paddingBottom: 16,
    },
    closeButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    headerActions: {
      flexDirection: 'row',
    },
    actionButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      justifyContent: 'center',
      alignItems: 'center',
      marginLeft: 12,
    },
    profileSection: {
      alignItems: 'center',
      flex: 1,
      justifyContent: 'center',
      paddingBottom: 20,
    },
    avatarContainer: {
      position: 'relative',
      marginBottom: 16,
    },
    avatar: {
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: theme.secondary,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 4,
      borderColor: 'rgba(255, 255, 255, 0.3)',
      elevation: 8,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
    },
    avatarText: {
      fontSize: 48,
      fontWeight: 'bold',
      color: theme.onPrimary,
    },
    cameraIcon: {
      position: 'absolute',
      bottom: 8,
      right: 8,
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: theme.secondary,
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 4,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
    },
    userName: {
      fontSize: 28,
      fontWeight: 'bold',
      color: theme.onPrimary,
      textAlign: 'center',
      marginBottom: 4,
    },
    userPhone: {
      fontSize: 16,
      color: 'rgba(255, 255, 255, 0.8)',
      textAlign: 'center',
    },
    content: {
      flex: 1,
      backgroundColor: theme.background,
    },
    actionsSection: {
      backgroundColor: theme.surface,
      paddingVertical: 20,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.outline,
      elevation: 2,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
    },
    actionsRow: {
      flexDirection: 'row',
      justifyContent: 'space-around',
    },
    actionItem: {
      alignItems: 'center',
      flex: 1,
    },
    actionIconContainer: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: theme.primaryContainer,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 8,
      elevation: 2,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
    },
    actionLabel: {
      fontSize: 14,
      color: theme.onSurface,
      fontWeight: '500',
    },
    infoSection: {
      backgroundColor: theme.surface,
      margin: 16,
      borderRadius: 12,
      padding: 16,
      elevation: 2,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
    },
    infoItem: {
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.outline,
    },
    infoItemLast: {
      borderBottomWidth: 0,
    },
    infoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    infoLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    infoIcon: {
      marginRight: 16,
      width: 24,
      height: 24,
      justifyContent: 'center',
      alignItems: 'center',
    },
    infoTextContainer: {
      flex: 1,
    },
    infoLabel: {
      fontSize: 16,
      color: theme.onSurface,
      fontWeight: '500',
    },
    infoValue: {
      fontSize: 14,
      color: theme.onSurfaceVariant,
      marginTop: 2,
    },
    chevronIcon: {
      opacity: 0.6,
    },
    tabsContainer: {
      backgroundColor: theme.surface,
      borderBottomWidth: 1,
      borderBottomColor: theme.outline,
    },
    tabsRow: {
      flexDirection: 'row',
      position: 'relative',
    },
    tab: {
      flex: 1,
      paddingVertical: 16,
      alignItems: 'center',
    },
    tabText: {
      fontSize: 16,
      fontWeight: '500',
      color: theme.onSurfaceVariant,
    },
    activeTabText: {
      color: theme.primary,
    },
    tabIndicator: {
      position: 'absolute',
      bottom: 0,
      height: 3,
      width: width / 3,
      backgroundColor: theme.primary,
      borderRadius: 2,
    },
    tabContent: {
      flex: 1,
      backgroundColor: theme.background,
    },
    mediaGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      padding: 8,
    },
    mediaItem: {
      width: (width - 48) / 3,
      height: (width - 48) / 3,
      margin: 4,
      borderRadius: 8,
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 1,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: 60,
    },
    emptyText: {
      fontSize: 16,
      marginTop: 16,
      textAlign: 'center',
    },
    dangerSection: {
      backgroundColor: theme.surface,
      margin: 16,
      borderRadius: 12,
      overflow: 'hidden',
      elevation: 2,
      shadowColor: theme.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
    },
    dangerItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 16,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.outline,
    },
    dangerItemLast: {
      borderBottomWidth: 0,
    },
    dangerIcon: {
      marginRight: 16,
      width: 24,
      height: 24,
      justifyContent: 'center',
      alignItems: 'center',
    },
    dangerText: {
      fontSize: 16,
      color: theme.error,
      fontWeight: '500',
    },
  });

  if (!isVisible) return null;

  return (
    <Modal
      visible={isVisible}
      animationType="none"
      transparent={true}
      statusBarTranslucent={true}
      onRequestClose={handleClose}
    >
      <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
        <Animated.View
          style={[
            styles.modalContainer,
            {
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <StatusBar backgroundColor="transparent" translucent barStyle="light-content" />
          
          {/* Header with Profile */}
          <Animated.View
            style={[
              styles.header,
              {
                transform: [{ scale: headerScaleAnim }],
              },
            ]}
          >
            <View style={styles.headerTop}>
              <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
                <Icon name="arrow-back" size={24} color={theme.onPrimary} />
              </TouchableOpacity>
              
              <View style={styles.headerActions}>
                <TouchableOpacity style={styles.actionButton}>
                  <Icon name="more-vert" size={24} color={theme.onPrimary} />
                </TouchableOpacity>
              </View>
            </View>
            
            <Animated.View
              style={[
                styles.profileSection,
                {
                  transform: [{ scale: avatarScaleAnim }],
                },
              ]}
            >
              <View style={styles.avatarContainer}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {getUserInitials(user.name)}
                  </Text>
                </View>
              </View>
              
              <Text style={styles.userName}>{user.name}</Text>
              <Text style={styles.userPhone}>+91 {user.phoneNumber}</Text>
            </Animated.View>
          </Animated.View>

          {/* Content */}
          <Animated.View style={[styles.content, { opacity: contentOpacityAnim }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Action Buttons */}
              <View style={styles.actionsSection}>
                <View style={styles.actionsRow}>
                  <TouchableOpacity style={styles.actionItem} onPress={handleCall}>
                    <View style={styles.actionIconContainer}>
                      <Icon name="call" size={24} color={theme.primary} />
                    </View>
                    <Text style={styles.actionLabel}>Audio</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={styles.actionItem} onPress={handleVideoCall}>
                    <View style={styles.actionIconContainer}>
                      <Icon name="videocam" size={24} color={theme.primary} />
                    </View>
                    <Text style={styles.actionLabel}>Video</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={styles.actionItem}>
                    <View style={styles.actionIconContainer}>
                      <Icon name="search" size={24} color={theme.primary} />
                    </View>
                    <Text style={styles.actionLabel}>Search</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Info Section */}
              <View style={styles.infoSection}>
                <TouchableOpacity style={styles.infoItem}>
                  <View style={styles.infoRow}>
                    <View style={styles.infoLeft}>
                      <View style={styles.infoIcon}>
                        <Icon name="info" size={20} color={theme.primary} />
                      </View>
                      <View style={styles.infoTextContainer}>
                        <Text style={styles.infoLabel}>About</Text>
                        <Text style={styles.infoValue}>{user.bio || 'No bio available'}</Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.infoItem}>
                  <View style={styles.infoRow}>
                    <View style={styles.infoLeft}>
                      <View style={styles.infoIcon}>
                        <Icon name="alternate-email" size={20} color={theme.primary} />
                      </View>
                      <Text style={styles.infoLabel}>Username</Text>
                    </View>
                    <Text style={styles.infoValue}>{user.username || 'No username'}</Text>
                  </View>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.infoItem}>
                  <View style={styles.infoRow}>
                    <View style={styles.infoLeft}>
                      <View style={styles.infoIcon}>
                        <Icon name="schedule" size={20} color={theme.primary} />
                      </View>
                      <Text style={styles.infoLabel}>Last seen</Text>
                    </View>
                    <Text style={styles.infoValue}>
                      {user.isOnline ? 'Online' : formatLastSeen(user.lastSeen || '')}
                    </Text>
                  </View>
                </TouchableOpacity>
                
                <TouchableOpacity style={[styles.infoItem, styles.infoItemLast]}>
                  <View style={styles.infoRow}>
                    <View style={styles.infoLeft}>
                      <View style={styles.infoIcon}>
                        <Icon name="notifications" size={20} color={theme.primary} />
                      </View>
                      <Text style={styles.infoLabel}>Mute notifications</Text>
                    </View>
                    <Icon name="chevron-right" size={20} color={theme.onSurfaceVariant} style={styles.chevronIcon} />
                  </View>
                </TouchableOpacity>
              </View>

              {/* Media Tabs */}
              <View style={styles.tabsContainer}>
                <View style={styles.tabsRow}>
                  {['Media', 'Links', 'Docs'].map((tab, index) => (
                    <TouchableOpacity
                      key={tab}
                      style={styles.tab}
                      onPress={() => handleTabPress(tab, index)}
                    >
                      <Text
                        style={[
                          styles.tabText,
                          selectedTab === tab && styles.activeTabText,
                        ]}
                      >
                        {tab}
                      </Text>
                    </TouchableOpacity>
                  ))}
                  <Animated.View
                    style={[
                      styles.tabIndicator,
                      {
                        transform: [{ translateX: tabIndicatorAnim }],
                      },
                    ]}
                  />
                </View>
              </View>

              {/* Tab Content */}
              {renderTabContent()}

              {/* Danger Zone */}
              <View style={styles.dangerSection}>
                <TouchableOpacity style={styles.dangerItem} onPress={handleBlock}>
                  <View style={styles.dangerIcon}>
                    <Icon name="block" size={20} color={theme.error} />
                  </View>
                  <Text style={styles.dangerText}>Block {user.name}</Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={[styles.dangerItem, styles.dangerItemLast]}>
                  <View style={styles.dangerIcon}>
                    <Icon name="report" size={20} color={theme.error} />
                  </View>
                  <Text style={styles.dangerText}>Report contact</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

export default UserDetailsModal;