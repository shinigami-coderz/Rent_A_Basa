'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';

interface NavbarProps {
  authAction?: 'signIn' | 'signOut';
}

export default function Navbar({ authAction = 'signIn' }: NavbarProps) {
  const pathname = usePathname();

  const isListingsActive = pathname === '/listings';
  const isAgreementActive = pathname === '/agreement';

  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="w-full bg-[#f6f3ec]/90 border-b border-[#e8e3d6]/50 sticky top-0 z-40 backdrop-blur-md transition-shadow shadow-sm"
    >
      <div className="max-w-310 mx-auto px-6 sm:px-10 py-5 sm:py-6 flex flex-wrap items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link
          href="/listings"
          className="font-serif text-[26px] font-semibold text-[#0e6b57] hover:opacity-85 transition-opacity inline-flex items-baseline gap-1.5"
        >
          <span>Rent_A_Basa</span>
          <span className="text-[17px] text-[#14231f] font-normal tracking-normal">ভাড়া</span>
        </Link>

        {/* Navigation Links */}
        <nav className="flex flex-wrap items-center gap-5 sm:gap-7 text-[15px] font-medium text-[#14231f]">
          <Link
            href="/"
            className="hover:text-[#0e6b57] transition-colors"
          >
            Home
          </Link>
          <Link
            href="/listings"
            className={`transition-all ${
              isListingsActive
                ? 'font-semibold text-[#0e6b57]'
                : 'hover:text-[#0e6b57]'
            }`}
          >
            Find a home
          </Link>
          <Link
            href="/agreement"
            className={`transition-all ${
              isAgreementActive
                ? 'font-semibold text-[#0e6b57]'
                : 'hover:text-[#0e6b57]'
            }`}
          >
            Agreement
          </Link>

          {/* Reserved sections managed by other developer */}
          <span
            className="text-[#52625c]/50 cursor-not-allowed select-none text-sm"
            title="Managed by another developer"
          >
            Community
          </span>
          <span
            className="text-[#52625c]/50 cursor-not-allowed select-none text-sm"
            title="Managed by another developer"
          >
            Profile
          </span>

          {authAction === 'signIn' ? (
            <Button
              variant="dark"
              size="default"
              className="px-5 py-2.5 h-11 text-sm font-medium"
            >
              Sign in
            </Button>
          ) : (
            <Button
              variant="dark"
              size="default"
              className="px-5 py-2.5 h-11 text-sm font-medium"
            >
              Sign out
            </Button>
          )}
        </nav>
      </div>
    </motion.header>
  );
}
