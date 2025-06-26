import React, { useMemo } from 'react';
import { Animated, Text, TouchableOpacity, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from '../../../utils/themeHelper';
import { formatLastSeen, getUserInitials } from '../chatHelperFunction';
import { createStyles } from '../ChactScreen.style';


interface UserDetails {
    name?: string;
    username?: string;
    profilePicture?: string | null;
    isOnline: boolean;
    lastSeen?: string | null;
}


interface ChatHeaderProps {
    navigation: {
        goBack: () => void;
    };
    userDetails: UserDetails;
    fadeAnim: Animated.Value,
    slideAnim: Animated.Value,
    setIsUserDetailsVisible: (visible: boolean) => void;
    setIsOptionsMenuVisible: (visible: boolean) => void;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
    navigation,
    userDetails,
    fadeAnim,
    slideAnim,
    setIsUserDetailsVisible,
    setIsOptionsMenuVisible,
}) => {
    console.log(userDetails.lastSeen,"userDetails.lastSeen",userDetails.isOnline)
    const theme = useTheme();
    const styles = useMemo(() => createStyles(theme), [theme]);

    return (
        <Animated.View
            style={[
                styles.header,
                {
                    opacity: fadeAnim,
                    transform: [{ translateY: slideAnim }]
                }
            ]}
        >
            <TouchableOpacity
                style={styles.backButton}
                onPress={() => navigation.goBack()}
            >
                <Icon name="arrow-back" size={24} color={theme.onSurface || '#000'} />
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.headerInfo}
                onPress={() => setIsUserDetailsVisible(true)}
            >
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                        {userDetails.profilePicture ? '' : getUserInitials(userDetails.name || userDetails.username || 'U')}
                    </Text>
                </View>
                <View style={styles.headerTextContainer}>
                    <Text style={styles.contactName}>
                        {userDetails.name || userDetails.username || 'Unknown User'}
                    </Text>
                    <Text style={styles.lastSeen}>
                        {userDetails.isOnline
                            ? 'online'
                            : (userDetails.lastSeen
                                ? formatLastSeen(userDetails.lastSeen || '')
                                : 'last seen recently')}
                    </Text>
                </View>
            </TouchableOpacity>

            <View style={styles.headerActions}>
                <TouchableOpacity style={styles.actionButton}>
                    <Icon name="call" size={24} color={theme.onSurface || '#000'} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton}>
                    <Icon name="videocam" size={24} color={theme.onSurface || '#000'} />
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => setIsOptionsMenuVisible(true)}
                >
                    <Icon name="more-vert" size={24} color={theme.onSurface || '#000'} />
                </TouchableOpacity>
            </View>
        </Animated.View>
    );
};

export default ChatHeader;
