import { Navbar, Footer } from "@/components/layout";

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#14231f]">
      <Navbar />
      <main className="flex-1 max-w-[860px] w-full mx-auto px-6 sm:px-10 py-14">
        <div className="bg-white border border-[#e8e3d6] rounded-[32px] p-8 sm:p-12 shadow-xs space-y-5">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#14231f]">
            Terms of Use
          </h1>
          <p className="text-sm text-[#52625c] leading-relaxed">
            Rent_A_Basa provides digital tenancy recordkeeping, condition logs, and deposit settlement tracking for Bangladesh. It is not a payment processor, escrow service, or provider of legal advice.
          </p>
          <p className="text-sm text-[#52625c] leading-relaxed">
            All rent and security deposit payments occur directly between landlord and tenant. Locked agreements, confirmed condition logs, and settled deductions are immutable once finalized.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
