import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StatusBar,
  Modal,
  FlatList,
  SafeAreaView,
  ActivityIndicator,
  Animated,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
} from 'react-native';

import { countries, CountryType } from '../../utils/countries';
import { styles } from './phoneSignup.style';

type OtpInputRefType = TextInput | null;

interface PhoneSignupScreenProps {
  onSignupComplete?: (phoneNumber: string) => void;
}



const IconFallback = ({ 
  name, 
  size, 
  color, 
  style 
}: { 
  name: string; 
  size: number; 
  color: string; 
  style?: any 
}) => {
  return (
    <Text style={[{ fontSize: size, color: color }, style]}>
      {name === 'chevron-down' ? '▼' : 
       name === 'chevron-forward' ? '▶' : 
       name === 'close' ? '✕' : 
       name === 'search' ? '🔍' : '●'}
    </Text>
  );
};


const PhoneSignupScreen: React.FC<PhoneSignupScreenProps> = ({ onSignupComplete }) => {
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [countryModalVisible, setCountryModalVisible] = useState<boolean>(false);
  const [selectedCountry, setSelectedCountry] = useState<CountryType>(countries[0]);
  const [filteredCountries, setFilteredCountries] = useState<CountryType[]>(countries);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [otpModalVisible, setOtpModalVisible] = useState<boolean>(false);
  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
  const [loading, setLoading] = useState<boolean>(false);
  const [timer, setTimer] = useState<number>(60);
  const [resendActive, setResendActive] = useState<boolean>(false);
  
  const otpInputsRef = useRef<OtpInputRefType[]>([]);
  const buttonScale = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    let interval: NodeJS.Timeout | undefined;
    if (otpModalVisible && timer > 0) {
      interval = setInterval(() => {
        setTimer((prevTimer) => prevTimer - 1);
      }, 1000);
    } else if (timer === 0) {
      setResendActive(true);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [otpModalVisible, timer]);
  
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleCountrySelect = (country: CountryType): void => {
    setSelectedCountry(country);
    setCountryModalVisible(false);
  };

  const filterCountries = (query: string): void => {
    setSearchQuery(query);
    const filtered = countries.filter(
      (country) => 
        country.name.toLowerCase().includes(query.toLowerCase()) ||
        country.code.includes(query)
    );
    setFilteredCountries(filtered);
  };

  const handleSendOTP = (): void => {
    if (phoneNumber.length < 6) {
      return;
    }
    
    Animated.sequence([
      Animated.timing(buttonScale, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(buttonScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
    
    setLoading(true);
    
    setTimeout(() => {
      setLoading(false);
      setOtpModalVisible(true);
    }, 1500);
  };

  const handleOtpChange = (text: string, index: number): void => {
    const newOtp = [...otp];
    const cleanedText = text.replace(/[^0-9]/g, '');
    newOtp[index] = cleanedText;
    setOtp(newOtp);
    
    if (cleanedText && index < 5 && otpInputsRef.current[index + 1]) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (e: NativeSyntheticEvent<TextInputKeyPressEventData>, index: number): void => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0 && otpInputsRef.current[index - 1]) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTP = (): void => {
    const otpValue = otp.join('');
    if (otpValue.length === 6) {
      console.log('Verifying OTP:', otpValue);
      
      setLoading(true);
      setTimeout(() => {
        setLoading(false);
        setOtpModalVisible(false);
        
        if (onSignupComplete) {
          onSignupComplete(`${selectedCountry.code}${phoneNumber}`);
        }
      }, 1500);
    }
  };

  const handleResendOTP = (): void => {
    if (resendActive) {
      setResendActive(false);
      setTimer(60);
      
      console.log('Resending OTP to', selectedCountry.code, phoneNumber);
    }
  };

  const renderCountryItem = ({ item }: { item: CountryType }): React.ReactElement => (
    <TouchableOpacity
      style={styles.countryItem}
      onPress={() => handleCountrySelect(item)}
    >
      <Text style={styles.countryFlag}>{item.flag}</Text>
      <Text style={styles.countryName}>{item.name}</Text>
      <Text style={styles.countryItemCode}>{item.code}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      
      <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
        <Image 
          source={{ uri: '/api/placeholder/200/100' }} 
          style={styles.logo}
        />
        <Text style={styles.welcomeText}>Enter your phone number</Text>
        <Text style={styles.subText}>
          We'll send you a verification code to confirm your identity
        </Text>
      </Animated.View>

      <Animated.View 
        style={[
          styles.phoneInputContainer, 
          { 
            opacity: fadeAnim, 
            transform: [{ 
              translateY: fadeAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0],
              })
            }] 
          }
        ]}
      >
        <TouchableOpacity 
          style={styles.countrySelector}
          onPress={() => setCountryModalVisible(true)}
        >
          <Text style={styles.countryFlag}>{selectedCountry.flag}</Text>
          <Text style={styles.countryCode}>{selectedCountry.code}</Text>
            <IconFallback name="chevron-down" size={20} color="#555" />
        </TouchableOpacity>
        
        <View style={styles.divider} />
        
        <TextInput
          style={styles.phoneInput}
          placeholder="Phone number"
          keyboardType="phone-pad"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          maxLength={15}
        />
      </Animated.View>

      <View style={styles.infoTextContainer}>
        <Text style={styles.infoText}>
          You may receive SMS updates from us and can opt out at any time.
        </Text>
      </View>

      <Animated.View style={[
        styles.buttonContainer,
        { transform: [{ scale: buttonScale }] }
      ]}>
        <TouchableOpacity 
          style={[
            styles.nextButton, 
            phoneNumber.length < 6 && styles.nextButtonDisabled
          ]} 
          onPress={handleSendOTP}
          disabled={phoneNumber.length < 6 || loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <>
              <Text style={styles.nextButtonText}>Next</Text>
            <IconFallback name="chevron-down" size={20} color="#555" />
            </>
          )}
        </TouchableOpacity>
      </Animated.View>

      <Modal
        visible={countryModalVisible}
        animationType="slide"
        transparent={false}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity 
              onPress={() => {
                setCountryModalVisible(false);
                setSearchQuery('');
                setFilteredCountries(countries);
              }}
              style={styles.closeButton}
            >
            <IconFallback name="chevron-down" size={20} color="#555" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Select your country</Text>
          </View>
          
          <View style={styles.searchContainer}>
            <IconFallback name="chevron-down" size={20} color="#555" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search country or code"
              value={searchQuery}
              onChangeText={filterCountries}
              autoFocus={true}
            />
          </View>
          
          <FlatList
            data={filteredCountries}
            keyExtractor={(item) => item.code + item.name}
            renderItem={renderCountryItem}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        </SafeAreaView>
      </Modal>

      <Modal
        visible={otpModalVisible}
        animationType="slide"
        transparent={false}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity 
              onPress={() => setOtpModalVisible(false)}
              style={styles.closeButton}
            >
            <IconFallback name="chevron-down" size={20} color="#555" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Verify your number</Text>
          </View>
          
          <View style={styles.otpInfoContainer}>
            <Text style={styles.otpInfoText}>
              We've sent a verification code to
            </Text>
            <Text style={styles.phoneNumberText}>
              {selectedCountry.code} {phoneNumber}
            </Text>
          </View>
          
          <View style={styles.otpInputsContainer}>
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => {
                  otpInputsRef.current[index] = ref;
                }}
                style={styles.otpInput}
                keyboardType="number-pad"
                maxLength={1}
                value={digit}
                onChangeText={(text) => handleOtpChange(text, index)}
                onKeyPress={(e) => handleOtpKeyPress(e, index)}
              />
            ))}
          </View>
          
          <TouchableOpacity 
            style={[
              styles.verifyButton,
              otp.join('').length !== 6 && styles.verifyButtonDisabled
            ]}
            onPress={handleVerifyOTP}
            disabled={otp.join('').length !== 6 || loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.verifyButtonText}>Verify</Text>
            )}
          </TouchableOpacity>
          
          <View style={styles.resendContainer}>
            <Text style={styles.resendText}>
              Didn't receive the code? 
            </Text>
            <TouchableOpacity 
              onPress={handleResendOTP}
              disabled={!resendActive}
            >
              <Text style={[
                styles.resendActionText,
                !resendActive && styles.resendActionTextDisabled
              ]}>
                {resendActive ? 'Resend' : `Resend in ${timer}s`}
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};


export default PhoneSignupScreen;