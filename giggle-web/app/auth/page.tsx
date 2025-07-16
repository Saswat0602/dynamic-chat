"use client";
import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useRouter } from "next/navigation";
import Link from "next/link";

// Types for form and errors
interface FormState {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string;
}
interface Errors {
  fullName?: string;
  email?: string;
  password?: string;
  phoneNumber?: string;
}

const initialForm: FormState = {
  fullName: "",
  email: "",
  password: "",
  phoneNumber: "",
};

export default function AuthPage() {
  const { theme } = useTheme();
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [form, setForm] = useState<FormState>(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [shake, setShake] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
  };

  const validate = () => {
    const errs: Errors = {};
    if (isSignUp && !form.fullName.trim()) errs.fullName = "Full name required";
    if (!form.email.trim()) errs.email = "Email required";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) errs.email = "Invalid email";
    if (!form.password) errs.password = "Password required";
    if (isSignUp && form.phoneNumber && !/^\d{10,}$/.test(form.phoneNumber)) errs.phoneNumber = "Invalid phone number";
    return errs;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      setShake(true);
      setTimeout(() => setShake(false), 500);
      return;
    }
    setIsSubmitting(true);
    console.log("[AuthPage] Form submitted with data:", form, "isSignUp:", isSignUp);
    setTimeout(() => {
      setIsSubmitting(false);
      alert("Mock submit: " + (isSignUp ? "Sign Up" : "Sign In"));
    }, 1000);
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
        <form className={`space-y-5 ${shake ? "animate-shake" : ""}`} onSubmit={handleSubmit} autoComplete="off">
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
                disabled={isSubmitting}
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
              disabled={isSubmitting}
              autoComplete="username"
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
                disabled={isSubmitting}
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
                disabled={isSubmitting}
                autoComplete={isSignUp ? "new-password" : "current-password"}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--on-surface-variant)]"
                onClick={() => setShowPassword((v) => !v)}
                tabIndex={-1}
                aria-label={showPassword ? "Hide password" : "Show password"}
                disabled={isSubmitting}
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
                aria-disabled={isSubmitting}
                style={isSubmitting ? { pointerEvents: 'none', opacity: 0.5 } : {}}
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
              opacity: isSubmitting ? 0.7 : 1,
              boxShadow: `0 4px 16px ${theme === 'dark' ? 'rgba(100, 181, 246, 0.15)' : 'rgba(90, 200, 250, 0.15)'}`,
            }}
            disabled={isSubmitting}
          >
            {isSubmitting ? (isSignUp ? "Creating Account..." : "Signing In...") : (isSignUp ? "Create Account" : "Sign In")}
          </button>
        </form>
        <div className="flex items-center justify-center mt-6">
          <span className="text-sm" style={{ color: "var(--on-surface-variant)" }}>
            {isSignUp ? "Already have an account?" : "Don't have an account?"}
          </span>
          <button
            type="button"
            className="ml-2 text-sm font-semibold text-[var(--primary)] hover:underline"
            onClick={() => {
              setIsSignUp((v) => !v);
              setForm(initialForm);
              setErrors({});
              setShowPassword(false);
            }}
            disabled={isSubmitting}
          >
            {isSignUp ? "Sign In" : "Sign Up"}
          </button>
        </div>
      </div>
    </div>
  );
}
