import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {
  HeroSection,
  FeaturedHomesSection,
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
        {/* 1. Hero with interactive condition log card tied to mock property */}
        <HeroSection />

        {/* 2. Featured Verified Homes Showcase (connected to mockListings) */}
        <FeaturedHomesSection />

        {/* 3. Problem Statement (Dark section) */}
        <ProblemSection />

        {/* 4. 4-step flow: Find, Agree, Live, Move out */}
        <HowItWorksSection />

        {/* 5. AI-assisted contracts in plain words wired to real mock agreement route */}
        <AiContractsSection />

        {/* 6. Deposit settlement with photographic evidence from mock data */}
        <DepositSettlementSection />

        {/* 7. Tamper-evident on-chain & off-chain trust architecture */}
        <TrustSection />

        {/* 8. Bottom Call to Action */}
        <CallToActionSection />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
