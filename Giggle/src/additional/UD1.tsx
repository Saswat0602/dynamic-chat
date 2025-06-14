// import React, { useState } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   Image,
//   ScrollView,
//   Dimensions,
//   StatusBar,
//   Platform,
// } from 'react-native';
// import Modal from 'react-native-modal';
// import Icon from 'react-native-vector-icons/MaterialIcons';
// import { useTheme } from '../../../utils/themeHelper';

// interface UserDetailsModalProps {
//   isVisible: boolean;
//   onClose: () => void;
//   user: {
//     name: string;
//     avatar: string;
//     phone: string;
//     about: string;
//   };
// }

// const { width, height } = Dimensions.get('window');

// const UserDetailsModal: React.FC<UserDetailsModalProps> = ({
//   isVisible,
//   onClose,
//   user,
// }) => {
//   const theme = useTheme();
//   const [isProfileModalVisible, setIsProfileModalVisible] = useState(false);

//   const styles = StyleSheet.create({
//     modal: {
//       margin: 0,
//       justifyContent: 'flex-start',
//     },
//     container: {
//       flex: 1,
//       backgroundColor: theme.background,
//     },
//     header: {
//       flexDirection: 'row',
//       alignItems: 'center',
//       padding: 16,
//       paddingTop: Platform.OS === 'ios' ? 44 : StatusBar.currentHeight,
//       backgroundColor: theme.primary,
//       height: Platform.OS === 'ios' ? 88 : 72,
//     },
//     backButton: {
//       marginRight: 16,
//     },
//     headerTitle: {
//       fontSize: 18,
//       fontWeight: '600',
//       color: theme.onPrimary,
//     },
//     content: {
//       flex: 1,
//     },
//     profileSection: {
//       alignItems: 'center',
//       padding: 24,
//       borderBottomWidth: 1,
//       borderBottomColor: theme.outline,
//     },
//     avatarContainer: {
//       width: 120,
//       height: 120,
//       borderRadius: 60,
//       overflow: 'hidden',
//       marginBottom: 16,
//     },
//     avatar: {
//       width: '100%',
//       height: '100%',
//     },
//     name: {
//       fontSize: 24,
//       fontWeight: '600',
//       color: theme.onSurface,
//       marginBottom: 8,
//     },
//     about: {
//       fontSize: 16,
//       color: theme.onSurfaceVariant,
//       textAlign: 'center',
//     },
//     infoSection: {
//       padding: 16,
//     },
//     infoItem: {
//       flexDirection: 'row',
//       alignItems: 'center',
//       paddingVertical: 12,
//       borderBottomWidth: 1,
//       borderBottomColor: theme.outline,
//     },
//     infoIcon: {
//       marginRight: 16,
//     },
//     infoText: {
//       fontSize: 16,
//       color: theme.onSurface,
//     },
//     actionItem: {
//       flexDirection: 'row',
//       alignItems: 'center',
//       paddingVertical: 12,
//       borderBottomWidth: 1,
//       borderBottomColor: theme.outline,
//     },
//     actionIcon: {
//       marginRight: 16,
//     },
//     actionText: {
//       fontSize: 16,
//       color: theme.onSurface,
//     },
//     sectionTitle: {
//       fontSize: 14,
//       color: theme.primary,
//       fontWeight: '600',
//       marginTop: 16,
//       marginBottom: 8,
//       marginLeft: 16,
//     },
//     profileModal: {
//       margin: 0,
//       justifyContent: 'center',
//       alignItems: 'center',
//     },
//     profileModalContent: {
//       width: width,
//       height: height,
//       backgroundColor: 'black',
//       justifyContent: 'center',
//       alignItems: 'center',
//     },
//     profileModalImage: {
//       width: '100%',
//       height: '100%',
//       resizeMode: 'contain',
//     },
//     profileModalHeader: {
//       position: 'absolute',
//       top: 0,
//       left: 0,
//       right: 0,
//       flexDirection: 'row',
//       justifyContent: 'space-between',
//       alignItems: 'center',
//       padding: 16,
//       paddingTop: Platform.OS === 'ios' ? 44 : StatusBar.currentHeight,
//       backgroundColor: 'rgba(0, 0, 0, 0.5)',
//     },
//     profileModalClose: {
//       padding: 8,
//     },
//     downloadButton: {
//       position: 'absolute',
//       bottom: 40,
//       backgroundColor: 'rgba(0, 0, 0, 0.6)',
//       paddingHorizontal: 20,
//       paddingVertical: 10,
//       borderRadius: 20,
//       flexDirection: 'row',
//       alignItems: 'center',
//     },
//     downloadText: {
//       color: 'white',
//       marginLeft: 8,
//       fontSize: 16,
//     },
//   });

