import React from 'react';
import { View } from 'react-native';
import SkeletonLoader from './SkeletonLoader';
import { useTheme } from '../../utils/themeHelper';

const CallLogSkeleton: React.FC = () => {
  const theme = useTheme();
  
  return (
    <View style={{ padding: 16, backgroundColor: theme.background }}>
      {[...Array(8)].map((_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 24 }}>
          <SkeletonLoader width={44} height={44} borderRadius={22} style={{ marginRight: 16 }} />
          <View style={{ flex: 1 }}>
            <SkeletonLoader width={110} height={16} borderRadius={8} style={{ marginBottom: 8 }} />
            <SkeletonLoader width={70} height={12} borderRadius={6} />
          </View>
          <SkeletonLoader width={32} height={32} borderRadius={16} style={{ marginLeft: 16 }} />
        </View>
      ))}
    </View>
  );
};

export default CallLogSkeleton; 