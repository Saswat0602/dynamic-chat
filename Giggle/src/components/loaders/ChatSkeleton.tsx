import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';

const { height } = Dimensions.get('window');

const ChatSkeleton = () => (
  <View style={styles.container}>
    {/* Header */}
    <View style={styles.header}>
      <View style={styles.avatar} />
      <View style={styles.headerText}>
        <View style={styles.headerLine1} />
        <View style={styles.headerLine2} />
      </View>
    </View>
    {/* Message bubbles (alternating left/right) */}
    <View style={styles.bubbles}>
      <View style={[styles.bubble, styles.left, { width: 180 }]} />
      <View style={[styles.bubble, styles.right, { width: 120 }]} />
      <View style={[styles.bubble, styles.left, { width: 220 }]} />
      <View style={[styles.bubble, styles.right, { width: 140 }]} />
      <View style={[styles.bubble, styles.left, { width: 160 }]} />
      <View style={[styles.bubble, styles.right, { width: 200 }]} />
      <View style={[styles.bubble, styles.left, { width: 100 }]} />
      <View style={[styles.bubble, styles.right, { width: 180 }]} />
      <View style={[styles.bubble, styles.left, { width: 140 }]} />
      <View style={[styles.bubble, styles.right, { width: 160 }]} /> 
      <View style={[styles.bubble, styles.left, { width: 100 }]} />
      <View style={[styles.bubble, styles.right, { width: 180 }]} />
      <View style={[styles.bubble, styles.left, { width: 140 }]} />
      <View style={[styles.bubble, styles.right, { width: 160 }]} />
    </View>
  </View>
);

const skeletonColor = '#e0e0e0';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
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
    backgroundColor: skeletonColor,
  },
  headerText: {
    marginLeft: 12,
    justifyContent: 'center',
  },
  headerLine1: {
    width: 120,
    height: 16,
    borderRadius: 4,
    backgroundColor: skeletonColor,
    marginBottom: 6,
  },
  headerLine2: {
    width: 80,
    height: 12,
    borderRadius: 4,
    backgroundColor: skeletonColor,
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
    backgroundColor: skeletonColor,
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