//   return (
//     <>
//       <Modal
//         isVisible={isVisible}
//         onBackdropPress={onClose}
//         onBackButtonPress={onClose}
//         style={styles.modal}
//         animationIn="fadeIn"
//         animationOut="fadeOut"
//         backdropTransitionInTiming={0}
//         backdropTransitionOutTiming={0}
//         useNativeDriver
//       >
//         <View style={styles.container}>
//           <View style={styles.header}>
//             <TouchableOpacity onPress={onClose} style={styles.backButton}>
//               <Icon name="arrow-back" size={24} color={theme.onPrimary} />
//             </TouchableOpacity>
//             <Text style={styles.headerTitle}>Contact Info</Text>
//           </View>

//           <ScrollView style={styles.content}>
//             <View style={styles.profileSection}>
//               <TouchableOpacity
//                 style={styles.avatarContainer}
//                 onPress={() => setIsProfileModalVisible(true)}
//               >
//                 <Image
//                   source={{ uri: user.avatar }}
//                   style={styles.avatar}
//                 />
//               </TouchableOpacity>
//               <Text style={styles.name}>{user.name}</Text>
//               <Text style={styles.about}>{user.about}</Text>
//             </View>

//             <View style={styles.infoSection}>
//               <View style={styles.infoItem}>
//                 <Icon
//                   name="phone"
//                   size={24}
//                   color={theme.primary}
//                   style={styles.infoIcon}
//                 />
//                 <Text style={styles.infoText}>{user.phone}</Text>
//               </View>
//             </View>

//             <Text style={styles.sectionTitle}>Media, links, and docs</Text>
//             <View style={styles.infoSection}>
//               <TouchableOpacity style={styles.actionItem}>
//                 <Icon
//                   name="photo"
//                   size={24}
//                   color={theme.primary}
//                   style={styles.actionIcon}
//                 />
//                 <Text style={styles.actionText}>Media</Text>
//               </TouchableOpacity>
//             </View>

//             <Text style={styles.sectionTitle}>Chat settings</Text>
//             <View style={styles.infoSection}>
//               <TouchableOpacity style={styles.actionItem}>
//                 <Icon
//                   name="notifications"
//                   size={24}
//                   color={theme.primary}
//                   style={styles.actionIcon}
//                 />
//                 <Text style={styles.actionText}>Mute notifications</Text>
//               </TouchableOpacity>
//               <TouchableOpacity style={styles.actionItem}>
//                 <Icon
//                   name="star"
//                   size={24}
//                   color={theme.primary}
//                   style={styles.actionIcon}
//                 />
//                 <Text style={styles.actionText}>Add to favorites</Text>
//               </TouchableOpacity>
//             </View>

//             <Text style={styles.sectionTitle}>More actions</Text>
//             <View style={styles.infoSection}>
//               <TouchableOpacity style={styles.actionItem}>
//                 <Icon
//                   name="phone"
//                   size={24}
//                   color={theme.primary}
//                   style={styles.actionIcon}
//                 />
//                 <Text style={styles.actionText}>Voice call</Text>
//               </TouchableOpacity>
//               <TouchableOpacity style={styles.actionItem}>
//                 <Icon
//                   name="videocam"
//                   size={24}
//                   color={theme.primary}
//                   style={styles.actionIcon}
//                 />
//                 <Text style={styles.actionText}>Video call</Text>
//               </TouchableOpacity>
//               <TouchableOpacity style={styles.actionItem}>
//                 <Icon
//                   name="block"
//                   size={24}
//                   color={theme.error}
//                   style={styles.actionIcon}
//                 />
//                 <Text style={[styles.actionText, { color: theme.error }]}>Block</Text>
//               </TouchableOpacity>
//             </View>
//           </ScrollView>
//         </View>
//       </Modal>

//       <Modal
//         isVisible={isProfileModalVisible}
//         onBackdropPress={() => setIsProfileModalVisible(false)}
//         onBackButtonPress={() => setIsProfileModalVisible(false)}
//         style={styles.profileModal}
//         animationIn="fadeIn"
//         animationOut="fadeOut"
//         backdropTransitionInTiming={0}
//         backdropTransitionOutTiming={0}
//         useNativeDriver
//       >
//         <View style={styles.profileModalContent}>
//           <View style={styles.profileModalHeader}>
//             <TouchableOpacity
//               style={styles.profileModalClose}
//               onPress={() => setIsProfileModalVisible(false)}
//             >
//               <Icon name="close" size={24} color="white" />
//             </TouchableOpacity>
//           </View>
//           <Image
//             source={{ uri: user.avatar }}
//             style={styles.profileModalImage}
//           />
//           <TouchableOpacity
//             style={styles.downloadButton}
//             onPress={() => {
//               // Download logic will be added later
//               console.log('Download pressed');
//             }}
//           >
//             <Icon name="download" size={24} color="white" />
//             <Text style={styles.downloadText}>Download</Text>
//           </TouchableOpacity>
//         </View>
//       </Modal>
//     </>
//   );
// };

// export default UserDetailsModal; 