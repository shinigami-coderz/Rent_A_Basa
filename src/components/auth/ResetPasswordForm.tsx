"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { authService } from "@/services/authService";
import { ApiError } from "@/lib/apiClient";

const RESEND_COOLDOWN_SECONDS = 120;

export function ResetPasswordForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [hasEmailParam, setHasEmailParam] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN_SECONDS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get("email") || "";
    const tokenParam = params.get("token");
    if (emailParam) {
      setEmail(emailParam);
      setHasEmailParam(true);
    }
    if (tokenParam) {
      setToken(tokenParam);
    }
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0 || success || token) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, success, token]);

  const handleDigitChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }
    const next = [...digits];
    next[index] = cleaned.slice(-1);
    setDigits(next);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setDigits(next);
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleResend = async () => {
    if (secondsLeft > 0 || isResending || !email.trim()) return;
    setErrorMessage("");
    setInfoMessage("");
    setIsResending(true);
    try {
      const res = await authService.forgotPassword(email);
      setInfoMessage(res.message || "A new reset code has been sent.");
      setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not resend reset code."
      );
    } finally {
      setIsResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setInfoMessage("");

    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match. Please re-enter your password.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (token) {
        await authService.resetPasswordWithToken(token, newPassword);
      } else {
        const code = digits.join("");
        if (!/^\d{6}$/.test(code)) {
          setErrorMessage("Please enter all 6 digits of your reset code.");
          setIsSubmitting(false);
          return;
        }
        await authService.resetPasswordWithCode(email, code, newPassword);
      }
      setSuccess(true);
      setTimeout(() => {
        router.push("/login");
      }, 900);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError || error instanceof Error
          ? error.message
          : "Password reset failed. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const formattedTimer = `${Math.floor(secondsLeft / 60)}:${String(
    secondsLeft % 60
  ).padStart(2, "0")}`;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-left">
      {!token && (
        <>
          <div>
            <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
              Reset code sent to
            </label>
            {hasEmailParam ? (
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] text-sm font-medium text-[#14231f]">
                <Mail className="w-4 h-4 text-[#0e6b57] shrink-0" />
                <span className="truncate">{email}</span>
              </div>
            ) : (
              <div className="relative">
                <Mail className="w-4 h-4 text-[#52625c] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f]"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-2">
              6-Digit Reset Code
            </label>
            <div className="grid grid-cols-6 gap-2 sm:gap-3">
              {digits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={idx === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={handlePaste}
                  disabled={isSubmitting || success}
                  aria-label={`Reset digit ${idx + 1}`}
                  className="w-full h-12 sm:h-14 text-center text-lg sm:text-xl font-bold rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/30 focus:border-[#0e6b57] text-[#14231f] transition-all"
                />
              ))}
            </div>
          </div>
        </>
      )}

      {/* New Password */}
      <div>
        <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
          New Password
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 text-[#52625c] absolute left-3.5 top-3.5" />
          <input
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 8 chars, 1 uppercase, 1 number"
            className="w-full text-sm pl-10 pr-10 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f]"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3.5 top-3 text-[#52625c] hover:text-[#14231f] cursor-pointer"
            aria-label="Toggle new password visibility"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Confirm New Password */}
      <div>
        <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
          Confirm New Password
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 text-[#52625c] absolute left-3.5 top-3.5" />
          <input
            type={showConfirmPassword ? "text" : "password"}
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your new password"
            className="w-full text-sm pl-10 pr-10 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f]"
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute right-3.5 top-3 text-[#52625c] hover:text-[#14231f] cursor-pointer"
            aria-label="Toggle confirm password visibility"
          >
            {showConfirmPassword ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {infoMessage && (
        <div className="text-xs text-[#0b5a49] bg-[#dcebe4] p-3 rounded-xl">
          {infoMessage}
        </div>
      )}

      {errorMessage && (
        <div className="text-xs text-[#9b3a1e] bg-[#fbe3da] p-3 rounded-xl">
          {errorMessage}
        </div>
      )}

      <motion.button
        type="submit"
        disabled={isSubmitting || success}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="w-full mt-1 py-3.5 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white font-semibold text-sm transition-all shadow-sm cursor-pointer disabled:opacity-70 flex items-center justify-center gap-2"
      >
        {isSubmitting ? (
          <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : success ? (
          <>
            <CheckCircle2 className="w-4 h-4" />
            Password updated! Redirecting...
          </>
        ) : (
          <>
            Reset password
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </motion.button>

      {!token && (
        <div className="flex items-center justify-between pt-3 border-t border-[#efeadd] text-xs">
          <span className="text-[#52625c]">Didn’t receive the code?</span>
          {secondsLeft > 0 ? (
            <span className="font-semibold text-[#52625c] tabular-nums">
              Resend in {formattedTimer}
            </span>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending || success}
              className="inline-flex items-center gap-1.5 font-semibold text-[#0e6b57] hover:underline cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isResending ? "animate-spin" : ""}`}
              />
              {isResending ? "Sending..." : "Resend code"}
            </button>
          )}
        </div>
      )}

      <div className="text-center text-xs text-[#52625c]">
        <Link href="/login" className="font-semibold text-[#0e6b57] hover:underline">
          Back to Sign in
        </Link>
      </div>
    </form>
  );
}
