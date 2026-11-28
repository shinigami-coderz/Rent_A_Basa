"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Mail, CheckCircle2, RefreshCw, ArrowRight } from "lucide-react";
import { authService } from "@/services/authService";
import { ApiError } from "@/lib/apiClient";
import { resolveSafeNextPath } from "@/lib/safeRedirect";

const RESEND_COOLDOWN_SECONDS = 120;

export function VerifyEmailForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [nextPath, setNextPath] = useState("/profile");
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN_SECONDS);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [verified, setVerified] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const handleSuccessRedirect = useCallback(
    (target: string) => {
      setVerified(true);
      setErrorMessage("");
      setTimeout(() => {
        router.push(target);
      }, 900);
    },
    [router]
  );

  // Read query params (?email, ?token, ?next) & auto-verify if ?token= is present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get("email") || "";
    const tokenParam = params.get("token");
    const safeNext = resolveSafeNextPath(params.get("next"));
    setNextPath(safeNext);

    if (emailParam) {
      setEmail(emailParam);
    } else {
      authService
        .getCurrentUser()
        .then((u) => {
          if (u?.email) setEmail(u.email);
        })
        .catch(() => undefined);
    }

    if (tokenParam) {
      setIsVerifying(true);
      authService
        .verifyEmailWithToken(tokenParam)
        .then(() => {
          handleSuccessRedirect(safeNext);
        })
        .catch((err) => {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Verification link is invalid or expired."
          );
        })
        .finally(() => setIsVerifying(false));
    }
  }, [handleSuccessRedirect]);

  // 2-minute countdown timer for Resend button
  useEffect(() => {
    if (secondsLeft <= 0 || verified) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, verified]);

  // Poll verification status so clicking the email button in another tab auto-redirects here
  useEffect(() => {
    if (verified) return;
    const poll = setInterval(async () => {
      const status = await authService.getVerificationStatus();
      if (status?.emailVerified) {
        handleSuccessRedirect(nextPath);
      }
    }, 3000);
    return () => clearInterval(poll);
  }, [verified, nextPath, handleSuccessRedirect]);

  const submitCode = async (codeValue: string) => {
    if (!email.trim()) {
      setErrorMessage("Please enter your registered email address.");
      return;
    }
    if (!/^\d{6}$/.test(codeValue)) {
      setErrorMessage("Please enter all 6 digits of your verification code.");
      return;
    }

    setErrorMessage("");
    setInfoMessage("");
    setIsVerifying(true);
    try {
      await authService.verifyEmailWithCode(email, codeValue);
      handleSuccessRedirect(nextPath);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError || error instanceof Error
          ? error.message
          : "Verification failed. Please check the code and try again."
      );
    } finally {
      setIsVerifying(false);
    }
  };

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

    const joined = next.join("");
    if (joined.length === 6 && next.every((d) => d !== "") && email.trim()) {
      submitCode(joined);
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
    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
    if (pasted.length === 6 && email.trim()) {
      submitCode(pasted);
    }
  };

  const handleResend = async () => {
    if (secondsLeft > 0 || isResending) return;
    if (!email.trim()) {
      setErrorMessage("Please enter your email address first to resend.");
      return;
    }

    setErrorMessage("");
    setInfoMessage("");
    setIsResending(true);
    try {
      const res = await authService.resendVerification(email);
      setInfoMessage(res.message || "A new verification code has been sent.");
      setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      if (error instanceof ApiError && error.code === "ALREADY_VERIFIED") {
        handleSuccessRedirect(nextPath);
        return;
      }
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not resend verification email."
      );
    } finally {
      setIsResending(false);
    }
  };

  const formattedTimer = `${Math.floor(secondsLeft / 60)}:${String(
    secondsLeft % 60
  ).padStart(2, "0")}`;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitCode(digits.join(""));
      }}
      className="flex flex-col gap-5 text-left"
    >
      {/* Non-editable Email Display */}
      <div>
        <span className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
          Verification sent to
        </span>
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] text-sm font-medium text-[#14231f]">
          <Mail className="w-4 h-4 text-[#0e6b57] shrink-0" />
          <span className="truncate">{email || "Loading email..."}</span>
        </div>
      </div>

      {/* 6 Individual Digit Boxes */}
      <div>
        <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-2.5">
          6-Digit Verification Code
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
              disabled={isVerifying || verified}
              aria-label={`Verification digit ${idx + 1}`}
              className="w-full h-12 sm:h-14 text-center text-lg sm:text-xl font-bold rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/30 focus:border-[#0e6b57] text-[#14231f] transition-all"
            />
          ))}
        </div>
        <p className="text-[11.5px] text-[#52625c] mt-2">
          Enter the 6-digit code from your email, or click the confirmation button in your inbox — this page will redirect automatically.
        </p>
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

      {/* Verify Button */}
      <motion.button
        type="submit"
        disabled={isVerifying || verified}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="w-full py-3.5 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white font-semibold text-sm transition-all shadow-sm cursor-pointer disabled:opacity-70 flex items-center justify-center gap-2"
      >
        {isVerifying ? (
          <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : verified ? (
          <>
            <CheckCircle2 className="w-4 h-4" />
            Email verified! Redirecting...
          </>
        ) : (
          <>
            Verify Email
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </motion.button>

      {/* Resend with 2-Minute Countdown */}
      <div className="flex items-center justify-between pt-3 border-t border-[#efeadd] text-xs">
        <span className="text-[#52625c]">Didn’t receive the email?</span>
        {secondsLeft > 0 ? (
          <span className="font-semibold text-[#52625c] tabular-nums">
            Resend in {formattedTimer}
          </span>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending || verified}
            className="inline-flex items-center gap-1.5 font-semibold text-[#0e6b57] hover:underline cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isResending ? "animate-spin" : ""}`}
            />
            {isResending ? "Sending..." : "Resend code"}
          </button>
        )}
      </div>

      <div className="text-center text-xs text-[#52625c]">
        <Link href="/login" className="font-semibold text-[#0e6b57] hover:underline">
          Back to Sign in
        </Link>
      </div>
    </form>
  );
}
