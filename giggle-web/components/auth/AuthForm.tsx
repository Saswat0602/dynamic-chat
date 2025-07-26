"use client";
import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { validateLoginForm, validateRegisterForm, sanitizeEmail } from "@/utils/authValidation";
import { LoginData, RegisterData, FormErrors } from "@/types/authTypes";
import { useRouter } from "next/navigation";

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

interface AuthFormProps {
  isMobile?: boolean;
}

export default function AuthForm({ isMobile = false }: AuthFormProps) {
  const { theme } = useTheme();
  const { login, register, resendOTP, isLoading, error, clearAuthError } = useAuth();
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [form, setForm] = useState<FormState>(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [shouldShake, setShouldShake] = useState(false);
  const [notVerifiedError, setNotVerifiedError] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
    setShouldShake(false); // Reset shake on input
    setNotVerifiedError("");
    if (error) {
      clearAuthError();
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isLoading) return;

    setShouldShake(false); // Reset shake before validation
    setNotVerifiedError("");

    try {
      if (isSignUp) {
        const registerData: RegisterData = {
          name: form.fullName.trim(),
          email: sanitizeEmail(form.email),
          password: form.password,
          phoneNumber: form.phoneNumber.trim() || null,
        };
        const validation = validateRegisterForm(registerData);
        if (!validation.isValid) {
          setErrors(validation.errors);
          setShouldShake(true); // Trigger shake only on error
          return;
        }
        const response = await register(registerData);
        if (response.status === 'success') {
          router.push(`/auth/verify-otp?email=${encodeURIComponent(form.email)}&reason=signup`);
        }
      } else {
        const loginData: LoginData = {
          identifier: sanitizeEmail(form.email),
          password: form.password,
        };
        const validation = validateLoginForm(loginData);
        if (!validation.isValid) {
          setErrors(validation.errors);
          setShouldShake(true); // Trigger shake only on error
          return;
        }
        try {
          const response = await login(loginData);
          if (response.data?.accessToken) {
            router.replace('/chat');
          }
          setShouldShake(false); // Reset shake on successful submit
        } catch (error: unknown) {
          // Check for not verified error
          let errorMsg = '';
          if (typeof error === 'string') errorMsg = error;
          else if (error && typeof error === 'object') {
            const errObj = error as { message?: string; response?: { data?: { message?: string } } };
            if ('message' in errObj && typeof errObj.message === 'string') errorMsg = errObj.message;
            else if ('response' in errObj && errObj.response && typeof errObj.response.data?.message === 'string') errorMsg = errObj.response.data.message;
          }
          if (
            errorMsg &&
            errorMsg.toLowerCase().includes('not verified')
          ) {
            setNotVerifiedError("User not verified. Please verify your account via OTP.");
            setShouldShake(true); // Only vibrate the button
            try {
              await resendOTP({ email: sanitizeEmail(form.email) });
            } catch {}
            setTimeout(() => {
              setShouldShake(false);
              setNotVerifiedError("");
              router.push(`/auth/verify-otp?email=${encodeURIComponent(form.email)}&reason=not_verified`);
            }, 1200); // vibrate for a short time, then navigate
            return;
          }
          setShouldShake(true); // Trigger shake on backend error
          console.error('Auth error:', error);
        }
      }
    } catch (error) {
      setShouldShake(true); // Trigger shake on backend error
      console.error('Auth error:', error);
    }
  };

  const handleToggleMode = () => {
    setIsSignUp((v) => !v);
    setForm(initialForm);
    setErrors({});
    setShowPassword(false);
    setShouldShake(false);
    clearAuthError();
  };

  return (
    <div
      className={`min-h-screen flex items-center justify-center ${isMobile ? 'px-4 py-6' : 'px-4'}`}
      style={{ background: "var(--background)", color: "var(--on-background)" }}
    >
      <div
        className={`w-full ${isMobile ? 'max-w-sm' : 'max-w-md'} rounded-2xl shadow-xl ${isMobile ? 'p-6' : 'p-8'}`}
        style={{ background: "var(--surface)", boxShadow: "0 8px 32px var(--shadow)" }}
      >
        <div className={`flex flex-col items-center ${isMobile ? 'mb-6' : 'mb-8'}`}>
          <div
            className={`${isMobile ? 'w-14 h-14' : 'w-16 h-16'} rounded-full flex items-center justify-center mb-4`}
            style={{ background: "var(--primary)" }}
          >
            <span className={`${isMobile ? 'text-xl' : 'text-2xl'} font-bold text-white`}>A</span>
          </div>
          <h2 className={`${isMobile ? 'text-xl' : 'text-2xl'} font-bold mb-1`} style={{ color: "var(--on-surface)" }}>
            {isSignUp ? "Welcome" : "Welcome Back"}
          </h2>
          <p className={`${isMobile ? 'text-sm' : 'text-base'} opacity-80`} style={{ color: "var(--on-surface-variant)" }}>
            {isSignUp ? "Create your account to get started" : "Sign in to your account"}
          </p>
        </div>
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}
        {notVerifiedError && (
          <div className="mb-4 p-3 rounded-lg bg-yellow-50 border border-yellow-200">
            <p className="text-sm text-yellow-800 text-center">{notVerifiedError}</p>
          </div>
        )}
        <form className={`${isMobile ? 'space-y-4' : 'space-y-5'} ${shouldShake ? "animate-shake" : ""}`} onSubmit={handleSubmit} autoComplete="off">
          {isSignUp && (
            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="fullName" style={{ color: "var(--on-surface-variant)" }}>
                Full Name
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                className={`w-full ${isMobile ? 'px-3 py-2.5' : 'px-4 py-3'} rounded-lg border-2 focus:outline-none transition-all ${errors.fullName ? "border-red-500" : "border-[var(--border)] focus:border-[var(--primary)]"}`}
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
              className={`w-full ${isMobile ? 'px-3 py-2.5' : 'px-4 py-3'} rounded-lg border-2 focus:outline-none transition-all ${errors.email ? "border-red-500" : "border-[var(--border)] focus:border-[var(--primary)]"}`}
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
                className={`w-full ${isMobile ? 'px-3 py-2.5' : 'px-4 py-3'} rounded-lg border-2 focus:outline-none transition-all ${errors.phoneNumber ? "border-red-500" : "border-[var(--border)] focus:border-[var(--primary)]"}`}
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
                className={`w-full ${isMobile ? 'px-3 py-2.5' : 'px-4 py-3'} rounded-lg border-2 focus:outline-none transition-all pr-12 ${errors.password ? "border-red-500" : "border-[var(--border)] focus:border-[var(--primary)]"}`}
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
            className={`w-full ${isMobile ? 'py-2.5' : 'py-3'} rounded-lg font-semibold ${isMobile ? 'text-base' : 'text-lg'} flex items-center justify-center transition-all mt-2 shadow-md hover:shadow-lg`}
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
