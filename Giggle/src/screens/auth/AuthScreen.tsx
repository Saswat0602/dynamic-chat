import React, { useState, useRef, useCallback, useMemo } from 'react';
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

interface FormData {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
  identifier: string;
}

interface AuthScreenProps {}

const AuthScreen: React.FC<AuthScreenProps> = () => {
  const navigation = useNavigation<AuthScreenNavigationProp>();
  const theme = useTheme();
  
  // State management
  const [isSignUp, setIsSignUp] = useState(false);
  const [formData, setFormData] = useState<FormData>({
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
  
  const shakeAnimation = useRef(new Animated.Value(0)).current;

  // Animation function
  const triggerButtonShake = useCallback(() => {
    shakeAnimation.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  }, [shakeAnimation]);

  // Clear specific field error when user starts typing
  const clearFieldError = useCallback((field: string) => {
    setErrors(prev => {
      if (prev[field as keyof FormErrors]) {
        const newErrors = { ...prev };
        delete newErrors[field as keyof FormErrors];
        return newErrors;
      }
      return prev;
    });
  }, []);

  // Handle input changes
  const handleInputChange = useCallback((field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error for this field when user starts typing
    clearFieldError(field);
  }, [clearFieldError]);

  // Handle focus
  const handleFocus = useCallback((field: string) => {
    setFocusedField(field);
    // Also clear error when field is focused
    clearFieldError(field);
  }, [clearFieldError]);

  // Handle blur
  const handleBlur = useCallback(() => {
    setFocusedField(null);
  }, []);

  // Toggle password visibility
  const togglePasswordVisibility = useCallback(() => {
    setShowPassword(prev => !prev);
  }, []);

  // Map backend errors to form fields
  const mapBackendError = useCallback((errorMessage: string): Partial<FormErrors> => {
    const message = errorMessage.toLowerCase();
    
    if (isSignUp) {
      // Email related errors
      if (message.includes('email')) {
        if (message.includes('already exists') || message.includes('already registered')) {
          return { email: 'This email is already registered' };
        }
        if (message.includes('invalid') || message.includes('not found')) {
          return { email: 'Invalid email address' };
        }
        return { email: errorMessage };
      }
      // Phone number related errors
      if (message.includes('phone')) {
        if (message.includes('already exists') || message.includes('already registered')) {
          return { phoneNumber: 'This phone number is already registered' };
        }
        if (message.includes('invalid')) {
          return { phoneNumber: 'Invalid phone number' };
        }
        return { phoneNumber: errorMessage };
      }
      // Password related errors
      if (message.includes('password')) {
        if (message.includes('incorrect') || message.includes('wrong') || message.includes('invalid')) {
          return { password: 'Incorrect password' };
        }
        return { password: errorMessage };
      }
      // Account status errors
      if (message.includes('not verified') || message.includes('verification')) {
        return { email: 'Please verify your account first' };
      }
      if (message.includes('blocked') || message.includes('suspended')) {
        return { email: 'Your account has been suspended' };
      }
      // Default to email field for general errors
      return { email: errorMessage };
    } else {
      // For sign in, map identifier errors to 'identifier'
      if (message.includes('identifier') || message.includes('user not found') || message.includes('account not found')) {
        return { identifier: 'Account not found with this email/phone' };
      }
      // Password related errors
      if (message.includes('password')) {
        if (message.includes('incorrect') || message.includes('wrong') || message.includes('invalid')) {
          return { password: 'Incorrect password' };
        }
        return { password: errorMessage };
      }
      // Account status errors
      if (message.includes('not verified') || message.includes('verification')) {
        return { identifier: 'Please verify your account first' };
      }
      if (message.includes('blocked') || message.includes('suspended')) {
        return { identifier: 'Your account has been suspended' };
      }
      // Default to identifier field for general errors
      return { identifier: errorMessage };
    }
  }, [isSignUp]);

  // Handle form submission
  const handleSubmit = useCallback(async () => {
    if (isSubmitting) return;

    console.log('Form submission started');
    console.log('Current form data:', formData);
    
    // Clear all previous errors first
    setErrors({});
    
    // Validate form
    const validationErrors = validateForm(formData, isSignUp);
    console.log('Validation errors:', validationErrors);
    
    if (Object.keys(validationErrors).length > 0) {
      console.log('Setting validation errors:', validationErrors);
      setErrors(validationErrors);
      Vibration.vibrate([0, 200, 50, 200]);
      triggerButtonShake();
      return;
    }

    console.log('Form validation passed, proceeding with API call');
    setIsSubmitting(true);

    try {
      if (isSignUp) {
        console.log('Attempting registration...');
        // Handle registration
        await authApi.register({
          name: formData.fullName,
          email: formData.email,
          password: formData.password,
          phoneNumber: formData.phoneNumber || null,
        });
        
        console.log('Registration successful');
        // Navigate to OTP verification screen
        navigation.navigate('VerifyOTP', { email: formData.email });
        Vibration.vibrate(50); // Success vibration
        
      } else {
        console.log('Attempting login...');
        // Handle login
        await authApi.login({
          identifier: formData.identifier,
          password: formData.password,
        });
        
        console.log('Login successful');
        navigation.navigate('Dashboard');
        Vibration.vibrate(50); // Success vibration
      }
      
    } catch (error: any) {
      console.error('Authentication error:', error);
      console.error('Error response:', error.response?.data);
      
      let errorMessage = 'An unexpected error occurred. Please try again.';
      
      // Extract error message from different possible structures
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      console.log('Extracted error message:', errorMessage);
      
      // Map backend error to specific form fields
      const mappedErrors = mapBackendError(errorMessage);
      console.log('Mapped errors:', mappedErrors);
      setErrors(mappedErrors);
      
      // Error feedback
      Vibration.vibrate([0, 200, 100, 200]);
      triggerButtonShake();
      
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, isSignUp, isSubmitting, navigation, triggerButtonShake, mapBackendError]);

  // Toggle between sign up and sign in
  const toggleAuthMode = useCallback(() => {
    setIsSignUp(prev => !prev);
    setFormData({
      fullName: '',
      email: '',
      password: '',
      phoneNumber: '',
      identifier: '',
    });
    setErrors({});
    setFocusedField(null);
    setShowPassword(false);
  }, []);

  // Navigate to forgot password
  const navigateToForgotPassword = useCallback(() => {
    navigation.navigate('ForgotPassword');
  }, [navigation]);

  // Memoized input renderer
  const renderInput = useCallback((
    field: string,
    placeholder: string,
    label: string,
    keyboardType: any = 'default',
    secureTextEntry = false
  ) => {
    const hasError = !!errors[field as keyof FormErrors];
    const errorMessage = errors[field as keyof FormErrors];
    const isFocused = focusedField === field;
    const currentValue = formData[field as keyof FormData];
    
    console.log(`Rendering ${field} - hasError: ${hasError}, errorMessage: ${errorMessage}`);
    
    return (
      <View style={styles.inputContainer}>
        <Text style={[styles.inputLabel, { color: theme.onSurfaceVariant }]}>
          {label}
        </Text>
        <View style={[
          styles.inputWrapper,
          {
            backgroundColor: theme.inputBackground,
            borderColor: hasError 
              ? '#FF5252' 
              : isFocused 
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
            autoCapitalize={secureTextEntry ? 'none' : field === 'email' || field === 'identifier' ? 'none' : 'words'}
            secureTextEntry={secureTextEntry && !showPassword}
            value={currentValue}
            onChangeText={(text) => {
              console.log(`Input change for ${field}:`, text);
              handleInputChange(field, text);
            }}
            onFocus={() => {
              console.log(`Field focused: ${field}`);
              handleFocus(field);
            }}
            onBlur={handleBlur}
            editable={!isSubmitting}
            returnKeyType={secureTextEntry ? 'done' : 'next'}
            autoCorrect={false}
          />
          {secureTextEntry && (
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={togglePasswordVisibility}
              disabled={isSubmitting}
            >
              <Icon
                name={showPassword ? 'eye-off' : 'eye'}
                size={24}
                color={theme.onSurfaceVariant}
              />
            </TouchableOpacity>
          )}
        </View>
        {hasError && errorMessage && (
          <Text style={[styles.errorText, { color: '#FF5252' }]}>
            {errorMessage}
          </Text>
        )}
      </View>
    );
  }, [
    errors,
    focusedField,
    formData,
    theme,
    showPassword,
    isSubmitting,
    handleInputChange,
    handleFocus,
    handleBlur,
    togglePasswordVisibility
  ]);

  // Memoized button text
  const buttonText = useMemo(() => {
    if (isSubmitting) {
      return isSignUp ? 'Creating Account...' : 'Signing In...';
    }
    return isSignUp ? 'Create Account' : 'Sign In';
  }, [isSubmitting, isSignUp]);

  // Memoized button style
  const buttonStyle = useMemo(() => [
    styles.submitButton,
    {
      backgroundColor: isSubmitting 
        ? (theme.primaryVariant || theme.primary + '80') 
        : theme.primary,
      opacity: isSubmitting ? 0.8 : 1,
    }
  ], [isSubmitting, theme]);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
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
                ? renderInput('email', 'your@email.com', 'Email Address', 'email-address')
                : renderInput('identifier', 'Email or Phone Number', 'Email or Phone Number', 'default')
              }
              
              {isSignUp && renderInput('phoneNumber', '1234567890', 'Phone Number (Optional)', 'phone-pad')}
              
              {renderInput('password', '••••••••', 'Password', 'default', true)}

              {!isSignUp && (
                <TouchableOpacity 
                  style={styles.forgotPassword}
                  onPress={navigateToForgotPassword}
                  disabled={isSubmitting}
                >
                  <Text style={[
                    styles.forgotPasswordText, 
                    { 
                      color: theme.primary,
                      opacity: isSubmitting ? 0.5 : 1 
                    }
                  ]}>
                    Forgot Password?
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <Animated.View style={{ transform: [{ translateX: shakeAnimation }] }}>
              <TouchableOpacity
                style={buttonStyle}
                onPress={handleSubmit}
                activeOpacity={0.9}
                disabled={isSubmitting}
              >
                <Text style={[styles.submitButtonText, { color: theme.onPrimary }]}>
                  {buttonText}
                </Text>
              </TouchableOpacity>
            </Animated.View>

            <View style={styles.toggleContainer}>
              <Text style={[styles.toggleText, { color: theme.onSurfaceVariant }]}>
                {isSignUp ? 'Already have an account?' : "Don't have an account?"}
              </Text>
              <TouchableOpacity 
                onPress={toggleAuthMode} 
                disabled={isSubmitting}
              >
                <Text style={[
                  styles.toggleButton, 
                  { 
                    color: theme.primary, 
                    opacity: isSubmitting ? 0.5 : 1 
                  }
                ]}>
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