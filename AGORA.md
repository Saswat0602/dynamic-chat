# Complete Agora Audio/Video Call Integration Guide for React Native CLI

## 1. Prerequisites & Setup

### Get Agora Credentials
1. Go to [Agora Console](https://console.agora.io/)
2. Create account and new project
3. Get your `App ID` from project settings
4. Generate `App Certificate` (for token authentication)

### Environment Variables (.env)
```env
AGORA_APP_ID=your_agora_app_id_here
AGORA_APP_CERTIFICATE=your_agora_app_certificate_here
BACKEND_URL=your_backend_url_here
```

## 2. Installation & Dependencies

### Install Required Packages
```bash
# Core Agora SDK
npm install react-native-agora

# Additional dependencies
npm install react-native-permissions
npm install @react-native-async-storage/async-storage
npm install react-native-sound
npm install react-native-keep-awake

# For iOS
cd ios && pod install && cd ..
```

### Android Permissions (android/app/src/main/AndroidManifest.xml)
```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
<uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
<uses-permission android:name="android.permission.BLUETOOTH" />
<uses-permission android:name="android.permission.WAKE_LOCK" />
```

### iOS Permissions (ios/YourApp/Info.plist)
```xml
<key>NSCameraUsageDescription</key>
<string>This app needs camera access for video calls</string>
<key>NSMicrophoneUsageDescription</key>
<string>This app needs microphone access for audio calls</string>
```

## 3. Backend Integration

### Token Generation Endpoint (Node.js/Express)
```javascript
const { RtcTokenBuilder, RtcRole } = require('agora-access-token');

app.post('/generate-token', (req, res) => {
  const { channelName, uid, role } = req.body;
  
  const appId = process.env.AGORA_APP_ID;
  const appCertificate = process.env.AGORA_APP_CERTIFICATE;
  const expirationTimeInSeconds = 3600; // 1 hour
  
  const currentTimestamp = Math.floor(Date.now() / 1000);
  const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;
  
  const token = RtcTokenBuilder.buildTokenWithUid(
    appId,
    appCertificate,
    channelName,
    uid,
    role,
    privilegeExpiredTs
  );
  
  res.json({ token });
});
```

### Call Management Endpoints
```javascript
// Initiate call
app.post('/initiate-call', async (req, res) => {
  const { callerId, receiverId, callType, channelName } = req.body;
  
  // Save call to database
  const call = await Call.create({
    callerId,
    receiverId,
    callType, // 'audio' or 'video'
    channelName,
    status: 'calling',
    createdAt: new Date()
  });
  
  // Send push notification to receiver
  await sendCallNotification(receiverId, {
    callId: call.id,
    callerName: req.user.name,
    callType,
    channelName
  });
  
  res.json({ success: true, callId: call.id });
});

// Accept/Decline call
app.post('/call-response', async (req, res) => {
  const { callId, response } = req.body; // response: 'accepted' or 'declined'
  
  await Call.findByIdAndUpdate(callId, { 
    status: response,
    answeredAt: response === 'accepted' ? new Date() : null
  });
  
  // Notify caller about response
  const call = await Call.findById(callId).populate('caller receiver');
  await notifyCallResponse(call.callerId, { callId, response });
  
  res.json({ success: true });
});
```

## 4. React Native Implementation

### Main Call Service (services/CallService.js)
```javascript
import {
  createAgoraRtcEngine,
  ClientRoleType,
  ChannelProfileType,
  IRtcEngineEventHandler,
  RtcSurfaceView,
  VideoSourceType,
} from 'react-native-agora';
import { AGORA_APP_ID } from '../config';

class CallService {
  constructor() {
    this.engine = null;
    this.isInCall = false;
    this.currentChannel = null;
  }

  async initialize() {
    this.engine = createAgoraRtcEngine();
    await this.engine.initialize({
      appId: AGORA_APP_ID,
      channelProfile: ChannelProfileType.ChannelProfileCommunication,
    });
    
    this.engine.registerEventHandler(this.getEventHandler());
    await this.engine.enableVideo();
    await this.engine.enableAudio();
  }

  getEventHandler() {
    return {
      onJoinChannelSuccess: (connection, elapsed) => {
        console.log('Joined channel successfully');
        this.isInCall = true;
      },
      onUserJoined: (connection, remoteUid, elapsed) => {
        console.log('Remote user joined:', remoteUid);
      },
      onUserOffline: (connection, remoteUid, reason) => {
        console.log('Remote user left:', remoteUid);
      },
      onLeaveChannel: (connection, stats) => {
        console.log('Left channel');
        this.isInCall = false;
        this.currentChannel = null;
      },
    };
  }

  async joinChannel(token, channelName, uid, isVideo = true) {
    if (!isVideo) {
      await this.engine.disableVideo();
    }
    
    await this.engine.joinChannel(token, channelName, uid, {
      clientRoleType: ClientRoleType.ClientRoleBroadcaster,
    });
    
    this.currentChannel = channelName;
  }

  async leaveChannel() {
    await this.engine.leaveChannel();
    this.currentChannel = null;
    this.isInCall = false;
  }

  async switchCamera() {
    await this.engine.switchCamera();
  }

  async toggleMute() {
    const isMuted = await this.engine.queryInterface('muteLocalAudioStream');
    await this.engine.muteLocalAudioStream(!isMuted);
    return !isMuted;
  }

  async toggleVideo() {
    const isDisabled = await this.engine.queryInterface('muteLocalVideoStream');
    await this.engine.muteLocalVideoStream(!isDisabled);
    return !isDisabled;
  }

  destroy() {
    this.engine?.destroy();
  }
}

export default new CallService();
```

### Call Screen Component (screens/CallScreen.js)
```javascript
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Dimensions,
} from 'react-native';
import { RtcSurfaceView, VideoSourceType } from 'react-native-agora';
import KeepAwake from 'react-native-keep-awake';
import CallService from '../services/CallService';
import { generateToken } from '../api/callApi';

const { width, height } = Dimensions.get('window');

const CallScreen = ({ route, navigation }) => {
  const { channelName, callType, isIncoming } = route.params;
  
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  useEffect(() => {
    KeepAwake.activate();
    initializeCall();
    
    const interval = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);

    return () => {
      KeepAwake.deactivate();
      clearInterval(interval);
      CallService.leaveChannel();
    };
  }, []);

  const initializeCall = async () => {
    try {
      // Generate token
      const { token } = await generateToken(channelName, 0, 'publisher');
      
      // Initialize and join channel
      await CallService.initialize();
      await CallService.joinChannel(token, channelName, 0, callType === 'video');
      
    } catch (error) {
      console.error('Call initialization failed:', error);
      Alert.alert('Error', 'Failed to connect to call');
      navigation.goBack();
    }
  };

  const handleEndCall = async () => {
    await CallService.leaveChannel();
    navigation.goBack();
  };

  const handleToggleMute = async () => {
    const muted = await CallService.toggleMute();
    setIsMuted(muted);
  };

  const handleToggleVideo = async () => {
    if (callType === 'video') {
      const videoOff = await CallService.toggleVideo();
      setIsVideoOff(videoOff);
    }
  };

  const handleSwitchCamera = () => {
    if (callType === 'video') {
      CallService.switchCamera();
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      {/* Video Views */}
      {callType === 'video' && (
        <>
          {/* Remote Video */}
          {remoteUsers.length > 0 && (
            <RtcSurfaceView
              style={styles.remoteVideo}
              canvas={{ uid: remoteUsers[0], sourceType: VideoSourceType.VideoSourceRemote }}
            />
          )}
          
          {/* Local Video */}
          <RtcSurfaceView
            style={styles.localVideo}
            canvas={{ uid: 0, sourceType: VideoSourceType.VideoSourceCamera }}
          />
        </>
      )}

      {/* Call Info */}
      <View style={styles.callInfo}>
        <Text style={styles.callDuration}>{formatDuration(callDuration)}</Text>
        <Text style={styles.callType}>{callType.toUpperCase()} CALL</Text>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlBtn, isMuted && styles.activeBtn]}
          onPress={handleToggleMute}
        >
          <Text style={styles.controlText}>{isMuted ? '🔇' : '🎤'}</Text>
        </TouchableOpacity>

        {callType === 'video' && (
          <>
            <TouchableOpacity
              style={[styles.controlBtn, isVideoOff && styles.activeBtn]}
              onPress={handleToggleVideo}
            >
              <Text style={styles.controlText}>{isVideoOff ? '📹' : '📷'}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.controlBtn} onPress={handleSwitchCamera}>
              <Text style={styles.controlText}>🔄</Text>
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity style={[styles.controlBtn, styles.endCallBtn]} onPress={handleEndCall}>
          <Text style={styles.controlText}>📞</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  remoteVideo: {
    flex: 1,
    width: '100%',
  },
  localVideo: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 120,
    height: 160,
    borderRadius: 10,
    overflow: 'hidden',
  },
  callInfo: {
    position: 'absolute',
    top: 100,
    left: 20,
    alignItems: 'flex-start',
  },
  callDuration: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  callType: {
    color: 'white',
    fontSize: 14,
    opacity: 0.7,
  },
  controls: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  controlBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  endCallBtn: {
    backgroundColor: '#ff4444',
  },
  controlText: {
    fontSize: 24,
  },
});

export default CallScreen;
```

### Incoming Call Screen (screens/IncomingCallScreen.js)
```javascript
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import Sound from 'react-native-sound';

const IncomingCallScreen = ({ route, navigation }) => {
  const { callerName, callType, channelName, callId } = route.params;
  
  const [pulseAnim] = useState(new Animated.Value(1));
  const [ringtone, setRingtone] = useState(null);

  useEffect(() => {
    // Start pulse animation
    startPulseAnimation();
    
    // Play ringtone
    const sound = new Sound('ringtone.mp3', Sound.MAIN_BUNDLE, (error) => {
      if (error) {
        console.log('Failed to load ringtone', error);
        return;
      }
      sound.setNumberOfLoops(-1);
      sound.play();
    });
    setRingtone(sound);

    return () => {
      sound?.stop();
      sound?.release();
    };
  }, []);

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const handleAccept = () => {
    ringtone?.stop();
    
    // Respond to call
    respondToCall(callId, 'accepted');
    
    // Navigate to call screen
    navigation.replace('CallScreen', {
      channelName,
      callType,
      isIncoming: true,
    });
  };

  const handleDecline = () => {
    ringtone?.stop();
    
    // Respond to call
    respondToCall(callId, 'declined');
    
    navigation.goBack();
  };

  const respondToCall = async (callId, response) => {
    try {
      await fetch(`${BACKEND_URL}/call-response`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userToken}`,
        },
        body: JSON.stringify({ callId, response }),
      });
    } catch (error) {
      console.error('Failed to respond to call:', error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.callerInfo}>
        <Animated.View 
          style={[
            styles.avatarContainer,
            { transform: [{ scale: pulseAnim }] }
          ]}
        >
          <Text style={styles.avatar}>👤</Text>
        </Animated.View>
        
        <Text style={styles.callerName}>{callerName}</Text>
        <Text style={styles.callType}>Incoming {callType} call</Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.declineBtn} onPress={handleDecline}>
          <Text style={styles.actionText}>❌</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.acceptBtn} onPress={handleAccept}>
          <Text style={styles.actionText}>📞</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    justifyContent: 'space-between',
    paddingVertical: 100,
  },
  callerInfo: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  avatarContainer: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  avatar: {
    fontSize: 60,
  },
  callerName: {
    color: 'white',
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  callType: {
    color: '#ccc',
    fontSize: 18,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 80,
  },
  acceptBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
  },
  declineBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f44336',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionText: {
    fontSize: 30,
  },
});

