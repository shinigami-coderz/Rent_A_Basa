import { Navbar, Footer } from "@/components/layout";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#14231f]">
      <Navbar />
      <main className="flex-1 max-w-[860px] w-full mx-auto px-6 sm:px-10 py-14">
        <div className="bg-white border border-[#e8e3d6] rounded-[32px] p-8 sm:p-12 shadow-xs space-y-5">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#14231f]">
            Privacy Policy
          </h1>
          <p className="text-sm text-[#52625c] leading-relaxed">
            Rent_A_Basa is a rental recordkeeping and evidence platform. Personal information such as your name, email, phone number, and encrypted National ID (NID) verification records are stored strictly off-chain and are never written to any public blockchain.
          </p>
          <p className="text-sm text-[#52625c] leading-relaxed">
            Only cryptographic hashes, pseudonymous wallet addresses, and non-PII agreement status markers are anchored on Ethereum Sepolia Testnet for tamper-evident verification.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
