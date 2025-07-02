export interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  phoneNumber?: string;
  otp?: string;
  identifier?: string;
}

export const validateEmail = (email: string): string | null => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    return 'Email is required';
  }
  if (!emailRegex.test(trimmedEmail)) {
    return 'Please enter a valid email address';
  }
  return null;
};

export const validatePassword = (password: string): string | null => {
  if (!password) {
    return 'Password is required';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters long';
  }
  if (!/(?=.*[A-Z])/.test(password)) {
    return 'Password must contain at least one uppercase letter';
  }
  if (!/(?=.*[a-z])/.test(password)) {
    return 'Password must contain at least one lowercase letter';
  }
  if (!/(?=.*\d)/.test(password)) {
    return 'Password must contain at least one number';
  }
  if (!/(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])/.test(password)) {
    return 'Password must contain at least one special character';
  }
  return null;
};

export const validatePhoneNumber = (phoneNumber: string): string | null => {
  const cleanPhone = phoneNumber.replace(/\D/g, '');
  const trimmedPhone = phoneNumber.trim();

  if (!trimmedPhone) {
    return null; // Phone number is optional in signup
  }
  if (cleanPhone.length !== 10) {
    return 'Phone number must be exactly 10 digits';
  }
  if (!/^[6-9]/.test(cleanPhone)) {
    return 'Please enter a valid Indian mobile number';
  }
  return null;
};

export const validateFullName = (fullName: string): string | null => {
  const trimmedName = fullName.trim();

  if (!trimmedName) {
    return 'Full name is required';
  }
  if (trimmedName.length < 2) {
    return 'Full name must be at least 2 characters long';
  }
  if (trimmedName.length > 50) {
    return 'Full name cannot exceed 50 characters';
  }
  if (!/^[a-zA-Z\s.'-]+$/.test(trimmedName)) {
    return 'Full name can only contain letters, spaces, dots, hyphens, and apostrophes';
  }
  // Check for consecutive spaces
  if (/\s{2,}/.test(trimmedName)) {
    return 'Full name cannot contain consecutive spaces';
  }
  return null;
};

export const validateOTP = (otp: string[]): string | null => {
  const otpString = otp.join('');
  if (otpString.length !== 6) {
    return 'Please enter all 6 digits of the OTP';
  }
  if (!/^\d+$/.test(otpString)) {
    return 'OTP must contain only numbers';
  }
  return null;
};

export const validateForgotPasswordEmail = (email: string): string | null => {
  return validateEmail(email);
};

export const validateIdentifier = (identifier: string): string | null => {
  const trimmedIdentifier = identifier.trim();

  if (!trimmedIdentifier) {
    return 'Email or phone number is required';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^\d{10}$/; // Accept any 10-digit number

  // Check if it's a valid email
  if (emailRegex.test(trimmedIdentifier)) {
    return null;
  }

  // Check if it's a valid phone number
  if (phoneRegex.test(trimmedIdentifier)) {
    return null;
  }

  // If neither email nor phone format is valid
  if (trimmedIdentifier.includes('@')) {
    return 'Please enter a valid email address';
  } else {
    return 'Please enter a valid 10-digit mobile number or valid email address';
  }
};

export const validateForm = (formData: {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
  identifier?: string;
}, isSignUp: boolean): FormErrors => {
  const errors: FormErrors = {};

  if (isSignUp) {
    // Full Name validation
    const fullNameError = validateFullName(formData.fullName);
    if (fullNameError) errors.fullName = fullNameError;

    // Email validation
    const emailError = validateEmail(formData.email);
    if (emailError) errors.email = emailError;

    // Phone Number validation (optional for signup)
    if (formData.phoneNumber && formData.phoneNumber.trim()) {
      const phoneError = validatePhoneNumber(formData.phoneNumber);
      if (phoneError) errors.phoneNumber = phoneError;
    }

    // Password validation
    const passwordError = validatePassword(formData.password);
    if (passwordError) errors.password = passwordError;

  } else {
    // Sign In validation
    const identifierError = validateIdentifier(formData.identifier || '');
    if (identifierError) {
      errors.identifier = identifierError; // Use 'identifier' key for sign in
    }

    // Password validation (simpler for login)
    if (!formData.password) {
      errors.password = 'Password is required';
    }
  }

  return errors;
};

// Helper function to sanitize form data
export const sanitizeFormData = (formData: {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
  identifier?: string;
}) => {
  return {
    fullName: formData.fullName.trim(),
    email: formData.email.trim().toLowerCase(),
    password: formData.password,
    phoneNumber: formData.phoneNumber.replace(/\D/g, ''),
    identifier: formData.identifier?.trim().toLowerCase(),
  };
};