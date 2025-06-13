import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Animated,
  Dimensions,
  TextInput,
  Image,
} from 'react-native';
import { useTheme } from '../../utils/themeHelper';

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
      return type === 'incoming' ? '📹' : type === 'outgoing' ? '📹' : '📹';
    }
    return type === 'incoming' ? '📞' : type === 'outgoing' ? '📞' : '📞';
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
          styles.callItem,
          { opacity: itemAnim },
          { backgroundColor: theme.surface }
        ]}
      >
        <TouchableOpacity
          style={styles.callContent}
          activeOpacity={0.7}
        >
          <View style={styles.avatarContainer}>
            <View
              style={[
                styles.avatar,
                { backgroundColor: theme.primary }
              ]}
            >
              <Text style={styles.avatarText}>{item.avatar}</Text>
            </View>
          </View>

          <View style={styles.callInfo}>
            <View style={styles.callHeader}>
              <Text
                style={[
                  styles.callName,
                  { color: theme.onSurface }
                ]}
                numberOfLines={1}
              >
                {item.name}
              </Text>
              <View style={styles.timeContainer}>
                <Text
                  style={[
                    styles.timeText,
                    { color: theme.onSurfaceVariant }
                  ]}
                >
                  {item.time}
                </Text>
              </View>
            </View>

            <View style={styles.callDetails}>
              <Text
                style={[
                  styles.callType,
                  { color: getCallTypeColor(item.callType) }
                ]}
              >
                {getCallTypeIcon(item.callType, item.isVideo)} {item.callType.charAt(0).toUpperCase() + item.callType.slice(1)}
                {item.callDuration && ` • ${item.callDuration}`}
              </Text>
              {item.isGroup && (
                <Text style={[styles.groupTag, { color: theme.primary }]}>
                  Group Call
                </Text>
              )}
            </View>
          </View>

          <TouchableOpacity style={styles.callButton}>
            <Text style={[styles.callButtonIcon, { color: theme.primary }]}>
              {item.isVideo ? '📹' : '📞'}
            </Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar 
        backgroundColor={theme.primary} 
        barStyle={theme.background === '#000000' ? "light-content" : "dark-content"} 
      />
      
      <Animated.View
        style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            backgroundColor: theme.surface,
            borderBottomColor: theme.border,
          }
        ]}
      >
        <View style={styles.headerTop}>
          <Text style={[styles.headerTitle, { color: theme.onSurface }]}>Call Log</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.actionButton}>
              <Text style={styles.actionIcon}>⚙️</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.searchContainer, { backgroundColor: theme.inputBackground }]}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={[styles.searchInput, { color: theme.onSurface }]}
            placeholder="Search call logs..."
            placeholderTextColor={theme.placeholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <View style={styles.tabContainer}>
          {['all', 'missed'].map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.tabButton,
                activeTab === tab && { backgroundColor: theme.surfaceVariant }
              ]}
              onPress={() => setActiveTab(tab as any)}
            >
              <Text style={[
                styles.tabText,
                { color: theme.onSurfaceVariant },
                activeTab === tab && { color: theme.primary, fontWeight: '600' }
              ]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>

      <Animated.View
        style={[
          styles.contentContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            backgroundColor: theme.background,
          }
        ]}
      >
        <FlatList
          data={filteredCallLogs}
          renderItem={({ item, index }) => (
            <CallLogItem item={item} index={index} />
          )}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.callListContent}
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.fabContainer,
          {
            opacity: fadeAnim,
            transform: [{ scale: fadeAnim }]
          }
        ]}
      >
        <TouchableOpacity 
          style={[styles.fab, { backgroundColor: theme.primary }]}
        >
          <Text style={[styles.fabIcon, { color: theme.onPrimary }]}>📞</Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    borderBottomWidth: 1,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: 8,
    marginLeft: 12,
  },
  actionIcon: {
    fontSize: 22,
  },
  searchContainer: {
    borderRadius: 25,
    paddingHorizontal: 16,
    height: 45,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  searchIcon: {
    fontSize: 18,
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  tabButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 16,
    borderRadius: 20,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '500',
  },
  contentContainer: {
    flex: 1,
  },
  callListContent: {
    padding: 16,
  },
  callItem: {
    marginBottom: 12,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  callContent: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
  },
  avatarContainer: {
    marginRight: 16,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  callInfo: {
    flex: 1,
  },
  callHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  callName: {
    fontSize: 17,
    fontWeight: '600',
  },
  timeContainer: {
    marginLeft: 8,
  },
  timeText: {
    fontSize: 13,
  },
  callDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  callType: {
    fontSize: 14,
    marginRight: 8,
  },
  groupTag: {
    fontSize: 12,
    fontWeight: '500',
  },
  callButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  callButtonIcon: {
    fontSize: 20,
  },
  fabContainer: {
    position: 'absolute',
    right: 20,
    bottom: 20,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  fabIcon: {
    fontSize: 24,
  },
});

export default CallLogScreen; 