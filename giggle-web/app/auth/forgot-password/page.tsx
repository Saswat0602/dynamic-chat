"use client";
import React, { useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const { theme } = useTheme();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    if (!email.trim()) return "Email required";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return "Invalid email";
    return "";
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setIsSubmitting(true);
    console.log("[ForgotPasswordPage] Form submitted with email:", email);
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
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
            Forgot Password
          </h2>
          <p className="text-base opacity-80 text-center" style={{ color: "var(--on-surface-variant)" }}>
            Enter your email address and we&apos;ll send you a code to reset your password.
          </p>
        </div>
        {submitted ? (
          <div className="text-center py-8">
            <p className="text-lg font-semibold mb-2" style={{ color: "var(--primary)" }}>
              Check your email!
            </p>
            <p className="text-base opacity-80" style={{ color: "var(--on-surface-variant)" }}>
              If an account exists, a reset link/code has been sent.
            </p>
            <Link
              href="/auth"
              className="mt-6 text-sm font-semibold text-[var(--primary)] hover:underline"
            >
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form className="space-y-5" onSubmit={handleSubmit} autoComplete="off">
            <div>
              <label className="block text-sm font-semibold mb-1" htmlFor="email" style={{ color: "var(--on-surface-variant)" }}>
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                className={`w-full px-4 py-3 rounded-lg border-2 focus:outline-none transition-all ${error ? "border-red-500" : "border-[var(--border)] focus:border-[var(--primary)]"}`}
                style={{ background: "var(--input-background)", color: "var(--on-surface)" }}
                value={email}
                onChange={e => { setEmail(e.target.value); setError(""); }}
                disabled={isSubmitting}
                autoComplete="username"
              />
              {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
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
              {isSubmitting ? "Sending..." : "Send Reset Code"}
            </button>
            <div className="flex items-center justify-center mt-4">
              <Link
                href="/auth"
                className="text-sm font-semibold text-[var(--primary)] hover:underline"
                aria-disabled={isSubmitting}
                style={isSubmitting ? { pointerEvents: 'none', opacity: 0.5 } : {}}
              >
                Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
