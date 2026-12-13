import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="w-full bg-[#f6f3ec] border-t border-[#e8e3d6]/60">
      <div className="max-w-310 mx-auto px-6 sm:px-10 py-12 flex flex-wrap items-center justify-between gap-4 text-[14px] text-[#52625c]">
        <div>© Rent_A_Basa · Rental records for Bangladesh</div>
        <div className="flex gap-6">
          <Link href="/privacy" className="hover:text-[#14231f] transition-colors">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-[#14231f] transition-colors">
            Terms
          </Link>
          <Link href="/contact" className="hover:text-[#14231f] transition-colors">
            Contact
          </Link>
        </div>
      </div>
    </footer>
  );
}
