"use client";
import React, { useState, useRef, useEffect, Suspense } from "react";
import { useTheme } from "@/context/ThemeContext";
import { useSearchParams, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useUI } from '@/hooks/useUI';

function VerifyOTPPageInner() {
  const { theme } = useTheme();
  const { isMobile } = useUI();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { verifyOTP, resendOTP, isLoading, error: authError, clearAuthError } = useAuth();
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [resentMsg, setResentMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const email = searchParams.get("email") || "";
  const reason = searchParams.get("reason") || "";

  // Auto-submit when all 6 OTP boxes are filled
  useEffect(() => {
    if (otp.every(d => d !== "") && !isSubmitting && !isLoading && !isResending) {
      handleSubmitAuto();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  const handleChange = (idx: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[idx] = value;
    setOtp(newOtp);
    setError("");
    if (authError) clearAuthError();
    if (value && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await handleSubmitAuto();
  };

  // For auto-submit
  const handleSubmitAuto = async () => {
    if (isSubmitting || isLoading || isResending) return;
    if (otp.some(d => d === "")) {
      setError("Please enter the 6-digit code");
      return;
    }
    if (!email) {
      setError("Missing email. Please go back and try again.");
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      await verifyOTP({ email, otp: otp.join("") });
      router.push("/chat");
    } catch {
      setError(authError || "OTP verification failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      setError("Missing email. Please go back and try again.");
      return;
    }
    setIsResending(true);
    setResentMsg("");
    setError("");
    try {
      await resendOTP({ email });
      setResentMsg("A new OTP has been sent to your email.");
    } catch {
      setError(authError || "Failed to resend OTP");
    } finally {
      setTimeout(() => setIsResending(false), 2000);
    }
  };

  let infoMsg = "";
  if (reason === "not_verified") {
    infoMsg = "User not verified. Please verify your account via OTP.";
  } else if (reason === "signup") {
    infoMsg = "Account created! Please check your email for the OTP.";
  }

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
            Verify OTP
          </h2>
          <p className={`${isMobile ? 'text-sm' : 'text-base'} opacity-80 text-center`} style={{ color: "var(--on-surface-variant)" }}>
            Enter the 6-digit code sent to your email or phone.
          </p>
        </div>
        {infoMsg && (
          <div className="mb-4 p-3 rounded-lg bg-yellow-50 border border-yellow-200">
            <p className="text-sm text-yellow-800 text-center">{infoMsg}</p>
          </div>
        )}
        <form className={`${isMobile ? 'space-y-4' : 'space-y-5'}`} onSubmit={handleSubmit} autoComplete="off">
          <div className={`flex justify-between ${isMobile ? 'gap-1' : 'gap-2'} mb-2`}>
            {otp.map((digit, idx) => (
              <input
                key={idx}
                ref={el => { inputRefs.current[idx] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                className={`${isMobile ? 'w-10 h-10' : 'w-12 h-12'} text-center ${isMobile ? 'text-lg' : 'text-xl'} font-bold rounded-lg border-2 focus:outline-none transition-all ${error ? "border-red-500" : "border-[var(--border)] focus:border-[var(--primary)]"}`}
                style={{ background: "var(--input-background)", color: "var(--on-surface)" }}
                value={digit}
                onChange={e => handleChange(idx, e.target.value)}
                onKeyDown={e => handleKeyDown(idx, e)}
                disabled={isSubmitting || isLoading || isResending}
                autoFocus={idx === 0}
              />
            ))}
          </div>
          {(error || authError) && <p className="text-xs text-red-500 mt-1 text-center">{error || authError}</p>}
          {resentMsg && <p className="text-xs text-green-600 mt-1 text-center">{resentMsg}</p>}
          <button
            type="submit"
            className={`w-full ${isMobile ? 'py-2.5' : 'py-3'} rounded-lg font-semibold ${isMobile ? 'text-base' : 'text-lg'} flex items-center justify-center transition-all mt-2 shadow-md hover:shadow-lg`}
            style={{
              background: "var(--primary)",
              color: "var(--on-primary)",
              opacity: isSubmitting || isLoading || isResending ? 0.7 : 1,
              boxShadow: `0 4px 16px ${theme === 'dark' ? 'rgba(100, 181, 246, 0.15)' : 'rgba(90, 200, 250, 0.15)'}`,
            }}
            disabled={isSubmitting || isLoading || isResending}
          >
            {(isSubmitting || isLoading) ? "Verifying..." : "Verify"}
          </button>
          <div className="flex items-center justify-center mt-4 gap-2">
            <button
              type="button"
              className="text-sm font-semibold text-[var(--primary)] hover:underline"
              onClick={handleResend}
              disabled={isResending || isSubmitting || isLoading}
            >
              {isResending ? "Sending OTP..." : "Resend Code"}
            </button>
            <button
              type="button"
              className="text-sm font-semibold text-[var(--primary)] hover:underline"
              onClick={() => { setOtp(["", "", "", "", "", ""]); setError(""); if (authError) clearAuthError(); }}
              disabled={isSubmitting || isLoading || isResending}
            >
              Clear
            </button>
          </div>
        </form>
        <div className="flex items-center justify-center mt-6">
          <button
            type="button"
            className="text-sm font-semibold text-[var(--primary)] hover:underline"
            onClick={() => { router.push('/auth'); }}
            disabled={isSubmitting || isLoading || isResending}
          >
            Back to Sign In
          </button>
        </div>
      </div>
    </div>
  );
}

export default function VerifyOTPPage() {
  return (
    <Suspense>
      <VerifyOTPPageInner />
    </Suspense>
  );
}
