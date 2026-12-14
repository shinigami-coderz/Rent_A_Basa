"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Mail, Lock, Eye, EyeOff, ArrowRight, CheckCircle2 } from "lucide-react";
import { authService } from "@/services/authService";
import { ApiError } from "@/lib/apiClient";
import { resolveSafeNextPath, buildAuthSwitchHref } from "@/lib/safeRedirect";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [signupHref, setSignupHref] = useState("/signup");

  useEffect(() => {
    const nextParam = new URLSearchParams(window.location.search).get("next");
    setSignupHref(buildAuthSwitchHref("/signup", nextParam));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setErrorMessage("");
    setIsLoading(true);
    try {
      await authService.login({ email, password });
      setSuccess(true);
      const nextParam =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("next")
          : null;
      router.push(resolveSafeNextPath(nextParam));
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.code === "EMAIL_VERIFICATION_REQUIRED" || error.status === 403)
      ) {
        const nextParam =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("next")
            : null;
        const safeNext = resolveSafeNextPath(nextParam, "");
        const verifyParams = new URLSearchParams({
          email: email.trim().toLowerCase(),
        });
        if (safeNext) verifyParams.set("next", safeNext);
        router.push(`/verify-email?${verifyParams.toString()}`);
        return;
      }
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Sign in failed. Please check your credentials.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-left">

      {/* Email Input */}
      <div>
        <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
          Email address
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

      {/* Password Input */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-semibold text-[#14231f] uppercase tracking-wider">
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-[#0e6b57] hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Lock className="w-4 h-4 text-[#52625c] absolute left-3.5 top-3.5" />
          <input
            type={showPassword ? "text" : "password"}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            className="w-full text-sm pl-10 pr-10 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f] transition-colors"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3.5 top-3 text-[#52625c] hover:text-[#14231f] cursor-pointer"
            aria-label="Toggle password visibility"
          >
            {showPassword ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Remember Me */}
      <div className="flex items-center gap-2 pt-1">
        <input
          type="checkbox"
          id="rememberMe"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          className="rounded border-[#e1dbc9] text-[#0e6b57] focus:ring-[#0e6b57] w-4 h-4 cursor-pointer"
        />
        <label
          htmlFor="rememberMe"
          className="text-xs text-[#52625c] font-medium cursor-pointer"
        >
          Remember my login on this device
        </label>
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div className="text-xs text-[#9b3a1e] bg-[#fbe3da] p-3 rounded-xl">
          {errorMessage}
        </div>
      )}

      {/* Submit Button */}
      <motion.button
        type="submit"
        disabled={isLoading || success}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className="w-full mt-2 py-3.5 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white font-semibold text-sm transition-all shadow-sm cursor-pointer disabled:opacity-70 flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : success ? (
          <>
            <CheckCircle2 className="w-4 h-4" />
            Signed in! Redirecting...
          </>
        ) : (
          <>
            Sign in
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </motion.button>

      {/* Switch to Signup */}
      <div className="text-center pt-4 border-t border-[#efeadd] text-xs text-[#52625c]">
        Don’t have an account?{" "}
        <Link
          href={signupHref}
          className="font-semibold text-[#0e6b57] hover:underline"
        >
          Create account
        </Link>
      </div>
    </form>
  );
}
