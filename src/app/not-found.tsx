import Link from "next/link";
import { Navbar, Footer } from "@/components/layout";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#14231f]">
      <Navbar />
      <main className="flex-1 max-w-[760px] w-full mx-auto px-6 sm:px-10 py-20 flex flex-col items-center justify-center text-center">
        <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#0e6b57] bg-[#dcebe4] px-3.5 py-1 rounded-full mb-4">
          404 · Page Not Found
        </span>
        <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#14231f] mb-4">
          We couldn&apos;t find that page
        </h1>
        <p className="text-sm sm:text-base text-[#52625c] max-w-md mb-8 leading-relaxed">
          The page you requested may have moved or does not exist. Return home or browse verified rental homes across Dhaka.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="px-6 py-3 rounded-full bg-[#14231f] text-[#f6f3ec] text-sm font-semibold hover:bg-[#233832] transition-colors"
          >
            Back to Home
          </Link>
          <Link
            href="/listings"
            className="px-6 py-3 rounded-full border border-[#e1dbc9] bg-white text-[#14231f] text-sm font-semibold hover:bg-[#efeadd] transition-colors"
          >
            Find a Home
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
