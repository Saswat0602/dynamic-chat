import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { useTheme } from '../../utils/themeHelper';

const { height } = Dimensions.get('window');

const ChatSkeleton = () => {
  const theme = useTheme();
  
  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.surface }]}>
        <View style={[styles.avatar, { backgroundColor: theme.surfaceVariant }]} />
        <View style={styles.headerText}>
          <View style={[styles.headerLine1, { backgroundColor: theme.surfaceVariant }]} />
          <View style={[styles.headerLine2, { backgroundColor: theme.surfaceVariant }]} />
        </View>
      </View>
      {/* Message bubbles (alternating left/right) */}
      <View style={styles.bubbles}>
        <View style={[styles.bubble, styles.left, { width: 180, backgroundColor: theme.surfaceVariant }]} />
        <View style={[styles.bubble, styles.right, { width: 120, backgroundColor: theme.surfaceVariant }]} />
        <View style={[styles.bubble, styles.left, { width: 220, backgroundColor: theme.surfaceVariant }]} />
        <View style={[styles.bubble, styles.right, { width: 140, backgroundColor: theme.surfaceVariant }]} />
        <View style={[styles.bubble, styles.left, { width: 160, backgroundColor: theme.surfaceVariant }]} />
        <View style={[styles.bubble, styles.right, { width: 200, backgroundColor: theme.surfaceVariant }]} />
        <View style={[styles.bubble, styles.left, { width: 100, backgroundColor: theme.surfaceVariant }]} />
        <View style={[styles.bubble, styles.right, { width: 180, backgroundColor: theme.surfaceVariant }]} />
        <View style={[styles.bubble, styles.left, { width: 140, backgroundColor: theme.surfaceVariant }]} />
        <View style={[styles.bubble, styles.right, { width: 160, backgroundColor: theme.surfaceVariant }]} /> 
        <View style={[styles.bubble, styles.left, { width: 100, backgroundColor: theme.surfaceVariant }]} />
        <View style={[styles.bubble, styles.right, { width: 180, backgroundColor: theme.surfaceVariant }]} />
        <View style={[styles.bubble, styles.left, { width: 140, backgroundColor: theme.surfaceVariant }]} />
        <View style={[styles.bubble, styles.right, { width: 160, backgroundColor: theme.surfaceVariant }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: height * 0.8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  headerText: {
    marginLeft: 12,
    justifyContent: 'center',
  },
  headerLine1: {
    width: 120,
    height: 16,
    borderRadius: 4,
    marginBottom: 6,
  },
  headerLine2: {
    width: 80,
    height: 12,
    borderRadius: 4,
  },
  bubbles: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },
  bubble: {
    height: 28,
    borderRadius: 14,
    marginBottom: 18,
  },
  left: {
    alignSelf: 'flex-start',
  },
  right: {
    alignSelf: 'flex-end',
  },
});

export default ChatSkeleton; 