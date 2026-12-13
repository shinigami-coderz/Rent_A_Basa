"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { authService } from "@/services/authService";

interface NavbarProps {
	authAction?: "signIn" | "signOut";
	primaryAction?: "signIn" | "signOut" | "getStarted";
}

function NavbarContent({
	authAction = "signIn",
	primaryAction,
}: NavbarProps) {
	const pathname = usePathname();
	const router = useRouter();
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [signOutError, setSignOutError] = useState<string | null>(null);
	const [signingOut, setSigningOut] = useState(false);

	const actionType = primaryAction ?? authAction;
	const [authChecked, setAuthChecked] = useState(false);
	const [isAuthenticated, setIsAuthenticated] = useState(
		actionType === "signOut"
	);
	const [isAdmin, setIsAdmin] = useState(false);
	const effectiveAction = isAuthenticated ? "signOut" : actionType;

	useEffect(() => {
		let isMounted = true;
		authService
			.getCurrentUser()
			.then((user) => {
				if (isMounted) {
					setIsAuthenticated(Boolean(user));
					setIsAdmin(user?.role === "admin");
					setAuthChecked(true);
				}
			})
			.catch(() => {
				if (isMounted) {
					setIsAuthenticated(false);
					setIsAdmin(false);
					setAuthChecked(true);
				}
			});
		return () => {
			isMounted = false;
		};
	}, [pathname]);

	const handleSignOut = async () => {
		setSignOutError(null);
		setSigningOut(true);
		try {
			await authService.logout();
			setMobileMenuOpen(false);
			router.push("/login");
		} catch (error) {
			setSignOutError(
				error instanceof Error
					? error.message
					: "Could not sign out. Please try again."
			);
		} finally {
			setSigningOut(false);
		}
	};

	const isHomeActive = pathname === "/";
	const isListingsActive = pathname?.startsWith("/listings");
	const isAgreementActive = pathname?.startsWith("/agreement");
	const isCommunityActive = pathname?.startsWith("/community");
	const isProfileActive = pathname?.startsWith("/profile");

	return (
		<motion.header
			initial={{ opacity: 0, y: -12 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
			className="w-full bg-[#f6f3ec]/95 border-b border-[#e8e3d6]/60 sticky top-0 z-40 backdrop-blur-md transition-shadow shadow-xs"
		>
			<div className="max-w-[1240px] mx-auto px-6 sm:px-10 py-4 sm:py-5 flex items-center justify-between gap-4">
				{/* Brand Logo */}
				<Link
					href="/"
					className="font-serif text-[24px] sm:text-[26px] font-semibold text-[#0e6b57] hover:opacity-85 transition-opacity inline-flex items-baseline gap-2"
				>
					<span>Rent_A_Basa</span>
				</Link>

				{/* Desktop Navigation Links */}
				<nav className="hidden md:flex items-center gap-6 lg:gap-8 text-[15px] font-medium text-[#14231f]">
					<Link
						href="/"
						className={`transition-colors ${
							isHomeActive
								? "font-semibold text-[#0e6b57]"
								: "hover:text-[#0e6b57]"
						}`}
					>
						Home
					</Link>
					<Link
						href="/listings"
						className={`transition-colors ${
							isListingsActive
								? "font-semibold text-[#0e6b57]"
								: "hover:text-[#0e6b57]"
						}`}
					>
						Find a home
					</Link>
					<Link
						href="/agreement"
						className={`transition-colors ${
							isAgreementActive
								? "font-semibold text-[#0e6b57]"
								: "hover:text-[#0e6b57]"
						}`}
					>
						Agreement
					</Link>
					<Link
						href="/community"
						className={`transition-colors ${
							isCommunityActive
								? "font-semibold text-[#0e6b57]"
								: "hover:text-[#0e6b57]"
						}`}
					>
						Community
					</Link>
					{isAuthenticated && (
						<Link
							href="/profile"
							className={`transition-colors ${
								isProfileActive
									? "font-semibold text-[#0e6b57]"
									: "hover:text-[#0e6b57]"
							}`}
						>
							Profile
						</Link>
					)}
					{isAdmin && (
						<Link
							href="/admin/verifications"
							className={`transition-colors ${
								pathname?.startsWith("/admin")
									? "font-semibold text-[#0e6b57]"
									: "hover:text-[#0e6b57]"
							}`}
						>
							Admin
						</Link>
					)}

					{!authChecked ? (
						<span className="inline-block w-24 h-11 rounded-full bg-[#efeadd] animate-shimmer" />
					) : effectiveAction === "getStarted" ? (
						<Link
							href="/login"
							className="inline-flex items-center justify-center px-6 py-2.5 h-11 text-sm font-medium rounded-full bg-[#14231f] hover:bg-[#233832] text-[#f6f3ec] transition-colors"
						>
							Get started
						</Link>
					) : effectiveAction === "signOut" ? (
						<Button
							type="button"
							onClick={handleSignOut}
							disabled={signingOut}
							variant="dark"
							size="default"
							className="px-5 py-2.5 h-11 text-sm font-medium cursor-pointer disabled:opacity-60"
						>
							{signingOut ? "Signing out..." : "Sign out"}
						</Button>
					) : (
						<Link
							href="/login"
							className="inline-flex items-center justify-center px-6 py-2.5 h-11 text-sm font-medium rounded-full bg-[#14231f] hover:bg-[#233832] text-[#f6f3ec] transition-colors"
						>
							Sign in
						</Link>
					)}
				</nav>

				{/* Mobile Hamburger Button */}
				<button
					type="button"
					onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
					className="md:hidden p-2 text-[#14231f] hover:text-[#0e6b57] focus:outline-hidden"
					aria-label="Toggle Navigation Menu"
				>
					{mobileMenuOpen ? (
						<X className="w-6 h-6" />
					) : (
						<Menu className="w-6 h-6" />
					)}
				</button>
			</div>

			{/* Sign out error banner */}
			{signOutError && (
				<div className="bg-[#fbe3da] text-[#9b3a1e] text-xs px-6 py-2 flex items-center justify-center gap-3">
					<span>{signOutError}</span>
					<button
						type="button"
						onClick={handleSignOut}
						disabled={signingOut}
						className="font-semibold underline cursor-pointer"
					>
						Retry
					</button>
				</div>
			)}

			{/* Mobile Dropdown Menu */}
			<AnimatePresence>
				{mobileMenuOpen && (
					<motion.div
						initial={{ opacity: 0, height: 0 }}
						animate={{ opacity: 1, height: "auto" }}
						exit={{ opacity: 0, height: 0 }}
						className="md:hidden border-t border-[#e8e3d6] bg-[#f6f3ec] px-6 py-4 flex flex-col gap-4 text-base font-medium"
					>
						<Link
							href="/"
							onClick={() => setMobileMenuOpen(false)}
							className={`py-1.5 ${
								isHomeActive
									? "font-semibold text-[#0e6b57]"
									: "text-[#14231f]"
							}`}
						>
							Home
						</Link>
						<Link
							href="/listings"
							onClick={() => setMobileMenuOpen(false)}
							className={`py-1.5 ${
								isListingsActive
									? "font-semibold text-[#0e6b57]"
									: "text-[#14231f]"
							}`}
						>
							Find a home
						</Link>
						<Link
							href="/agreement"
							onClick={() => setMobileMenuOpen(false)}
							className={`py-1.5 ${
								isAgreementActive
									? "font-semibold text-[#0e6b57]"
									: "text-[#14231f]"
							}`}
						>
							Agreement
						</Link>
						<Link
							href="/community"
							onClick={() => setMobileMenuOpen(false)}
							className={`py-1.5 ${
								isCommunityActive
									? "font-semibold text-[#0e6b57]"
									: "text-[#14231f]"
							}`}
						>
							Community
						</Link>
						{isAuthenticated && (
							<Link
								href="/profile"
								onClick={() => setMobileMenuOpen(false)}
								className={`py-1.5 ${
									isProfileActive
										? "font-semibold text-[#0e6b57]"
										: "text-[#14231f]"
								}`}
							>
								Profile
							</Link>
						)}
						{isAdmin && (
							<Link
								href="/admin/verifications"
								onClick={() => setMobileMenuOpen(false)}
								className={`py-1.5 ${
									pathname?.startsWith("/admin")
										? "font-semibold text-[#0e6b57]"
										: "text-[#14231f]"
								}`}
							>
								Admin
							</Link>
						)}

						<div className="pt-2 border-t border-[#e8e3d6]/60">
							{effectiveAction === "getStarted" ? (
								<Link
									href="/login"
									onClick={() => setMobileMenuOpen(false)}
									className="block w-full"
								>
									<Button
										variant="dark"
										size="default"
										className="w-full py-2.5 h-11 text-sm font-medium rounded-full bg-[#14231f] hover:bg-[#233832] text-[#f6f3ec]"
									>
										Get started
									</Button>
								</Link>
							) : effectiveAction === "signOut" ? (
								<Button
									type="button"
									onClick={handleSignOut}
									disabled={signingOut}
									variant="dark"
									size="default"
									className="w-full py-2.5 h-11 text-sm font-medium rounded-full cursor-pointer disabled:opacity-60"
								>
									{signingOut ? "Signing out..." : "Sign out"}
								</Button>
							) : (
								<Link
									href="/login"
									onClick={() => setMobileMenuOpen(false)}
									className="block w-full"
								>
									<Button
										variant="dark"
										size="default"
										className="w-full py-2.5 h-11 text-sm font-medium rounded-full"
									>
										Sign in
									</Button>
								</Link>
							)}
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</motion.header>
	);
}

function NavbarFallback({
	authAction = "signIn",
	primaryAction,
}: NavbarProps) {
	const actionType = primaryAction ?? authAction;

	return (
		<header className="w-full bg-[#f6f3ec]/95 border-b border-[#e8e3d6]/60 sticky top-0 z-40 backdrop-blur-md shadow-xs">
			<div className="max-w-[1240px] mx-auto px-6 sm:px-10 py-4 sm:py-5 flex items-center justify-between gap-4">
				<Link
					href="/"
					className="font-serif text-[24px] sm:text-[26px] font-semibold text-[#0e6b57] hover:opacity-85 transition-opacity inline-flex items-baseline gap-2"
				>
					<span>Rent_A_Basa</span>
				</Link>

				<nav className="hidden md:flex items-center gap-6 lg:gap-8 text-[15px] font-medium text-[#14231f]">
					<Link href="/" className="hover:text-[#0e6b57] transition-colors">
						Home
					</Link>
					<Link href="/listings" className="hover:text-[#0e6b57] transition-colors">
						Find a home
					</Link>
					<Link href="/agreement" className="hover:text-[#0e6b57] transition-colors">
						Agreement
					</Link>
					<Link href="/community" className="hover:text-[#0e6b57] transition-colors">
						Community
					</Link>
					{actionType === "signOut" && (
						<Link href="/profile" className="hover:text-[#0e6b57] transition-colors">
							Profile
						</Link>
					)}

					{actionType === "getStarted" ? (
						<Link href="/login">
							<Button
								variant="dark"
								size="default"
								className="px-6 py-2.5 h-11 text-sm font-medium rounded-full bg-[#14231f] hover:bg-[#233832] text-[#f6f3ec]"
							>
								Get started
							</Button>
						</Link>
					) : actionType === "signOut" ? (
						<Link href="/login">
							<Button
								variant="dark"
								size="default"
								className="px-5 py-2.5 h-11 text-sm font-medium"
							>
								Sign out
							</Button>
						</Link>
					) : (
						<Link href="/login">
							<Button
								variant="dark"
								size="default"
								className="px-5 py-2.5 h-11 text-sm font-medium"
							>
								Sign in
							</Button>
						</Link>
					)}
				</nav>

				<button
					type="button"
					className="md:hidden p-2 text-[#14231f] hover:text-[#0e6b57] focus:outline-hidden"
					aria-label="Toggle Navigation Menu"
				>
					<Menu className="w-6 h-6" />
				</button>
			</div>
		</header>
	);
}

export default function Navbar(props: NavbarProps) {
	return (
		<Suspense fallback={<NavbarFallback {...props} />}>
			<NavbarContent {...props} />
		</Suspense>
	);
}