export default IncomingCallScreen;
```

## 5. Integration with Chat

### Add Call Buttons to Chat (components/ChatHeader.js)
```javascript
const ChatHeader = ({ recipientId, recipientName, onCall }) => {
  return (
    <View style={styles.header}>
      <Text style={styles.name}>{recipientName}</Text>
      <View style={styles.actions}>
        <TouchableOpacity 
          onPress={() => onCall('audio')}
          style={styles.callBtn}
        >
          <Text>📞</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => onCall('video')}
          style={styles.callBtn}
        >
          <Text>📹</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
```

### Call Initiation Logic (screens/ChatScreen.js)
```javascript
const initiateCall = async (callType) => {
  try {
    const channelName = `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const response = await fetch(`${BACKEND_URL}/initiate-call`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        callerId: currentUser.id,
        receiverId: recipient.id,
        callType,
        channelName,
      }),
    });

    if (response.ok) {
      // Navigate to call screen
      navigation.navigate('CallScreen', {
        channelName,
        callType,
        isIncoming: false,
      });
    }
  } catch (error) {
    console.error('Failed to initiate call:', error);
    Alert.alert('Error', 'Failed to start call');
  }
};
```

## 6. Push Notifications Setup

### Firebase Cloud Messaging Setup
```javascript
// Handle incoming call notifications
messaging().onMessage(async remoteMessage => {
  if (remoteMessage.data?.type === 'incoming_call') {
    const { callId, callerName, callType, channelName } = remoteMessage.data;
    
    // Navigate to incoming call screen
    navigation.navigate('IncomingCallScreen', {
      callId,
      callerName,
      callType,
      channelName,
    });
  }
});

// Handle notification when app is in background/closed
messaging().setBackgroundMessageHandler(async remoteMessage => {
  if (remoteMessage.data?.type === 'incoming_call') {
    // Show local notification or handle accordingly
  }
});
```

## 7. Call Flow Summary

### Outgoing Call Flow:
1. User taps call button in chat
2. Generate unique channel name
3. Call backend `/initiate-call` endpoint
4. Backend sends push notification to receiver
5. Navigate caller to CallScreen
6. Initialize Agora engine and join channel

### Incoming Call Flow:
1. Receiver gets push notification
2. App opens IncomingCallScreen
3. User accepts/declines call
4. Backend notified of response
5. If accepted, navigate to CallScreen
6. Initialize Agora engine and join same channel

### During Call:
1. Both users in same Agora channel
2. Audio/video streams shared
3. Controls available (mute, video toggle, etc.)
4. Call duration tracked
5. Either user can end call

## 8. Testing Checklist

- [ ] Permissions granted on both platforms
- [ ] Token generation working
- [ ] Push notifications received
- [ ] Audio calls work both ways
- [ ] Video calls work both ways
- [ ] Call controls functional
- [ ] Proper call termination
- [ ] Background call handling
- [ ] Network reconnection
- [ ] Multiple call scenarios

## 9. Production Considerations

### Security
- Implement proper authentication for token generation
- Validate user permissions before generating tokens
- Use HTTPS for all API calls
- Implement rate limiting for call initiation

### Performance
- Optimize video resolution based on network
- Implement call quality monitoring
- Handle network switches gracefully
- Memory management for long calls

### User Experience
- Add call history
- Implement busy status
- Handle simultaneous incoming calls
- Add call recording (if needed)
- Implement call transfer features

This guide covers the complete integration of Agora audio/video calling into your React Native chat app. Follow each step carefully and test thoroughly on both platforms.

!!!important
use your existing Firebase push notification setup for call notifications too. It's the most efficient approach.