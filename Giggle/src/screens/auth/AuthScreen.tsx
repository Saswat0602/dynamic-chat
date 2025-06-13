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
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useDispatch, useSelector } from 'react-redux';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { styles } from './AuthScreen.style';
import { useTheme } from '../../utils/themeHelper';
import { FormErrors, validateForm } from '../../helpers/authValidationCheck';
import { login, register } from '../../redux/slices/authSlice';
import { RootState } from '../../redux/store';

type AuthScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Auth'>;

interface AuthScreenProps { }

const AuthScreen: React.FC<AuthScreenProps> = () => {
  const navigation = useNavigation<AuthScreenNavigationProp>();
  const dispatch = useDispatch();
  const { isLoading, error: authError } = useSelector((state: RootState) => state.auth);
  
  const [isSignUp, setIsSignUp] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phoneNumber: '',
  });
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const theme = useTheme();
  
  // Animation reference for button shake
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

    // Clear error for this field when user starts typing
    if (errors[field as keyof FormErrors]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined,
      }));
    }
  };

  const handleSubmit = async () => {
    if (isLoading) return;

    const newErrors = validateForm(formData, isSignUp);
    setErrors(newErrors);
    
    if (Object.keys(newErrors).length > 0) {
      Vibration.vibrate([0, 200, 50, 200]); 
      triggerButtonShake();
      return;
    }

    try {
      if (isSignUp) {
        await dispatch(register({
          email: formData.email,
          password: formData.password,
          name: formData.fullName,
          phoneNumber: formData.phoneNumber,
        })).unwrap();
        
        // Navigate to OTP verification after successful registration
        navigation.navigate('VerifyOTP', { email: formData.email });
      } else {
        await dispatch(login({
          email: formData.email,
          password: formData.password,
        })).unwrap();
        
        // Login successful - navigation will be handled by AppNavigator
      }
      
      // Add a small success vibration
      Vibration.vibrate(50);
    } catch (error: any) {
      console.error('Error during authentication:', error);
      // Error vibration
      Vibration.vibrate([0, 200, 100, 200]);
      triggerButtonShake();
    }
  };

  const toggleAuthMode = () => {
    setIsSignUp(!isSignUp);
    setFormData({
      fullName: '',
      email: '',
      password: '',
      phoneNumber: '',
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
            secureTextEntry={secureTextEntry}
            value={formData[field as keyof typeof formData]}
            onChangeText={(text) => handleInputChange(field, text)}
            onFocus={() => setFocusedField(field)}
            onBlur={() => setFocusedField(null)}
            editable={!isLoading}
          />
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
              <View style={[styles.logoCircle, { backgroundColor: theme.primary }]}>
                <Text style={styles.logoText}>A</Text>
              </View>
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
              {renderInput('email', 'your@email.com', 'Email Address', 'email-address')}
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

              {authError && (
                <Text style={[styles.errorText, { color: '#FF5252', textAlign: 'center', marginTop: 8 }]}>
                  {authError}
                </Text>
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
                    backgroundColor: isLoading 
                      ? (theme.primaryVariant || theme.primary + '80') 
                      : theme.primary,
                    opacity: isLoading ? 0.8 : 1,
                  }
                ]}
                onPress={handleSubmit}
                activeOpacity={0.9}
                disabled={isLoading}
              >
                <Text style={[styles.submitButtonText, { color: theme.onPrimary }]}>
                  {isLoading 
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
              <TouchableOpacity onPress={toggleAuthMode} disabled={isLoading}>
                <Text style={[styles.toggleButton, { color: theme.primary, opacity: isLoading ? 0.5 : 1 }]}>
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