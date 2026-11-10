"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Mail, Lock, Eye, EyeOff, ArrowRight, UserCheck, CheckCircle2 } from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleQuickFill = (role: "tenant" | "landlord") => {
    if (role === "tenant") {
      setEmail("rafiq@example.com");
      setPassword("tenantPass123!");
    } else {
      setEmail("karim@example.com");
      setPassword("landlordPass123!");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setIsLoading(true);
    // Simulate authentication delay
    await new Promise((resolve) => setTimeout(resolve, 600));
    setIsLoading(false);
    setSuccess(true);

    setTimeout(() => {
      router.push("/profile");
    }, 400);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-left">
      {/* Demo Credentials Quick-Fill Chips */}
      <div className="bg-[#f6f3ec] rounded-2xl p-3 border border-[#efeadd] mb-1">
        <div className="text-[11px] font-semibold text-[#52625c] uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <UserCheck className="w-3.5 h-3.5 text-[#0e6b57]" />
          <span>Quick Demo Logins</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleQuickFill("tenant")}
            className="flex-1 text-xs font-semibold py-1.5 px-3 rounded-lg bg-white border border-[#e1dbc9] hover:border-[#0e6b57] text-[#14231f] transition-all cursor-pointer truncate shadow-2xs"
          >
            Tenant (Rafiq)
          </button>
          <button
            type="button"
            onClick={() => handleQuickFill("landlord")}
            className="flex-1 text-xs font-semibold py-1.5 px-3 rounded-lg bg-white border border-[#e1dbc9] hover:border-[#0e6b57] text-[#14231f] transition-all cursor-pointer truncate shadow-2xs"
          >
            Landlord (Mr. Karim)
          </button>
        </div>
      </div>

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
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              alert("Password reset instructions sent to your email.");
            }}
            className="text-xs font-medium text-[#0e6b57] hover:underline"
          >
            Forgot password?
          </a>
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
          href="/signup"
          className="font-semibold text-[#0e6b57] hover:underline"
        >
          Create account
        </Link>
      </div>
    </form>
  );
}
