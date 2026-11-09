'use client';

import { useState, useEffect, useMemo } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

import { AgreementHeader } from '@/components/agreement/AgreementHeader';
import { BlockchainAnchoredBanner } from '@/components/agreement/BlockchainAnchoredBanner';
import { PartiesCard } from '@/components/agreement/PartiesCard';
import { PropertyCard } from '@/components/agreement/PropertyCard';
import { TermRentCard } from '@/components/agreement/TermRentCard';
import { RentIncrementCard } from '@/components/agreement/RentIncrementCard';
import { UtilitiesRulesCard } from '@/components/agreement/UtilitiesRulesCard';
import { ConditionsCard } from '@/components/agreement/ConditionsCard';
import { AgreementSummaryCard } from '@/components/agreement/AgreementSummaryCard';

import { agreementService, initialAgreementState } from '@/services/agreementService';
import { RentalAgreementState } from '@/types';

export default function AgreementPage() {
  // Service-driven agreement state (ready for backend connection)
  const [agreement, setAgreement] = useState<RentalAgreementState>(initialAgreementState);

  // Form UI states
  const [isAcknowledged, setIsAcknowledged] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [tenantSigned, setTenantSigned] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [saveStatusMessage, setSaveStatusMessage] = useState<string | null>(null);
  const [blockchainHash, setBlockchainHash] = useState<string | null>(null);

  // Load initial agreement data from service
  useEffect(() => {
    let isMounted = true;
    agreementService.getAgreement().then((data) => {
      if (isMounted) {
        setAgreement(data);
        setIsLocked(data.isLocked);
        setTenantSigned(data.tenantSigned);
        if (data.blockchainTxHash) setBlockchainHash(data.blockchainTxHash);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // Helper to update specific fields in agreement state
  const updateField = <K extends keyof RentalAgreementState>(
    field: K,
    value: RentalAgreementState[K]
  ) => {
    if (isLocked) return;
    setAgreement((prev) => ({ ...prev, [field]: value }));
  };

  // Helper for utility toggles
  const toggleUtility = (key: keyof RentalAgreementState['utilities']) => {
    if (isLocked) return;
    setAgreement((prev) => ({
      ...prev,
      utilities: { ...prev.utilities, [key]: !prev.utilities[key] },
    }));
  };

  // Helper for house rules toggles
  const toggleRule = (key: keyof RentalAgreementState['houseRules']) => {
    if (isLocked) return;
    setAgreement((prev) => ({
      ...prev,
      houseRules: { ...prev.houseRules, [key]: !prev.houseRules[key] },
    }));
  };

  // Helper for conditions toggle
  const toggleCondition = (id: string) => {
    if (isLocked) return;
    setAgreement((prev) => ({
      ...prev,
      conditions: prev.conditions.map((c) =>
        c.id === id ? { ...c, accepted: !c.accepted } : c
      ),
    }));
  };

  // Dynamic increment preview sentence based on rent-schedule-check
  const incrementExplanation = useMemo(() => {
    const { incrementType, monthlyRent, increaseAmount, increasePercentage, firstIncreaseDate, repeatEveryMonths } =
      agreement;

    if (incrementType === 'never') {
      return `The monthly rent remains fixed at ৳ ${monthlyRent.toLocaleString()} for the entire lease term.`;
    }
    if (incrementType === 'fixed') {
      const nextRent = monthlyRent + Number(increaseAmount || 0);
      return `Rent starts at ৳ ${monthlyRent.toLocaleString()}. First increase of ৳ ${Number(
        increaseAmount || 0
      ).toLocaleString()} takes effect on ${firstIncreaseDate} (new rent: ৳ ${nextRent.toLocaleString()}), recurring every ${repeatEveryMonths} months.`;
    }
    if (incrementType === 'percentage') {
      const pct = Number(increasePercentage || 0);
      const nextRent = Math.round(monthlyRent * (1 + pct / 100));
      return `Rent starts at ৳ ${monthlyRent.toLocaleString()}. Increases by ${pct}% on ${firstIncreaseDate} (new rent: ৳ ${nextRent.toLocaleString()}), recurring every ${repeatEveryMonths} months.`;
    }
    return '';
  }, [agreement]);

  // Handle Save Draft via Service Layer
  const handleSaveDraft = async () => {
    try {
      const result = await agreementService.saveDraft(agreement);
      if (result.success) {
        setSaveStatusMessage('Draft saved successfully');
        setTimeout(() => setSaveStatusMessage(null), 3000);
      }
    } catch {
      setSaveStatusMessage('Failed to save draft');
    }
  };

  // Handle Blockchain Finalization via Service Layer
  const handleFinalize = async () => {
    if (!isAcknowledged) {
      alert('Please check the acknowledgment box stating you understand the terms are final.');
      return;
    }
    setIsFinalizing(true);
    try {
      const result = await agreementService.finalizeAndLock(agreement);
      if (result.success) {
        setIsLocked(true);
        setTenantSigned(true);
        if (result.txHash) setBlockchainHash(result.txHash);
        setSaveStatusMessage('Agreement locked & anchored on blockchain');
        setTimeout(() => setSaveStatusMessage(null), 4000);
      }
    } finally {
      setIsFinalizing(false);
    }
  };

  // Handle Add Condition
  const handleAddCondition = () => {
    if (isLocked) return;
    const title = prompt('Enter condition title (e.g. Painting handover status):');
    if (!title) return;
    const desc = prompt('Enter condition description:') || '';
    const newCond = {
      id: `cond-custom-${Date.now()}`,
      title,
      description: desc,
      required: false,
      accepted: true,
      stage: 'during_tenancy' as const,
    };
    setAgreement((prev) => ({
      ...prev,
      conditions: [...prev.conditions, newCond],
    }));
  };

  return (
    <div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col font-sans">
      <Navbar authAction="signIn" />

      {/* Modular Header */}
      <AgreementHeader
        propertyAddress={agreement.propertyAddress}
        isLocked={isLocked}
        saveStatusMessage={saveStatusMessage}
        onSaveDraft={handleSaveDraft}
        onPreviewPdf={() => alert('PDF preview generation invoked (server-side PDF generator).')}
      />

      {/* Modular Blockchain Anchored Banner */}
      <BlockchainAnchoredBanner
        isLocked={isLocked}
        blockchainHash={blockchainHash}
      />

      {/* Main Content Layout: Form Left, Sticky Summary Right */}
      <div className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 pb-28 flex flex-wrap md:flex-nowrap gap-8 items-start flex-1">
        {/* Left Form Column (Cards 1 to 6) */}
        <div className="flex-1 min-w-0 md:min-w-[560px] flex flex-col gap-7">
          <PartiesCard
            isLocked={isLocked}
            landlordName={agreement.landlordName}
            landlordPhone={agreement.landlordPhone}
            landlordEmail={agreement.landlordEmail}
            tenantName={agreement.tenantName}
            tenantPhone={agreement.tenantPhone}
            tenantEmail={agreement.tenantEmail}
            onChangeField={(field, val) => updateField(field as keyof RentalAgreementState, val)}
          />

          <PropertyCard
            isLocked={isLocked}
            propertyAddress={agreement.propertyAddress}
            floorUnit={agreement.floorUnit}
            propertyType={agreement.propertyType}
            bedrooms={agreement.bedrooms}
            onChangeField={(field, val) => updateField(field as keyof RentalAgreementState, val)}
          />

          <TermRentCard
            isLocked={isLocked}
            startDate={agreement.startDate}
            durationMonths={agreement.durationMonths}
            monthlyRent={agreement.monthlyRent}
            securityDeposit={agreement.securityDeposit}
            rentDueDay={agreement.rentDueDay}
            paymentMethod={agreement.paymentMethod}
            lateFeePerDay={agreement.lateFeePerDay}
            noticePeriodDays={agreement.noticePeriodDays}
            onChangeField={(field, val) => updateField(field as keyof RentalAgreementState, val)}
          />

          <RentIncrementCard
            isLocked={isLocked}
            incrementType={agreement.incrementType}
            increaseAmount={agreement.increaseAmount}
            increasePercentage={agreement.increasePercentage}
            repeatEveryMonths={agreement.repeatEveryMonths}
            firstIncreaseDate={agreement.firstIncreaseDate}
            rentCap={agreement.rentCap}
            incrementExplanation={incrementExplanation}
            onChangeIncrementType={(type) => updateField('incrementType', type)}
            onChangeField={(field, val) => updateField(field as keyof RentalAgreementState, val)}
          />

          <UtilitiesRulesCard
            isLocked={isLocked}
            utilities={agreement.utilities}
            houseRules={agreement.houseRules}
            additionalNotes={agreement.additionalNotes}
            onToggleUtility={toggleUtility}
            onToggleRule={toggleRule}
            onChangeNotes={(notes) => updateField('additionalNotes', notes)}
          />

          <ConditionsCard
            isLocked={isLocked}
            conditions={agreement.conditions}
            onToggleCondition={toggleCondition}
            onAddCondition={handleAddCondition}
          />
        </div>

        {/* Right Sticky Summary Sidebar */}
        <AgreementSummaryCard
          agreement={agreement}
          isLocked={isLocked}
          tenantSigned={tenantSigned}
          isAcknowledged={isAcknowledged}
          onToggleAcknowledged={setIsAcknowledged}
          isFinalizing={isFinalizing}
          onFinalize={handleFinalize}
          onSaveDraft={handleSaveDraft}
          saveStatusMessage={saveStatusMessage}
        />
      </div>

      <Footer />
    </div>
  );
}
