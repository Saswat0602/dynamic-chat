import React, { useState, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Dimensions,
} from 'react-native';
import { useNavigation, CommonActions } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { height } = Dimensions.get('window');

type VerifyOTPScreenNavigationProp = StackNavigationProp<RootStackParamList, 'VerifyOTP'>;

const VerifyOTPScreen = () => {
  const navigation = useNavigation<VerifyOTPScreenNavigationProp>();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const inputRefs = useRef<Array<TextInput | null>>([]);

  const handleOtpChange = (text: string, index: number) => {
    const numericText = text.replace(/[^0-9]/g, '');
    if (numericText !== text) return;

    const newOtp = [...otp];
    newOtp[index] = numericText;
    setOtp(newOtp);

    if (numericText && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const otpString = otp.join('');
    if (otpString.length === 6) {
      try {
        await AsyncStorage.setItem('userToken', 'dummy-token');
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'dashboard' }],
          })
        );
      } catch (error) {
        console.error('Error verifying OTP:', error);
      }
    }
  };

  const handleResendOTP = () => {
    console.log('Resending OTP...');
  };

  const isOtpComplete = otp.every(digit => digit !== '');
  const theme = isDarkMode ? darkTheme : lightTheme;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar 
        barStyle={isDarkMode ? "light-content" : "dark-content"} 
        backgroundColor={theme.background} 
        translucent={false}
      />
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <View style={styles.scrollContainer}>
          <View style={styles.headerSection}>
            <View style={styles.logoContainer}>
              <View style={[styles.logoCircle, { backgroundColor: theme.primary }]}>
                <Text style={styles.logoText}>✓</Text>
              </View>
              <Text style={[styles.appName, { color: theme.text }]}>Verify Code</Text>
              <Text style={[styles.tagline, { color: theme.textSecondary }]}>
                Enter the 6-digit verification code sent to your email
              </Text>
            </View>
          </View>

          <View style={[styles.formContainer, { backgroundColor: theme.cardBackground }]}>
            <View style={styles.formHeader}>
              <Text style={[styles.formTitle, { color: theme.text }]}>
                Enter Verification Code
              </Text>
            </View>

            <View style={styles.otpContainer}>
              {otp.map((digit, index) => (
                <View 
                  key={index}
                  style={[
                    styles.otpInputWrapper,
                    {
                      backgroundColor: theme.inputBackground,
                      borderColor: focusedIndex === index ? theme.primary : theme.border,
                    }
                  ]}
                >
                  <TextInput
                    ref={(ref) => {
                      inputRefs.current[index] = ref;
                    }}
                    style={[styles.otpInput, { color: theme.text }]}
                    maxLength={1}
                    keyboardType="number-pad"
                    value={digit}
                    onChangeText={(text) => handleOtpChange(text, index)}
                    onKeyPress={(e) => handleKeyPress(e, index)}
                    onFocus={() => setFocusedIndex(index)}
                    onBlur={() => setFocusedIndex(null)}
                    selectTextOnFocus
                  />
                </View>
              ))}
            </View>

            <TouchableOpacity 
              style={[
                styles.submitButton, 
                { 
                  backgroundColor: isOtpComplete ? theme.primary : theme.border,
                  opacity: isOtpComplete ? 1 : 0.6 
                }
              ]}
              onPress={handleVerify}
              activeOpacity={0.9}
              disabled={!isOtpComplete}
            >
              <Text style={styles.submitButtonText}>Verify Code</Text>
            </TouchableOpacity>

            <View style={styles.resendContainer}>
              <Text style={[styles.resendText, { color: theme.textSecondary }]}>
                Didn't receive the code?
              </Text>
              <TouchableOpacity onPress={handleResendOTP} style={styles.resendButton}>
                <Text style={[styles.resendButtonText, { color: theme.primary }]}>
                  Resend Code
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.helpContainer}>
              <Text style={[styles.helpText, { color: theme.textSecondary }]}>
                Check your spam folder if you don't see the email
              </Text>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const lightTheme = {
  background: '#f8f9fa',
  cardBackground: '#ffffff',
  text: '#1a1a1a',
  textSecondary: '#6c757d',
  primary: '#007bff',
  border: '#e9ecef',
  inputBackground: '#f8f9fa',
  placeholder: '#adb5bd',
};

const darkTheme = {
  background: '#121212',
  cardBackground: '#1e1e1e',
  text: '#ffffff',
  textSecondary: '#b3b3b3',
  primary: '#4285f4',
  border: '#333333',
  inputBackground: '#2a2a2a',
  placeholder: '#666666',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContainer: {
    flex: 1,
    padding: 24,
  },
  headerSection: {
    flex: 0.8,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: height * 0.12,
  },
  logoContainer: {
    alignItems: 'center',
  },
  logoCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  logoText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
  },
  appName: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 6,
  },
  tagline: {
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 32,
    lineHeight: 20,
  },
  formContainer: {
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 8,
    marginTop: -20,
  },
  formHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: '600',
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 32,
    gap: 6,
  },
  otpInputWrapper: {
    width: 50,
    height: 60,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  otpInput: {
    width: '100%',
    height: '100%',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  submitButton: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  resendContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  resendText: {
    fontSize: 14,
    marginBottom: 8,
  },
  resendButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  resendButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  helpContainer: {
    alignItems: 'center',
  },
  helpText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default VerifyOTPScreen;