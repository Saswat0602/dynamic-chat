import React, { useState, useRef } from 'react';
import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Vibration,
  Animated,
  Pressable,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { styles } from './AuthScreen.style';
import { useTheme } from '../../utils/themeHelper';
import { FormErrors, validateForm } from '../../helpers/authValidationCheck';
import { authApi } from '../../api/authApi';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

type AuthScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Auth'>;

interface AuthScreenProps { }

const AuthScreen: React.FC<AuthScreenProps> = () => {
  const navigation = useNavigation<AuthScreenNavigationProp>();
  const [isSignUp, setIsSignUp] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phoneNumber: '',
    identifier: '',
  });
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const theme = useTheme();
  
  const shakeAnimation = useRef(new Animated.Value(0)).current;

  const triggerButtonShake = () => {
    shakeAnimation.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnimation, {
        toValue: 10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnimation, {
        toValue: -10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnimation, {
        toValue: 10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnimation, {
        toValue: 0,
        duration: 50,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));

    if (errors[field as keyof FormErrors]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined,
      }));
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;

    const newErrors = validateForm(formData, isSignUp);
    setErrors(newErrors);
    
    if (Object.keys(newErrors).length > 0) {
      Vibration.vibrate([0, 200, 50, 200]); 
      triggerButtonShake();
      return;
    }

    try {
      setIsSubmitting(true);
      
      if (isSignUp) {
        // Handle registration
        await authApi.register({
          name: formData.fullName,
          email: formData.email,
          password: formData.password,
          phoneNumber: formData.phoneNumber || null,
        });
        // Navigate to OTP verification screen only for new registrations
        navigation.navigate('VerifyOTP', { email: formData.email });
      } else {
        // Handle login
        await authApi.login({
          identifier: formData.identifier,
          password: formData.password,
        });
        // Navigate directly to Dashboard after successful login
        navigation.navigate('Dashboard');
      }
      
      // Add a small success vibration
      Vibration.vibrate(50);
      
    } catch (error: any) {
      console.error('Error during authentication:', error);
      
      // Handle error message from backend
      const errorMessage = error.response?.data?.message || error.message;
      
      if (errorMessage) {
        setErrors(prev => ({ ...prev, email: errorMessage }));
      } else {
        setErrors(prev => ({ 
          ...prev, 
          email: 'An unexpected error occurred. Please try again.' 
        }));
      }
      
      // Error vibration
      Vibration.vibrate([0, 200, 100, 200]);
      triggerButtonShake();
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleAuthMode = () => {
    setIsSignUp(!isSignUp);
    setFormData({
      fullName: '',
      email: '',
      password: '',
      phoneNumber: '',
      identifier: '',
    });
    setErrors({});
  };

  const renderInput = (
    field: string,
    placeholder: string,
    label: string,
    keyboardType: any = 'default',
    secureTextEntry = false
  ) => {
    const hasError = errors[field as keyof FormErrors];
    
    return (
      <View style={styles.inputContainer}>
        <Text style={[styles.inputLabel, { color: theme.onSurfaceVariant }]}>{label}</Text>
        <View style={[
          styles.inputWrapper,
          {
            backgroundColor: theme.inputBackground,
            borderColor: hasError 
              ? '#FF5252' 
              : focusedField === field 
                ? theme.primary 
                : theme.border,
            borderWidth: hasError ? 1.5 : 1,
          }
        ]}>
          <TextInput
            style={[styles.input, { color: theme.onSurface }]}
            placeholder={placeholder}
            placeholderTextColor={theme.placeholder}
            keyboardType={keyboardType}
            autoCapitalize={secureTextEntry ? 'none' : field === 'email' ? 'none' : 'words'}
            secureTextEntry={secureTextEntry && !showPassword}
            value={formData[field as keyof typeof formData]}
            onChangeText={(text) => handleInputChange(field, text)}
            onFocus={() => setFocusedField(field)}
            onBlur={() => setFocusedField(null)}
            editable={!isSubmitting}
          />
          {secureTextEntry && (
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowPassword(!showPassword)}
            >
              <Icon
                name={showPassword ? 'eye-off' : 'eye'}
                size={24}
                color={theme.onSurfaceVariant}
              />
            </TouchableOpacity>
          )}
        </View>
        {hasError && (
          <Text style={[styles.errorText, { color: '#FF5252' }]}>
            {hasError}
          </Text>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerSection}>
            <View style={styles.logoContainer}>
              <Pressable style={[styles.logoCircle, { backgroundColor: theme.primary }]}>
                <Text style={styles.logoText}>A</Text>
              </Pressable>
              <Text style={[styles.appName, { color: theme.onSurface }]}>Welcome</Text>
              <Text style={[styles.tagline, { color: theme.onSurfaceVariant }]}>
                {isSignUp ? 'Create your account to get started' : 'Sign in to your account'}
              </Text>
            </View>
          </View>

          <View style={[styles.formContainer, { backgroundColor: theme.surface }]}>
            <View style={styles.formHeader}>
              <Text style={[styles.formTitle, { color: theme.onSurface }]}>
                {isSignUp ? 'Sign Up' : 'Sign In'}
              </Text>
            </View>

            <View style={styles.form}>
              {isSignUp && renderInput('fullName', 'John Doe', 'Full Name')}
              {isSignUp
                ? renderInput('email', 'your@email.com', 'Email Address ', 'email-address')
                : renderInput('identifier', 'Email or Phone Number', 'Email or Phone Number', 'default')}
              {isSignUp && renderInput('phoneNumber', '1234567890', 'Phone Number', 'phone-pad')}
              {renderInput('password', '••••••••', 'Password', 'default', true)}

              {!isSignUp && (
                <TouchableOpacity 
                  style={styles.forgotPassword}
                  onPress={() => navigation.navigate('ForgotPassword')}
                >
                  <Text style={[styles.forgotPasswordText, { color: theme.primary }]}>
                    Forgot Password?
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <Animated.View
              style={{
                transform: [{ translateX: shakeAnimation }],
              }}
            >
              <TouchableOpacity
                style={[
                  styles.submitButton, 
                  { 
                    backgroundColor: isSubmitting 
                      ? (theme.primaryVariant || theme.primary + '80') 
                      : theme.primary,
                    opacity: isSubmitting ? 0.8 : 1,
                  }
                ]}
                onPress={handleSubmit}
                activeOpacity={0.9}
                disabled={isSubmitting}
              >
                <Text style={[styles.submitButtonText, { color: theme.onPrimary }]}>
                  {isSubmitting 
                    ? (isSignUp ? 'Creating Account...' : 'Signing In...') 
                    : (isSignUp ? 'Create Account' : 'Sign In')
                  }
                </Text>
              </TouchableOpacity>
            </Animated.View>

            <View style={styles.toggleContainer}>
              <Text style={[styles.toggleText, { color: theme.onSurfaceVariant }]}>
                {isSignUp ? 'Already have an account?' : "Don't have an account?"}
              </Text>
              <TouchableOpacity onPress={toggleAuthMode} disabled={isSubmitting}>
                <Text style={[styles.toggleButton, { color: theme.primary, opacity: isSubmitting ? 0.5 : 1 }]}>
                  {isSignUp ? 'Sign In' : 'Sign Up'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default AuthScreen;