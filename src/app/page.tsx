import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {
  HeroSection,
  ProblemSection,
  HowItWorksSection,
  AiContractsSection,
  DepositSettlementSection,
  TrustSection,
  CallToActionSection,
} from "@/components/landing";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f3ec] text-[#14231f]">
      {/* Top Navigation */}
      <Navbar primaryAction="getStarted" />

      {/* Main Landing Page Sections */}
      <main className="flex-1">
        {/* 1. Hero with interactive condition log card */}
        <HeroSection />

        {/* 2. Problem Statement (Dark section) */}
        <ProblemSection />

        {/* 3. 4-step flow: Find, Agree, Live, Move out */}
        <HowItWorksSection />

        {/* 4. AI-assisted contracts in plain words */}
        <AiContractsSection />

        {/* 5. Deposit settlement with photographic evidence */}
        <DepositSettlementSection />

        {/* 6. Tamper-evident on-chain & off-chain trust architecture */}
        <TrustSection />

        {/* 7. Bottom Call to Action */}
        <CallToActionSection />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
