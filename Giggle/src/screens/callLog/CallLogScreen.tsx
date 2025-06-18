import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Animated,
  Dimensions,
  TextInput,
  Alert,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useTheme } from '../../utils/themeHelper';
import CustomHeader from '../../components/common/CustomHeader';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { callLogStyles } from './CallLogScreen.style';

const { width } = Dimensions.get('window');

interface CallLogItem {
  id: string;
  name: string;
  time: string;
  date: string;
  avatar: string;
  callType: 'incoming' | 'outgoing' | 'missed';
  callDuration?: string;
  isVideo: boolean;
  isGroup: boolean;
}

const CallLogScreen = () => {
  const theme = useTheme();
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'all' | 'missed'>('all');
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  const [callLogs] = useState<CallLogItem[]>([
    {
      id: '1',
      name: 'Sarah Wilson',
      time: '2:30 PM',
      date: 'Today',
      avatar: 'SW',
      callType: 'outgoing',
      callDuration: '5:23',
      isVideo: true,
      isGroup: false,
    },
    {
      id: '2',
      name: 'John Doe',
      time: '1:45 PM',
      date: 'Today',
      avatar: 'JD',
      callType: 'missed',
      isVideo: false,
      isGroup: false,
    },
    {
      id: '3',
      name: 'Family Group',
      time: '12:20 PM',
      date: 'Today',
      avatar: 'FG',
      callType: 'incoming',
      callDuration: '12:45',
      isVideo: true,
      isGroup: true,
    },
    {
      id: '4',
      name: 'Alex Johnson',
      time: '11:30 AM',
      date: 'Today',
      avatar: 'AJ',
      callType: 'outgoing',
      callDuration: '3:15',
      isVideo: false,
      isGroup: false,
    },
    {
      id: '5',
      name: 'Work Team',
      time: 'Yesterday',
      date: 'Yesterday',
      avatar: 'WT',
      callType: 'incoming',
      callDuration: '8:30',
      isVideo: true,
      isGroup: true,
    },
        {
      id: '6',
      name: 'babu soumya',
      time: 'Yesterday',
      date: 'Yesterday',
      avatar: 'WT',
      callType: 'incoming',
      callDuration: '8:30',
      isVideo: true,
      isGroup: true,
    },
        {
      id: '7',
      name: 'Work frnd',
      time: 'Yesterday',
      date: 'Yesterday',
      avatar: 'WT',
      callType: 'incoming',
      callDuration: '4:30',
      isVideo: true,
      isGroup: false,
    },
  ]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const getCallTypeIcon = (type: CallLogItem['callType'], isVideo: boolean) => {
    if (isVideo) {
      return type === 'incoming' ? 'videocam' : type === 'outgoing' ? 'videocam' : 'videocam';
    }
    return type === 'incoming' ? 'call-received' : type === 'outgoing' ? 'call-made' : 'call-missed';
  };

  const getCallTypeColor = (type: CallLogItem['callType']) => {
    switch (type) {
      case 'missed':
        return theme.error;
      case 'outgoing':
        return theme.success;
      case 'incoming':
        return theme.primary;
      default:
        return theme.onSurfaceVariant;
    }
  };

  const filteredCallLogs = callLogs.filter(log =>
    log.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const CallLogItem = ({ item, index }: { item: CallLogItem; index: number }) => {
    const itemAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      Animated.timing(itemAnim, {
        toValue: 1,
        duration: 300,
        delay: index * 100,
        useNativeDriver: true,
      }).start();
    }, []);

    return (
      <Animated.View
        style={[
          callLogStyles.callItem,
          { opacity: itemAnim },
          { backgroundColor: theme.surface }
        ]}
      >
        <TouchableOpacity
          style={callLogStyles.callContent}
          activeOpacity={0.7}
        >
          <View style={callLogStyles.avatarContainer}>
            <View
              style={[
                callLogStyles.avatar,
                { backgroundColor: theme.primary }
              ]}
            >
              <Text style={callLogStyles.avatarText}>{item.avatar}</Text>
            </View>
          </View>

          <View style={callLogStyles.callInfo}>
            <View style={callLogStyles.callHeader}>
              <Text
                style={[
                  callLogStyles.callName,
                  { color: theme.onSurface }
                ]}
                numberOfLines={1}
              >
                {item.name}
              </Text>
              <View style={callLogStyles.timeContainer}>
                <Text
                  style={[
                    callLogStyles.timeText,
                    { color: theme.onSurfaceVariant }
                  ]}
                >
                  {item.time}
                </Text>
              </View>
            </View>

            <View style={callLogStyles.callDetails}>
              <MaterialIcons
                name={getCallTypeIcon(item.callType, item.isVideo)}
                size={16}
                color={getCallTypeColor(item.callType)}
                style={callLogStyles.callTypeIcon}
              />
              <Text
                style={[
                  callLogStyles.callType,
                  { color: getCallTypeColor(item.callType) }
                ]}
              >
                {item.callType.charAt(0).toUpperCase() + item.callType.slice(1)}
                {item.callDuration && ` • ${item.callDuration}`}
              </Text>
              {item.isGroup && (
                <Text style={[callLogStyles.groupTag, { color: theme.primary }]}>
                  Group Call
                </Text>
              )}
            </View>
          </View>

          <TouchableOpacity style={callLogStyles.callButton}>
            <MaterialIcons
              name={item.isVideo ? 'videocam' : 'call'}
              size={24}
              color={theme.primary}
            />
          </TouchableOpacity>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={[callLogStyles.container, { backgroundColor: theme.background }]}>
      <StatusBar 
        backgroundColor={theme.primary} 
        barStyle={theme.background === '#000000' ? "light-content" : "dark-content"} 
      />
      
      <CustomHeader 
        screenName="Call Log"
        rightActions="default"
        onSearchPress={() => setSearchQuery('')}
        onSettingsPress={() => Alert.alert('Settings', 'Settings functionality')}
        onMorePress={() => Alert.alert('More', 'More options')}
      />

      <View style={callLogStyles.contentContainer}>
        <View style={[callLogStyles.searchContainer, { backgroundColor: theme.inputBackground }]}>
          <MaterialIcons name="search" size={24} color={theme.onSurfaceVariant} style={callLogStyles.searchIcon} />
          <TextInput
            style={[callLogStyles.searchInput, { color: theme.onSurface }]}
            placeholder="Search call logs..."
            placeholderTextColor={theme.placeholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity 
              style={callLogStyles.clearButton}
              onPress={() => setSearchQuery('')}
            >
              <MaterialIcons name="close" size={20} color={theme.onSurfaceVariant} />
            </TouchableOpacity>
          )}
        </View>

        <View style={callLogStyles.tabContainer}>
          {['all', 'missed'].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[
                callLogStyles.tabButton,
                activeTab === tab && { backgroundColor: theme.surfaceVariant }
              ]}
              onPress={() => setActiveTab(tab as any)}
            >
              <Text style={[
                callLogStyles.tabText,
                { color: theme.onSurfaceVariant },
                activeTab === tab && { color: theme.primary, fontWeight: '600' }
              ]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <FlashList
          data={filteredCallLogs}
          renderItem={({ item, index }) => (
            <CallLogItem item={item} index={index} />
          )}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={callLogStyles.callListContent}
          estimatedItemSize={80}
        />
      </View>
    </SafeAreaView>
  );
};

export default CallLogScreen; 