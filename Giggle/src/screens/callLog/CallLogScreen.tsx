import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Dimensions,
  TextInput,
  Alert,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useTheme } from '../../utils/themeHelper';
import CustomHeader from '../../components/common/CustomHeader';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { createCallLogStyles } from './CallLogScreen.style';
import SearchBar from '../../components/common/SearchBar';
import CallLogSkeleton from '../../components/loaders/CallLogSkeleton';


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
  const styles = createCallLogStyles(theme);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'all' | 'missed'>('all');
  const [loading, setLoading] = useState(false);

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
  ]);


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
    return (
      <View style={styles.callItemContainer}>
        <TouchableOpacity
          style={styles.callItem}
          activeOpacity={0.7}
        >
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{item.avatar}</Text>
            </View>
          </View>

          <View style={styles.callInfo}>
            <View style={styles.callHeader}>
              <Text style={styles.callName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.timeText}>{item.time}</Text>
            </View>
            <View style={styles.callDetails}>
              <MaterialIcons
                name={getCallTypeIcon(item.callType, item.isVideo)}
                size={16}
                color={getCallTypeColor(item.callType)}
                style={styles.callTypeIcon}
              />
              <Text style={styles.callType}>
                {item.callType.charAt(0).toUpperCase() + item.callType.slice(1)}
                {item.callDuration && ` • ${item.callDuration}`}
              </Text>
              {item.isGroup && (
                <Text style={styles.groupTag}>
                  Group Call
                </Text>
              )}
            </View>
          </View>

          <TouchableOpacity style={styles.callButton}>
            <MaterialIcons
              name={item.isVideo ? 'videocam' : 'call'}
              size={24}
              color={theme.primary}
            />
          </TouchableOpacity>
        </TouchableOpacity>
        {index !== filteredCallLogs.length - 1 && <View style={styles.divider} />}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <CustomHeader 
        screenName="Call Log"
        rightActions="default"
        onSearchPress={() => setSearchQuery('')}
        onSettingsPress={() => Alert.alert('Settings', 'Settings functionality')}
        onMorePress={() => Alert.alert('More', 'More options')}
      />

      <View style={styles.contentContainer}>
        <View style={styles.searchContainer}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            onClear={() => setSearchQuery('')}
            placeholder="Search call logs..."
            containerStyle={styles.searchInputContainer}
            inputStyle={{ color: theme.onSurface }}
          />
        </View>

        <View style={styles.tabContainer}>
          {['all', 'missed'].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.tabButton,
                activeTab === tab && styles.activeTabButton
              ]}
              onPress={() => setActiveTab(tab as any)}
            >
              <Text style={[
                styles.tabText,
                activeTab === tab && styles.activeTabText
              ]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <CallLogSkeleton />
        ) : (
          <FlashList
            data={filteredCallLogs}
            renderItem={({ item, index }) => (
              <CallLogItem item={item} index={index} />
            )}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.callListContent}
            estimatedItemSize={80}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

export default CallLogScreen; 