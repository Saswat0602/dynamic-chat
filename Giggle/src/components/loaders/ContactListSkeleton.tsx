import React from 'react';
import { View } from 'react-native';
import SkeletonLoader from './SkeletonLoader';
import { useTheme } from '../../utils/themeHelper';

const ContactListSkeleton: React.FC = () => {
  const theme = useTheme();
  
  return (
    <View style={{ padding: 16, backgroundColor: theme.background }}>
      {[...Array(8)].map((_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 24 }}>
          <SkeletonLoader width={48} height={48} borderRadius={24} style={{ marginRight: 16 }} />
          <View style={{ flex: 1 }}>
            <SkeletonLoader width={120} height={16} borderRadius={8} style={{ marginBottom: 8 }} />
            <SkeletonLoader width={80} height={12} borderRadius={6} />
          </View>
        </View>
      ))}
    </View>
  );
};

export default ContactListSkeleton; 