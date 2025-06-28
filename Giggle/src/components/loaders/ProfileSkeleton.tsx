import React from 'react';
import { View } from 'react-native';
import SkeletonLoader from './SkeletonLoader';
import { useTheme } from '../../utils/themeHelper';

const ProfileSkeleton: React.FC = () => {
  const theme = useTheme();
  
  return (
    <View style={{ alignItems: 'center', padding: 24, backgroundColor: theme.background }}>
      <SkeletonLoader width={96} height={96} borderRadius={48} style={{ marginBottom: 24 }} />
      <SkeletonLoader width={160} height={20} borderRadius={10} style={{ marginBottom: 16 }} />
      <SkeletonLoader width={100} height={16} borderRadius={8} style={{ marginBottom: 32 }} />
      <SkeletonLoader width={220} height={16} borderRadius={8} style={{ marginBottom: 12 }} />
      <SkeletonLoader width={180} height={16} borderRadius={8} style={{ marginBottom: 12 }} />
      <SkeletonLoader width={200} height={16} borderRadius={8} style={{ marginBottom: 12 }} />
      <SkeletonLoader width={140} height={16} borderRadius={8} style={{ marginBottom: 12 }} />
    </View>
  );
};

export default ProfileSkeleton; 