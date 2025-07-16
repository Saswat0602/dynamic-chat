"use client";
import React, { useState, useRef } from "react";
import { useTheme } from "@/context/ThemeContext";

export default function VerifyOTPPage() {
  const { theme } = useTheme();
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resent, setResent] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);


  const handleChange = (idx: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[idx] = value;
    setOtp(newOtp);
    setError("");
    if (value && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (otp.some(d => d === "")) {
      setError("Please enter the 6-digit code");
      return;
    }
    setIsSubmitting(true);
    console.log("[VerifyOTPPage] Form submitted with otp:", otp.join(""));
    setTimeout(() => {
      setIsSubmitting(false);
      alert("Mock submit: OTP verified");
    }, 1000);
  };

  const handleResend = () => {
    setResent(true);
    setTimeout(() => setResent(false), 2000);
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
            Verify OTP
          </h2>
          <p className="text-base opacity-80 text-center" style={{ color: "var(--on-surface-variant)" }}>
            Enter the 6-digit code sent to your email or phone.
          </p>
        </div>
        <form className="space-y-5" onSubmit={handleSubmit} autoComplete="off">
          <div className="flex justify-between gap-2 mb-2">
            {otp.map((digit, idx) => (
              <input
                key={idx}
                ref={el => { inputRefs.current[idx] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                className={`w-12 h-12 text-center text-xl font-bold rounded-lg border-2 focus:outline-none transition-all ${error ? "border-red-500" : "border-[var(--border)] focus:border-[var(--primary)]"}`}
                style={{ background: "var(--input-background)", color: "var(--on-surface)" }}
                value={digit}
                onChange={e => handleChange(idx, e.target.value)}
                onKeyDown={e => handleKeyDown(idx, e)}
                disabled={isSubmitting}
                autoFocus={idx === 0}
              />
            ))}
          </div>
          {error && <p className="text-xs text-red-500 mt-1 text-center">{error}</p>}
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
            {isSubmitting ? "Verifying..." : "Verify"}
          </button>
          <div className="flex items-center justify-center mt-4 gap-2">
            <button
              type="button"
              className="text-sm font-semibold text-[var(--primary)] hover:underline"
              onClick={handleResend}
              disabled={resent || isSubmitting}
            >
              {resent ? "Code Sent!" : "Resend Code"}
            </button>
            <button
              type="button"
              className="text-sm font-semibold text-[var(--primary)] hover:underline"
              onClick={() => { setOtp(["", "", "", "", "", ""]); setError(""); }}
              disabled={isSubmitting}
            >
              Clear
            </button>
          </div>
        </form>
        <div className="flex items-center justify-center mt-6">
          <button
            type="button"
            className="text-sm font-semibold text-[var(--primary)] hover:underline"
            onClick={() => { /* router.push('/auth') */ }}
            disabled={isSubmitting}
          >
            Back to Sign In
          </button>
        </div>
      </div>
    </div>
  );
}
