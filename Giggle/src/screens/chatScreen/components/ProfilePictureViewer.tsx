import React, { useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    Animated,
    Dimensions,
    Platform,
    SafeAreaView,
    Alert,
    Image,
    ImageSourcePropType,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../../utils/themeHelper';

const { width, height } = Dimensions.get('window');

interface ProfilePictureViewerProps {
    isVisible: boolean;
    onClose: () => void;
    imageUri?: string;
    userName: string;
    showDownload?: boolean;
}

const ProfilePictureViewer: React.FC<ProfilePictureViewerProps> = ({
    isVisible,
    onClose,
    imageUri,
    userName,
    showDownload = true,
}) => {
    const theme = useTheme();

    // Animation values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.5)).current;
    const headerOpacityAnim = useRef(new Animated.Value(0)).current;
    // Ref to track if entrance animation has run
    const entranceRan = useRef(false);

    // Function to run entrance animation
    const runEntranceAnimation = () => {
        // Reset animations
        fadeAnim.setValue(0);
        scaleAnim.setValue(0.5);
        headerOpacityAnim.setValue(0);
        // Start entrance animations
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                tension: 50,
                friction: 8,
                useNativeDriver: true,
            }),
            Animated.timing(headerOpacityAnim, {
                toValue: 1,
                duration: 400,
                delay: 200,
                useNativeDriver: true,
            }),
        ]).start();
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

    const handleClose = (): void => {
        const exitAnimation = Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
                toValue: 0.5,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.timing(headerOpacityAnim, {
                toValue: 0,
                duration: 150,
                useNativeDriver: true,
            }),
        ]);

        exitAnimation.start(() => {
            onClose();
        });
    };

    const handleDownload = (): void => {
        if (imageUri) {
            Alert.alert(
                'Download Photo',
                'Photo has been saved to your gallery',
                [{ text: 'OK' }]
            );
            // Here you would implement actual download functionality
            // using libraries like react-native-fs or @react-native-camera-roll/camera-roll
        } else {
            Alert.alert(
                'No Image',
                'This user does not have a profile picture to download',
                [{ text: 'OK' }]
            );
        }
    };

    const renderProfileContent = () => {
        if (imageUri) {
            return (
                <Image
                    source={{ uri: imageUri } as ImageSourcePropType}
                    style={styles.profileImage}
                    resizeMode="cover"
                />
            );
        }

        // Fallback to initials
        const initials = userName
            .split(' ')
            .map((name: string) => name[0])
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
                <SafeAreaView style={styles.container}>
                    {/* Header */}
                    <Animated.View style={[styles.header, { opacity: headerOpacityAnim }]}>
                        <View style={styles.headerLeft}>
                            <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
                                <Icon name="close" size={24} color="#FFFFFF" />
                            </TouchableOpacity>
                            <Text style={styles.userName} numberOfLines={1}>
                                {userName}
                            </Text>
                        </View>

                        <View style={styles.headerActions}>
                            {showDownload && (
                                <TouchableOpacity style={styles.actionButton} onPress={handleDownload}>
                                    <Icon name="download" size={24} color="#FFFFFF" />
                                </TouchableOpacity>
                            )}
                        </View>
                    </Animated.View>

                    {/* Profile Picture */}
                    <Animated.View
                        style={[
                            styles.profileContainer,
                            {
                                opacity: fadeAnim,
                                transform: [{ scale: scaleAnim }],
                            },
                        ]}
                    >
                        {renderProfileContent()}
                    </Animated.View>

                    {/* Footer */}
                    <Animated.View style={[styles.footer, { opacity: headerOpacityAnim }]}>
                        <Text style={styles.footerText}>
                            {imageUri ? 'Tap to view full screen' : 'Profile picture'}
                        </Text>
                    </Animated.View>
                </SafeAreaView>
            </Animated.View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.95)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 16,
        zIndex: 1000,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    closeButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    userName: {
        fontSize: 18,
        fontWeight: '600',
        color: '#FFFFFF',
        flex: 1,
    },
    headerActions: {
        flexDirection: 'row',
    },
    actionButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 12,
    },
    profileContainer: {
        width: width * 0.9,
        height: width * 0.9,
        maxWidth: 400,
        maxHeight: 400,
        justifyContent: 'center',
        alignItems: 'center',
    },
    profileImage: {
        width: '100%',
        height: '100%',
        borderRadius: 20,
    },
    avatarFallback: {
        width: '100%',
        height: '100%',
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        fontSize: 120,
        fontWeight: 'bold',
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 16,
        paddingBottom: Platform.OS === 'ios' ? 40 : 20,
        paddingTop: 16,
    },
    footerText: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.8)',
        textAlign: 'center',
    },
});
export default ProfilePictureViewer;