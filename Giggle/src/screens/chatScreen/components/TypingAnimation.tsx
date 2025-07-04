import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';

const TypingAnimation = ({
  isVisible = true,
  dotColor = '#666666',
  dotSize = 6,
  bubbleColor = '#ECECEC',
  isIncoming = true,
  containerStyle = {}
}) => {
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    if (isVisible) {
      startAnimation();
    } else {
      stopAnimation();
    }
  }, [isVisible]);

  const startAnimation = () => {
    const animateDot = (dot: any, delay: any) => {
      return Animated.loop(
        Animated.sequence([
          Animated.timing(dot, {
            toValue: 1,
            duration: 600,
            delay: delay,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0.3,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      );
    };

    Animated.stagger(200, [
      animateDot(dot1, 0),
      animateDot(dot2, 0),
      animateDot(dot3, 0),
    ]).start();
  };

  const stopAnimation = () => {
    dot1.stopAnimation();
    dot2.stopAnimation();
    dot3.stopAnimation();
    dot1.setValue(0.3);
    dot2.setValue(0.3);
    dot3.setValue(0.3);
  };

  if (!isVisible) return null;

  return (
    <View style={[
      styles.container,
      isIncoming ? styles.incomingContainer : styles.outgoingContainer,
      containerStyle
    ]}>
      <View style={[
        styles.bubble,
        { backgroundColor: bubbleColor },
        isIncoming ? styles.incomingBubble : styles.outgoingBubble
      ]}>
        <View style={styles.dotsContainer}>
          <Animated.View
            style={[
              styles.dot,
              {
                backgroundColor: dotColor,
                width: dotSize,
                height: dotSize,
                borderRadius: dotSize / 2,
                opacity: dot1,
                transform: [
                  {
                    scale: dot1.interpolate({
                      inputRange: [0.3, 1],
                      outputRange: [1, 1.3],
                    }),
                  },
                ],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.dot,
              {
                backgroundColor: dotColor,
                width: dotSize,
                height: dotSize,
                borderRadius: dotSize / 2,
                opacity: dot2,
                transform: [
                  {
                    scale: dot2.interpolate({
                      inputRange: [0.3, 1],
                      outputRange: [1, 1.3],
                    }),
                  },
                ],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.dot,
              {
                backgroundColor: dotColor,
                width: dotSize,
                height: dotSize,
                borderRadius: dotSize / 2,
                opacity: dot3,
                transform: [
                  {
                    scale: dot3.interpolate({
                      inputRange: [0.3, 1],
                      outputRange: [1, 1.3],
                    }),
                  },
                ],
              },
            ]}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginVertical: 2,
    paddingHorizontal: 10,
  },
  incomingContainer: {
    alignSelf: 'flex-start',
  },
  outgoingContainer: {
    alignSelf: 'flex-end',
    flexDirection: 'row-reverse',
  },
  bubble: {
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 60,
    maxWidth: 250,
  },
  incomingBubble: {
    borderBottomLeftRadius: 4,
  },
  outgoingBubble: {
    borderBottomRightRadius: 4,
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 20,
  },
  dot: {
    marginHorizontal: 2,
  },

});

export default TypingAnimation;