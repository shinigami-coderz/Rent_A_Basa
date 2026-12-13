"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { authService } from "@/services/authService";
import { ApiError } from "@/lib/apiClient";
import { resolveSafeNextPath, buildAuthSwitchHref } from "@/lib/safeRedirect";

export function SignupForm() {
  const router = useRouter();
  const [role, setRole] = useState<"tenant" | "landlord">("tenant");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [showDisclaimerDetails, setShowDisclaimerDetails] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [loginHref, setLoginHref] = useState("/login");

  useEffect(() => {
    const nextParam = new URLSearchParams(window.location.search).get("next");
    setLoginHref(buildAuthSwitchHref("/login", nextParam));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    const normalizedPhone = phone.replace(/[\s-]/g, "");
    if (!/^(?:\+?880|0)?1[3-9]\d{8}$/.test(normalizedPhone)) {
      setErrorMessage(
        "Please enter a valid Bangladeshi phone number (e.g. +8801712345678 or 01712345678)."
      );
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match. Please re-enter your password.");
      return;
    }

    if (!disclaimerAccepted) {
      setErrorMessage("You must accept the mandatory onboarding disclaimer to create an account.");
      return;
    }

    setIsLoading(true);
    try {
      await authService.signup({
        name,
        email,
        phone: phone.replace(/[\s-]/g, ""),
        password,
        role,
        disclaimerAccepted,
      });
      setSuccess(true);
      const nextParam =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("next")
          : null;
      const safeNext = resolveSafeNextPath(nextParam, "");
      const verifyParams = new URLSearchParams({ email: email.trim().toLowerCase() });
      if (safeNext) verifyParams.set("next", safeNext);
      router.push(`/verify-email?${verifyParams.toString()}`);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else if (error instanceof Error) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Registration failed. Please check your details and try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-left">
      {/* Role Selector */}
      <div>
        <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-2">
          I want to register as a
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setRole("tenant")}
            className={`py-2.5 px-4 rounded-xl text-xs font-semibold border transition-all cursor-pointer text-center ${
              role === "tenant"
                ? "bg-[#0e6b57] text-white border-[#0e6b57] shadow-xs"
                : "bg-white text-[#14231f] border-[#e1dbc9] hover:bg-[#f6f3ec]"
            }`}
          >
            Tenant
          </button>
          <button
            type="button"
            onClick={() => setRole("landlord")}
            className={`py-2.5 px-4 rounded-xl text-xs font-semibold border transition-all cursor-pointer text-center ${
              role === "landlord"
                ? "bg-[#0e6b57] text-white border-[#0e6b57] shadow-xs"
                : "bg-white text-[#14231f] border-[#e1dbc9] hover:bg-[#f6f3ec]"
            }`}
          >
            Landlord
          </button>
        </div>
      </div>

      {/* Full Name */}
      <div>
        <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
          Full Name
        </label>
        <div className="relative">
          <User className="w-4 h-4 text-[#52625c] absolute left-3.5 top-3.5" />
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Rafiq Hasan"
            className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f] transition-colors"
          />
        </div>
      </div>

      {/* Phone Number */}
      <div>
        <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
          Phone Number
        </label>
        <div className="relative">
          <Phone className="w-4 h-4 text-[#52625c] absolute left-3.5 top-3.5" />
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+880 1712-345678"
            className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f] transition-colors"
          />
        </div>
      </div>

      {/* Email Address */}
      <div>
        <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
          Email Address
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

      {/* Password */}
      <div>
        <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
          Create Password
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 text-[#52625c] absolute left-3.5 top-3.5" />
          <input
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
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

      {/* Confirm Password */}
      <div>
        <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
          Confirm Password
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 text-[#52625c] absolute left-3.5 top-3.5" />
          <input
            type={showConfirmPassword ? "text" : "password"}
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
            className="w-full text-sm pl-10 pr-10 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f] transition-colors"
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

      {/* Mandatory Onboarding Legal Disclaimer Box */}
      <div className="bg-[#f6f3ec] rounded-2xl p-4 border border-[#e1dbc9] mt-1">
        <div className="flex items-start gap-2.5">
          <input
            type="checkbox"
            id="disclaimerCheckbox"
            required
            checked={disclaimerAccepted}
            onChange={(e) => setDisclaimerAccepted(e.target.checked)}
            className="mt-1 rounded border-[#e1dbc9] text-[#0e6b57] focus:ring-[#0e6b57] w-4 h-4 cursor-pointer"
          />
          <label
            htmlFor="disclaimerCheckbox"
            className="text-xs text-[#14231f] leading-normal font-medium cursor-pointer"
          >
            I accept the <strong>Rent_A_Basa Disclaimer & Terms</strong>: this
            is a records tool (not legal advice; no money movement). AI outputs
            are suggestions to confirm, and personal data is never written
            on-chain.
          </label>
        </div>

        <button
          type="button"
          onClick={() => setShowDisclaimerDetails(!showDisclaimerDetails)}
          className="mt-2 text-[11px] font-semibold text-[#0e6b57] hover:underline inline-flex items-center gap-1 cursor-pointer"
        >
          <span>{showDisclaimerDetails ? "Hide full legal statement" : "Read full legal statement"}</span>
          {showDisclaimerDetails ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        <AnimatePresence>
          {showDisclaimerDetails && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-2.5 pt-2.5 border-t border-[#e8e3d6] text-[11.5px] text-[#52625c] leading-relaxed italic"
            >
              “Rent_A_Basa is a records and evidence tool. It does not provide legal
              advice. A smart contract or blockchain record does not replace a
              registered rental agreement or the advice of a qualified legal
              professional. The platform does not hold or transfer money; rent and
              deposits are only recorded. All blockchain activity uses test or
              private networks. AI-generated outputs — extracted terms, contracts
              and photo comparisons — are suggestions that you must review and
              confirm. Personal data is never written to the blockchain.”
            </motion.div>
          )}
        </AnimatePresence>
      </div>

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
        className="w-full mt-1 py-3.5 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white font-semibold text-sm transition-all shadow-sm cursor-pointer disabled:opacity-70 flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : success ? (
          <>
            <CheckCircle2 className="w-4 h-4" />
            Account created! Redirecting...
          </>
        ) : (
          <>
            Create account
            <ArrowRight className="w-4 h-4" />
          </>
        )}
      </motion.button>

      {/* Switch to Login */}
      <div className="text-center pt-3 border-t border-[#efeadd] text-xs text-[#52625c]">
        Already have an account?{" "}
        <Link
          href={loginHref}
          className="font-semibold text-[#0e6b57] hover:underline"
        >
          Sign in
        </Link>
      </div>
    </form>
  );
}
