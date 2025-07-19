"use client";
import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { validateLoginForm, validateRegisterForm, sanitizeEmail, formatPhoneNumber } from "@/utils/authValidation";
import { LoginData, RegisterData, FormErrors } from "@/types/authTypes";

// Types for form and errors
interface FormState {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
}

const initialForm: FormState = {
  fullName: "",
  email: "",
  password: "",
  phoneNumber: "",
};

export default function AuthPage() {
  const { theme } = useTheme();
  const { login, register, isLoading, error, clearAuthError } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [form, setForm] = useState<FormState>(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
    // Clear auth error when user starts typing
    if (error) {
      clearAuthError();
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isLoading) return;

    console.log('Form submitted:', { isSignUp, form });

    try {
      if (isSignUp) {
        // Handle registration
        const registerData: RegisterData = {
          name: form.fullName.trim(),
          email: sanitizeEmail(form.email),
          password: form.password,
          phoneNumber: form.phoneNumber.trim() || null,
        };

        console.log('Register data:', registerData);

        const validation = validateRegisterForm(registerData);
        if (!validation.isValid) {
          console.log('Validation errors:', validation.errors);
          setErrors(validation.errors);
          return;
        }

        console.log('Calling register API...');
        const response = await register(registerData);
        console.log('Register response:', response);
        
        // After successful registration, redirect to OTP verification
        if (response.status === 'success') {
          // You can either redirect to a verification page or show OTP input
          // For now, let's redirect to a verification page
          window.location.href = '/auth/verify-otp?email=' + encodeURIComponent(form.email);
        }
      } else {
        // Handle login
        const loginData: LoginData = {
          identifier: sanitizeEmail(form.email), // Can be email or phone
          password: form.password,
        };

        console.log('Login data:', loginData);

        const validation = validateLoginForm(loginData);
        if (!validation.isValid) {
          console.log('Validation errors:', validation.errors);
          setErrors(validation.errors);
          return;
        }

        console.log('Calling login API...');
        const response = await login(loginData);
        console.log('Login response:', response);
        
        // After successful login, redirect to chat
        if (response.data?.accessToken) {
          console.log('Login successful, redirecting to chat...');
          window.location.href = '/chat';
        }
      }
    } catch (error) {
      // Error is already handled by the useAuth hook
      console.error('Auth error:', error);
    }
  };

  const handleToggleMode = () => {
    setIsSignUp((v) => !v);
    setForm(initialForm);
    setErrors({});
    setShowPassword(false);
    clearAuthError();
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{ background: "var(--background)", color: "var(--on-background)" }}
    >
      <div
        className="w-full max-w-md rounded-2xl shadow-xl p-8"
        style={{ background: "var(--surface)", boxShadow: "0 8px 32px var(--shadow)" }}
      >
        <div className="flex flex-col items-center mb-8">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
            style={{ background: "var(--primary)" }}
          >
            <span className="text-2xl font-bold text-white">A</span>
          </div>
          <h2 className="text-2xl font-bold mb-1" style={{ color: "var(--on-surface)" }}>
            {isSignUp ? "Welcome" : "Welcome Back"}
          </h2>
          <p className="text-base opacity-80" style={{ color: "var(--on-surface-variant)" }}>
            {isSignUp ? "Create your account to get started" : "Sign in to your account"}
          </p>
        </div>

        {/* Show auth error if any */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <form className={`space-y-5 ${Object.keys(errors).length > 0 ? "animate-shake" : ""}`} onSubmit={handleSubmit} autoComplete="off">
          {isSignUp && (
            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="fullName" style={{ color: "var(--on-surface-variant)" }}>
                Full Name
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                className={`w-full px-4 py-3 rounded-lg border-2 focus:outline-none transition-all ${errors.fullName ? "border-red-500" : "border-[var(--border)] focus:border-[var(--primary)]"}`}
                style={{ background: "var(--input-background)", color: "var(--on-surface)" }}
                value={form.fullName}
                onChange={handleChange}
                disabled={isLoading}
                placeholder="Enter your full name"
              />
              {errors.fullName && <p className="text-xs text-red-500 mt-1">{errors.fullName}</p>}
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold mb-1" htmlFor="email" style={{ color: "var(--on-surface-variant)" }}>
              Email Address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              className={`w-full px-4 py-3 rounded-lg border-2 focus:outline-none transition-all ${errors.email ? "border-red-500" : "border-[var(--border)] focus:border-[var(--primary)]"}`}
              style={{ background: "var(--input-background)", color: "var(--on-surface)" }}
              value={form.email}
              onChange={handleChange}
              disabled={isLoading}
              autoComplete="username"
              placeholder="Enter your email"
            />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>
          {isSignUp && (
            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="phoneNumber" style={{ color: "var(--on-surface-variant)" }}>
                Phone Number (Optional)
              </label>
              <input
                id="phoneNumber"
                name="phoneNumber"
                type="tel"
                className={`w-full px-4 py-3 rounded-lg border-2 focus:outline-none transition-all ${errors.phoneNumber ? "border-red-500" : "border-[var(--border)] focus:border-[var(--primary)]"}`}
                style={{ background: "var(--input-background)", color: "var(--on-surface)" }}
                value={form.phoneNumber}
                onChange={handleChange}
                disabled={isLoading}
                placeholder="Enter your phone number"
              />
              {errors.phoneNumber && <p className="text-xs text-red-500 mt-1">{errors.phoneNumber}</p>}
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold mb-1" htmlFor="password" style={{ color: "var(--on-surface-variant)" }}>
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                className={`w-full px-4 py-3 rounded-lg border-2 focus:outline-none transition-all pr-12 ${errors.password ? "border-red-500" : "border-[var(--border)] focus:border-[var(--primary)]"}`}
                style={{ background: "var(--input-background)", color: "var(--on-surface)" }}
                value={form.password}
                onChange={handleChange}
                disabled={isLoading}
                autoComplete={isSignUp ? "new-password" : "current-password"}
                placeholder="Enter your password"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--on-surface-variant)]"
                onClick={() => setShowPassword((v) => !v)}
                tabIndex={-1}
                aria-label={showPassword ? "Hide password" : "Show password"}
                disabled={isLoading}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
          </div>
          <div className="flex items-center justify-between mt-2">
            {!isSignUp && (
              <Link
                href="/auth/forgot-password"
                className="text-sm font-semibold text-[var(--primary)] hover:underline"
                tabIndex={-1}
                aria-disabled={isLoading}
                style={isLoading ? { pointerEvents: 'none', opacity: 0.5 } : {}}
              >
                Forgot Password?
              </Link>
            )}
            <div className="flex-1" />
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-lg font-semibold text-lg flex items-center justify-center transition-all mt-2 shadow-md hover:shadow-lg"
            style={{
              background: "var(--primary)",
              color: "var(--on-primary)",
              opacity: isLoading ? 0.7 : 1,
              boxShadow: `0 4px 16px ${theme === 'dark' ? 'rgba(100, 181, 246, 0.15)' : 'rgba(90, 200, 250, 0.15)'}`,
            }}
            disabled={isLoading}
          >
            {isLoading ? (isSignUp ? "Creating Account..." : "Signing In...") : (isSignUp ? "Create Account" : "Sign In")}
          </button>
        </form>
        <div className="flex items-center justify-center mt-6">
          <span className="text-sm" style={{ color: "var(--on-surface-variant)" }}>
            {isSignUp ? "Already have an account?" : "Don't have an account?"}
          </span>
          <button
            type="button"
            className="ml-2 text-sm font-semibold text-[var(--primary)] hover:underline"
            onClick={handleToggleMode}
            disabled={isLoading}
          >
            {isSignUp ? "Sign In" : "Sign Up"}
          </button>
        </div>
      </div>
    </div>
  );
}
