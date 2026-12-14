"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Mail, ArrowRight, CheckCircle2 } from "lucide-react";
import { authService } from "@/services/authService";
import { ApiError } from "@/lib/apiClient";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setErrorMessage("");
    setIsLoading(true);
    try {
      await authService.forgotPassword(email);
      setSent(true);
      setTimeout(() => {
        router.push(
          `/reset-password?email=${encodeURIComponent(email.trim().toLowerCase())}`
        );
      }, 600);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError || error instanceof Error
          ? error.message
          : "Could not send password reset email. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-left">
      <div>
        <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
          Registered Email Address
        </label>
        <div className="relative">
          <Mail className="w-4 h-4 text-[#52625c] absolute left-3.5 top-3.5" />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. rafiq@example.com"
            className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f] transition-colors"
          />
        </div>
      </div>

      {errorMessage && (
        <div className="text-xs text-[#9b3a1e] bg-[#fbe3da] p-3 rounded-xl">
          {errorMessage}
        </div>
      )}

      <motion.button
        type="submit"
        disabled={isLoading || sent}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="w-full mt-1 py-3.5 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white font-semibold text-sm transition-all shadow-sm cursor-pointer disabled:opacity-70 flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : sent ? (
          <>
            <CheckCircle2 className="w-4 h-4" />
            Reset code sent! Redirecting...
          </>
        ) : (
          <>
            Send reset code
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </motion.button>

      <div className="text-center pt-3 border-t border-[#efeadd] text-xs text-[#52625c]">
        Remembered your password?{" "}
        <Link href="/login" className="font-semibold text-[#0e6b57] hover:underline">
          Sign in
        </Link>
      </div>
    </form>
  );
}
