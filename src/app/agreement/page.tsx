'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, ShieldAlert, Clock, Search, X } from 'lucide-react';
import { Navbar, Footer } from '@/components/layout';
import { authService, type NidVerificationStatus } from '@/services/authService';
import { connectMetaMaskWallet } from '@/lib/web3';
import {
  AgreementHeader,
  BlockchainAnchoredBanner,
  PartiesCard,
  PropertyCard,
  TermRentCard,
  RentIncrementCard,
  UtilitiesRulesCard,
  ConditionsCard,
  LandlordTermsSummaryCard,
  AgreementSummaryCard,
  AddConditionDialog,
  ValidationAlertDialog,
  PdfPreviewDialog,
} from '@/components/agreement';

import { agreementService, initialAgreementState } from '@/services/agreementService';
import { RentalAgreementState } from '@/types';
import type { ChainVerificationStatus } from '@/components/ui/ChainVerificationBadge';
import AgreementLoading from './loading';

function AgreementContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const propertyId =
    searchParams.get('propertyId') || searchParams.get('listingId') || '';

  // Service-driven agreement state (unique per propertyId)
  const [agreement, setAgreement] = useState<RentalAgreementState>(initialAgreementState);
  const [needsPropertySelection, setNeedsPropertySelection] = useState(false);
  const [agreementHubItems, setAgreementHubItems] = useState<
    Awaited<ReturnType<typeof agreementService.listUserAgreementsAndProperties>>
  >([]);
  const [roleBlockedMessage, setRoleBlockedMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [authChecking, setAuthChecking] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<'tenant' | 'landlord' | 'admin'>('tenant');
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [isConnectingWallet, setIsConnectingWallet] = useState(false);
  const [nidVerified, setNidVerified] = useState(true);
  const [nidStatus, setNidStatus] = useState<NidVerificationStatus>('unverified');
  const [retryTick, setRetryTick] = useState(0);

  // Form UI states
  const [isAcknowledged, setIsAcknowledged] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [tenantSigned, setTenantSigned] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [saveStatusMessage, setSaveStatusMessage] = useState<string | null>(null);
  const [blockchainHash, setBlockchainHash] = useState<string | null>(null);
  const [chainStatus, setChainStatus] = useState<ChainVerificationStatus>('not_anchored');

  // Dialog & Modal UI states (replacing native browser popups)
  const [isAddConditionOpen, setIsAddConditionOpen] = useState(false);
  const [editingCondition, setEditingCondition] = useState<
    RentalAgreementState['conditions'][number] | null
  >(null);
  const [isValidationAlertOpen, setIsValidationAlertOpen] = useState(false);
  const [validationAlertTitle, setValidationAlertTitle] = useState('Acknowledgment Required');
  const [validationAlertMessage, setValidationAlertMessage] = useState('');
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false);
  const [hubSearch, setHubSearch] = useState('');
  const [hubStatusFilter, setHubStatusFilter] = useState<
    'all' | 'active' | 'draft' | 'completed'
  >('all');

  // Require authenticated user and load agreement data
  useEffect(() => {
    let isMounted = true;
    async function initAgreement() {
      setAuthError(null);
      try {
        const user = await authService.getCurrentUser();
        if (!isMounted) return;
        if (!user) {
          const nextUrl =
            typeof window !== 'undefined'
              ? `${window.location.pathname}${window.location.search}`
              : '/agreement';
          router.replace(`/login?next=${encodeURIComponent(nextUrl)}`);
          return;
        }
        setUserRole(user.role);
        setWalletAddress(user.wallet_address ?? null);
        setAuthChecking(false);

        if (!propertyId) {
          const hubItems = await agreementService.listUserAgreementsAndProperties({
            id: user.id,
            role: user.role,
          });
          if (!isMounted) return;
          if (hubItems.length > 0) {
            setAgreementHubItems(hubItems);
            setNeedsPropertySelection(false);
            setLoading(false);
            return;
          }
          setAgreementHubItems([]);
          setNeedsPropertySelection(true);
          setLoading(false);
          return;
        }

        const [verStatus, data] = await Promise.all([
          authService.getVerificationStatus(),
          agreementService.getAgreement(propertyId),
        ]);
        if (isMounted && verStatus) {
          setNidVerified(Boolean(verStatus.nidVerified));
          setNidStatus(verStatus.nidVerificationStatus);
        }
        if (isMounted) {
          if (!data) {
            setNeedsPropertySelection(true);
            setLoading(false);
            return;
          }
          setNeedsPropertySelection(false);
          if (user.role === 'admin') {
            setRoleBlockedMessage('Administrator accounts cannot enter rental agreements.');
            setLoading(false);
            return;
          }
          if (
            user.role === 'landlord' &&
            data.landlordId &&
            data.landlordId !== user.id
          ) {
            setRoleBlockedMessage(
              'Landlord accounts cannot rent another owner’s property. Please sign in with a Tenant account to rent this home.'
            );
            setLoading(false);
            return;
          }
          if (user.role === 'tenant' && !data.isLocked) {
            const activeTenancy = await agreementService.getActiveTenantTenancy();
            if (!isMounted) return;
            if (
              activeTenancy &&
              activeTenancy.agreementId !== data.agreementId &&
              activeTenancy.propertyId !== propertyId
            ) {
              setRoleBlockedMessage(
                'You already have an active or signed rental agreement on another property. Complete move-out settlement on your current tenancy before renting another home.'
              );
              setLoading(false);
              return;
            }
          }
          setRoleBlockedMessage(null);
          const isOwnerLandlord =
            user.role === 'landlord' &&
            (!data.landlordId || data.landlordId === user.id);

          setAgreement({
            ...data,
            ...(!data.isLocked
              ? isOwnerLandlord
                ? {
                    landlordName: user.name,
                    landlordEmail: user.email,
                    landlordPhone: user.phone,
                  }
                : {
                    tenantName: user.name,
                    tenantEmail: user.email,
                    tenantPhone: user.phone,
                  }
              : {}),
          });
          setIsLocked(data.isLocked);
          setTenantSigned(data.tenantSigned);
          setIsAcknowledged(data.isAcknowledged);
          if (data.blockchainTxHash) setBlockchainHash(data.blockchainTxHash);
          if (data.agreementId) {
            const verify = await agreementService.verifyAgreement(data.agreementId);
            if (isMounted) {
              setChainStatus(verify.chainStatus);
              if (verify.chainTxHash) setBlockchainHash(verify.chainTxHash);
            }
          }
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setAuthError(
            err instanceof Error
              ? err.message
              : 'Unable to verify your session. Please try again.'
          );
          setAuthChecking(false);
          setLoading(false);
        }
      }
    }
    initAgreement();
    return () => {
      isMounted = false;
    };
  }, [propertyId, router, retryTick]);

  const tenantOnlyFields = new Set<keyof RentalAgreementState>([
    'tenantName',
    'tenantPhone',
    'tenantEmail',
  ]);
  const isTenant = userRole === 'tenant';
  const isLandlord = userRole === 'landlord';
  const currentUserSigned = isLandlord ? agreement.landlordSigned : tenantSigned;
  const isEffectiveLocked = isLocked || currentUserSigned;

  // Helper to update specific fields in agreement state (role-scoped)
  const updateField = <K extends keyof RentalAgreementState>(
    field: K,
    value: RentalAgreementState[K]
  ) => {
    if (isEffectiveLocked) return;
    if (isTenant && !tenantOnlyFields.has(field)) return;
    if (isLandlord && tenantOnlyFields.has(field)) return;
    setAgreement((prev) => {
      const next = { ...prev, [field]: value };
      if (
        field === 'monthlyRent' ||
        field === 'securityDeposit' ||
        field === 'rentDueDay'
      ) {
        next.conditions = prev.conditions.map((c) => {
          if (c.title === 'Deposit received') {
            return {
              ...c,
              description: `The tenant pays the security deposit of ৳ ${Number(
                next.securityDeposit || 0
              ).toLocaleString()} before getting the keys.`,
            };
          }
          if (c.title === 'Pay rent by the due date') {
            return {
              ...c,
              description: `Rent of ৳ ${Number(
                next.monthlyRent || 0
              ).toLocaleString()} must be settled by day ${next.rentDueDay || 5} of each month.`,
            };
          }
          return c;
        });
      }
      return next;
    });
  };

  // Helper for utility toggles (landlord/admin only)
  const toggleUtility = (key: keyof RentalAgreementState['utilities']) => {
    if (isEffectiveLocked || isTenant) return;
    setAgreement((prev) => ({
      ...prev,
      utilities: { ...prev.utilities, [key]: !prev.utilities[key] },
    }));
  };

  // Helper for house rules toggles (landlord/admin only)
  const toggleRule = (key: keyof RentalAgreementState['houseRules']) => {
    if (isEffectiveLocked || isTenant) return;
    setAgreement((prev) => ({
      ...prev,
      houseRules: { ...prev.houseRules, [key]: !prev.houseRules[key] },
    }));
  };

  // Helper for conditions toggle
  const toggleCondition = (id: string) => {
    if (isEffectiveLocked) return;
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
      return `Rent stays fixed at ৳ ${monthlyRent.toLocaleString()} for the whole lease term. Choose "Never" to keep the rent fixed.`;
    }
    if (incrementType === 'fixed') {
      const nextRent = monthlyRent + Number(increaseAmount || 0);
      return `Rent goes from ৳ ${monthlyRent.toLocaleString()} to ৳ ${nextRent.toLocaleString()} on ${firstIncreaseDate}, then rises ৳ ${Number(
        increaseAmount || 0
      ).toLocaleString()} every ${repeatEveryMonths} months. Choose "Never" to keep the rent fixed for the whole term.`;
    }
    if (incrementType === 'percentage') {
      const pct = Number(increasePercentage || 0);
      const nextRent = Math.round(monthlyRent * (1 + pct / 100));
      return `Rent starts at ৳ ${monthlyRent.toLocaleString()}. Increases by ${pct}% on ${firstIncreaseDate} (new rent: ৳ ${nextRent.toLocaleString()}), recurring every ${repeatEveryMonths} months.`;
    }
    return '';
  }, [agreement]);

  // Handle Save Draft via Service Layer (persisted per property)
  const handleSaveDraft = async () => {
    if (isEffectiveLocked || agreement.landlordSigned || tenantSigned) {
      setSaveStatusMessage('Signed agreements cannot be saved as a draft');
      setTimeout(() => setSaveStatusMessage(null), 3000);
      return;
    }
    try {
      const result = await agreementService.saveDraft(propertyId, {
        ...agreement,
        isAcknowledged,
      });
      if (result.success) {
        setSaveStatusMessage('Draft saved successfully for this property');
        setTimeout(() => setSaveStatusMessage(null), 3000);
      }
    } catch {
      setSaveStatusMessage('Failed to save draft');
    }
  };

  const allRequiredConditionsAccepted = useMemo(
    () =>
      agreement.conditions
        .filter((c) => c.required)
        .every((c) => c.accepted),
    [agreement.conditions]
  );

  const handleConnectWallet = async () => {
    setIsConnectingWallet(true);
    try {
      const { address } = await connectMetaMaskWallet();
      const updatedUser = await authService.updateProfile({ walletAddress: address });
      setWalletAddress(updatedUser.wallet_address ?? address);
      setSaveStatusMessage('MetaMask connected on Sepolia Testnet');
      setTimeout(() => setSaveStatusMessage(null), 3000);
    } catch (err) {
      setValidationAlertMessage(
        err instanceof Error
          ? err.message
          : 'Failed to connect MetaMask wallet.'
      );
      setIsValidationAlertOpen(true);
    } finally {
      setIsConnectingWallet(false);
    }
  };

  // Handle Blockchain Finalization via Service Layer (persisted per property)
  const handleFinalize = async () => {
    if (!nidVerified) {
      setValidationAlertTitle('NID Verification Required');
      setValidationAlertMessage(
        nidStatus === 'pending'
          ? 'Your NID verification is currently under admin review (within 3 days). You cannot enter or sign a rental agreement until your NID is verified.'
          : 'National ID (NID) verification is required for both tenants and landlords before entering a rental agreement. Please verify your NID in Profile.'
      );
      setIsValidationAlertOpen(true);
      return;
    }
    if (!allRequiredConditionsAccepted) {
      setValidationAlertTitle('Required Conditions Pending');
      setValidationAlertMessage(
        'Please accept all required conditions before proceeding to finalize the agreement.'
      );
      setIsValidationAlertOpen(true);
      return;
    }
    if (!isAcknowledged) {
      setValidationAlertTitle('Acknowledgment Required');
      setValidationAlertMessage(
        'Please review all agreement terms and check the acknowledgment box ("I have read every term and understand it is final") before locking.'
      );
      setIsValidationAlertOpen(true);
      return;
    }
    setIsFinalizing(true);
    try {
      const result = await agreementService.finalizeAndLock(propertyId, {
        ...agreement,
        isAcknowledged: true,
      });
      if (result.success) {
        const lockedNow = Boolean(result.isLocked);
        setIsLocked(lockedNow);
        if (result.tenantSigned !== undefined) {
          setTenantSigned(result.tenantSigned);
        }
        setAgreement((prev) => ({
          ...prev,
          ...(result.agreementId ? { agreementId: result.agreementId } : {}),
          ...(result.landlordSigned !== undefined
            ? { landlordSigned: result.landlordSigned }
            : {}),
          isLocked: lockedNow,
        }));
        if (result.txHash) setBlockchainHash(result.txHash);
        if (lockedNow && (result.agreementId || agreement.agreementId)) {
          const targetId = result.agreementId || agreement.agreementId!;
          const verify = await agreementService.verifyAgreement(targetId);
          setChainStatus(verify.chainStatus);
          if (verify.chainTxHash) setBlockchainHash(verify.chainTxHash);
        }
        setSaveStatusMessage(
          lockedNow
            ? 'Agreement locked & anchored on blockchain'
            : 'Your signature is recorded! Waiting for the other party to sign and lock.'
        );
        setTimeout(() => setSaveStatusMessage(null), 5000);
      }
    } catch (err) {
      setValidationAlertTitle('Agreement Notice');
      setValidationAlertMessage(
        err instanceof Error
          ? err.message
          : 'Failed to sign and lock agreement. Please try again.'
      );
      setIsValidationAlertOpen(true);
    } finally {
      setIsFinalizing(false);
    }
  };

  // Handle Add or Edit Condition via Dialog UI (landlords/admins only; tenants cannot add/edit conditions)
  const handleAddConditionSubmit = async (newCondData: {
    title: string;
    description: string;
    stage: 'before_move_in' | 'during_tenancy';
    required: boolean;
  }) => {
    if (userRole === 'tenant') return;
    const nextConditions = editingCondition
      ? agreement.conditions.map((c) =>
          c.id === editingCondition.id ? { ...c, ...newCondData } : c
        )
      : [
          ...agreement.conditions,
          {
            id: `c-${Date.now()}`,
            ...newCondData,
            accepted: true,
          },
        ];
    const nextAgreement = {
      ...agreement,
      conditions: nextConditions,
    };
    const wasEdit = Boolean(editingCondition);
    setEditingCondition(null);
    setAgreement(nextAgreement);

    try {
      await agreementService.saveDraft(propertyId, {
        ...nextAgreement,
        isAcknowledged,
      });
      setSaveStatusMessage(
        wasEdit ? 'Condition updated & saved' : 'Condition added & saved'
      );
      setTimeout(() => setSaveStatusMessage(null), 3000);
    } catch {
      setSaveStatusMessage(
        wasEdit
          ? 'Condition updated locally; click Save draft to sync'
          : 'Condition added locally; click Save draft to sync'
      );
      setTimeout(() => setSaveStatusMessage(null), 3000);
    }
  };

  const handleDeleteCondition = async (conditionId: string) => {
    if (userRole === 'tenant' || isEffectiveLocked) return;
    const nextConditions = agreement.conditions.filter(
      (c) => c.id !== conditionId
    );
    const nextAgreement = {
      ...agreement,
      conditions: nextConditions,
    };
    setAgreement(nextAgreement);
    try {
      await agreementService.saveDraft(propertyId, {
        ...nextAgreement,
        isAcknowledged,
      });
      setSaveStatusMessage('Condition removed & saved');
      setTimeout(() => setSaveStatusMessage(null), 3000);
    } catch {
      setSaveStatusMessage('Condition removed locally; click Save draft to sync');
      setTimeout(() => setSaveStatusMessage(null), 3000);
    }
  };

  if (authError) {
    return (
      <div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col font-sans">
        <Navbar authAction="signOut" />
        <main className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 pt-16 pb-28 flex-1 flex flex-col items-center text-center">
          <div className="rounded-3xl bg-[#fbe3da] text-[#9b3a1e] p-6 max-w-md w-full">
            <p className="text-sm font-medium mb-4">{authError}</p>
            <button
              type="button"
              onClick={() => {
                setAuthChecking(true);
                setLoading(true);
                setRetryTick((t) => t + 1);
              }}
              className="px-5 py-2.5 rounded-full bg-[#14231f] text-[#f6f3ec] text-xs font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (authChecking || loading) {
    return (
      <div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col font-sans">
        <Navbar authAction="signOut" />
        <main className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 pt-8 pb-28 flex-1">
          <div className="h-10 w-80 max-w-full rounded-2xl bg-[#efeadd] animate-shimmer mb-6" />
          <div className="w-full h-96 rounded-[32px] bg-[#efeadd] animate-shimmer" />
        </main>
        <Footer />
      </div>
    );
  }

  if (roleBlockedMessage) {
    return (
      <div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col font-sans">
        <Navbar authAction="signOut" />
        <main className="max-w-[760px] w-full mx-auto px-6 sm:px-10 pt-16 pb-28 flex-1">
          <div className="bg-white border border-[#e8e3d6] rounded-[32px] p-8 sm:p-12 text-center shadow-xs">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#14231f] mb-3">
              Role-Based Access Restricted
            </h1>
            <p className="text-sm sm:text-base text-[#52625c] leading-relaxed max-w-lg mx-auto mb-7">
              {roleBlockedMessage}
            </p>
            <Link
              href="/listings"
              className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white text-sm font-semibold transition-colors"
            >
              Back to Listings
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!propertyId && agreementHubItems.length > 0) {
    return (
      <div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col font-sans">
        <Navbar authAction="signOut" />
        <main className="max-w-[1040px] w-full mx-auto px-6 sm:px-10 pt-10 pb-24 flex-1">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#0e6b57] mb-1">
                {userRole === 'landlord' ? 'Landlord Agreements' : 'Your Agreements'}
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#14231f]">
                Rental Agreements &amp; Properties
              </h1>
              <p className="text-sm text-[#52625c] mt-1">
                Select a property or agreement below to review terms, sign with MetaMask, or view locked records.
              </p>
            </div>
            <Link
              href="/listings"
              className="px-5 py-2.5 rounded-full bg-white border border-[#e8e3d6] text-xs font-semibold text-[#14231f] hover:bg-[#efeadd]"
            >
              Browse Listings
            </Link>
          </div>

          <div className="bg-white border border-[#e8e3d6] rounded-[24px] p-4 mb-6 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#52625c] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={hubSearch}
                onChange={(e) => setHubSearch(e.target.value)}
                placeholder="Search by tenant name, landlord, property title, or area..."
                className="w-full pl-10 pr-9 py-2.5 text-sm rounded-full bg-[#f6f3ec] border border-[#e8e3d6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f]"
              />
              {hubSearch && (
                <button
                  type="button"
                  onClick={() => setHubSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52625c] hover:text-[#14231f] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'active', label: 'Active / Locked' },
                  { key: 'draft', label: 'Draft / Pending' },
                  { key: 'completed', label: 'Move-Out Settled' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setHubStatusFilter(tab.key)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    hubStatusFilter === tab.key
                      ? 'bg-[#0e6b57] text-white'
                      : 'bg-[#f6f3ec] text-[#52625c] hover:bg-[#efeadd]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const q = hubSearch.trim().toLowerCase();
            const filteredItems = agreementHubItems.filter((item) => {
              if (hubStatusFilter === 'completed' && item.status !== 'completed') {
                return false;
              }
              if (
                hubStatusFilter === 'active' &&
                (!item.isLocked || item.status === 'completed')
              ) {
                return false;
              }
              if (
                hubStatusFilter === 'draft' &&
                (item.isLocked || item.status === 'completed')
              ) {
                return false;
              }
              if (!q) return true;
              return (
                item.title.toLowerCase().includes(q) ||
                (item.area || '').toLowerCase().includes(q) ||
                (item.tenantName || '').toLowerCase().includes(q) ||
                (item.landlordName || '').toLowerCase().includes(q) ||
                item.status.toLowerCase().includes(q)
              );
            });

            if (filteredItems.length === 0) {
              return (
                <div className="bg-white border border-[#e8e3d6] rounded-[28px] p-10 text-center">
                  <p className="text-sm text-[#52625c] mb-4">
                    No agreements match your current search or filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setHubSearch('');
                      setHubStatusFilter('all');
                    }}
                    className="px-5 py-2 rounded-full bg-[#0e6b57] text-white text-xs font-semibold cursor-pointer hover:bg-[#0b5a49]"
                  >
                    Clear Filters
                  </button>
                </div>
              );
            }

            return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredItems.map((item) => (
              <Link
                key={item.key}
                href={`/agreement?propertyId=${encodeURIComponent(item.hrefId)}`}
                className="block bg-white border border-[#e8e3d6] hover:border-[#0e6b57] rounded-[28px] p-6 shadow-xs transition-all"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h2 className="font-serif text-xl font-semibold text-[#14231f]">
                      {item.title}
                    </h2>
                    {item.area && (
                      <p className="text-xs text-[#52625c] mt-0.5">{item.area}</p>
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-3 py-1 rounded-full shrink-0 ${
                      item.status === 'completed'
                        ? 'bg-[#e6f0ff] text-[#1d4ed8] border border-[#bfdbfe]'
                        : item.isLocked
                          ? 'bg-[#dcebe4] text-[#0b5a49]'
                          : item.status === 'confirmed'
                            ? 'bg-[#f1e4c8] text-[#7a4e00]'
                            : 'bg-[#f6f3ec] text-[#52625c] border border-[#e8e3d6]'
                    }`}
                  >
                    {item.status === 'completed'
                      ? '✓ Move-Out Settled'
                      : item.isLocked
                        ? 'Locked & Anchored'
                        : item.status === 'no_agreement'
                          ? 'No Agreement Yet'
                          : item.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="text-sm font-bold text-[#14231f] mb-3">
                  ৳ {item.monthlyRent.toLocaleString()} / month
                </div>

                <div className="text-xs text-[#52625c] pt-3 border-t border-[#efeadd] flex flex-wrap justify-between gap-2">
                  <span>
                    Landlord: <strong className="text-[#14231f]">{item.landlordName || '—'}</strong>{' '}
                    ({item.landlordSigned ? 'Signed' : 'Awaiting'})
                  </span>
                  <span>
                    Tenant: <strong className="text-[#14231f]">{item.tenantName || 'Open'}</strong>{' '}
                    ({item.tenantSigned ? 'Signed' : 'Awaiting'})
                  </span>
                </div>
              </Link>
            ))}
          </div>
            );
          })()}
        </main>
        <Footer />
      </div>
    );
  }

  if (needsPropertySelection) {
    return (
      <div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col font-sans">
        <Navbar authAction="signOut" />
        <main className="max-w-[760px] w-full mx-auto px-6 sm:px-10 pt-16 pb-28 flex-1">
          <div className="bg-white border border-[#e8e3d6] rounded-[32px] p-8 sm:p-12 text-center shadow-xs">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#14231f] mb-3">
              Select a Property First
            </h1>
            <p className="text-sm sm:text-base text-[#52625c] leading-relaxed max-w-lg mx-auto mb-7">
              You do not have an active rental agreement yet. Browse verified homes and click &ldquo;Draft Rental Agreement&rdquo; on the property you want to rent.
            </p>
            <Link
              href="/listings"
              className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white text-sm font-semibold transition-colors"
            >
              Browse Homes for Rent
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col font-sans">
      <div className={isPdfPreviewOpen ? 'print:hidden flex flex-col flex-1' : 'flex flex-col flex-1'}>
      <Navbar authAction="signOut" />

      {/* Header matching Agreement.dc.html */}
      <AgreementHeader
        propertyAddress={agreement.propertyAddress}
        isLocked={isEffectiveLocked}
        showBackToList={true}
        saveStatusMessage={saveStatusMessage}
        onSaveDraft={handleSaveDraft}
        onPreviewPdf={() => setIsPdfPreviewOpen(true)}
      />

      {/* Blockchain Anchored Banner when locked */}
      <BlockchainAnchoredBanner
        isLocked={isLocked}
        blockchainHash={blockchainHash}
        chainStatus={chainStatus}
      />

      {/* NID Verification Required Banner */}
      {!nidVerified && !isLocked && (
        <div className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 mb-6">
          <div className="rounded-3xl bg-[#fbe3da] border border-[#efc4b4] text-[#9b3a1e] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 text-xs sm:text-sm">
              {nidStatus === 'pending' ? (
                <Clock className="w-5 h-5 shrink-0 mt-0.5 text-[#7a4e00]" />
              ) : (
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-semibold">
                  {nidStatus === 'pending'
                    ? 'NID Verification Pending (within 3 days)'
                    : 'National ID (NID) Verification Required'}
                </p>
                <p className="opacity-90 mt-0.5">
                  {nidStatus === 'pending'
                    ? 'Your NID documents are under admin review. You will be able to create or sign rental agreements once verified.'
                    : 'Both landlords and tenants must complete NID verification before entering a rental agreement.'}
                </p>
              </div>
            </div>
            <Link
              href="/profile"
              className="shrink-0 px-5 py-2.5 rounded-full bg-[#14231f] text-[#f6f3ec] text-xs font-semibold hover:bg-[#233832] transition-colors text-center"
            >
              {nidStatus === 'pending' ? 'View Status in Profile' : 'Verify NID in Profile'}
            </Link>
          </div>
        </div>
      )}

      {/* Main Content Layout: Form Left, Sticky Summary Right */}
      <div className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 pb-28 flex flex-col lg:flex-row gap-8 items-start flex-1">
        {/* Left Column: Formatted Landlord Summary for Tenants, or Editable Form Cards for Landlords */}
        <div className="flex-1 w-full min-w-0 flex flex-col gap-7">
          {isTenant ? (
            <LandlordTermsSummaryCard
              agreement={agreement}
              incrementExplanation={incrementExplanation}
              isLocked={isEffectiveLocked}
              onChangeTenantField={(field, val) => updateField(field, val)}
            />
          ) : (
            <>
              <PartiesCard
                isLocked={isEffectiveLocked}
                userRole={userRole}
                landlordName={agreement.landlordName}
                landlordPhone={agreement.landlordPhone}
                landlordEmail={agreement.landlordEmail}
                tenantName={agreement.tenantName}
                tenantPhone={agreement.tenantPhone}
                tenantEmail={agreement.tenantEmail}
                onChangeField={(field, val) => updateField(field as keyof RentalAgreementState, val)}
              />

              <PropertyCard
                isLocked={isEffectiveLocked}
                propertyAddress={agreement.propertyAddress}
                floorUnit={agreement.floorUnit}
                propertyType={agreement.propertyType}
                bedrooms={agreement.bedrooms}
                onChangeField={(field, val) => updateField(field as keyof RentalAgreementState, val)}
              />

              <TermRentCard
                isLocked={isEffectiveLocked}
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
                isLocked={isEffectiveLocked}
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
                isLocked={isEffectiveLocked}
                utilities={agreement.utilities}
                houseRules={agreement.houseRules}
                additionalNotes={agreement.additionalNotes}
                onToggleUtility={toggleUtility}
                onToggleRule={toggleRule}
                onChangeNotes={(notes) => updateField('additionalNotes', notes)}
              />
            </>
          )}

          <ConditionsCard
            isLocked={isEffectiveLocked}
            canAddCondition={userRole !== 'tenant'}
            conditions={agreement.conditions}
            onToggleCondition={toggleCondition}
            onAddCondition={() => {
              if (userRole !== 'tenant') {
                setEditingCondition(null);
                setIsAddConditionOpen(true);
              }
            }}
            onEditCondition={(cond) => {
              if (userRole !== 'tenant') {
                setEditingCondition(cond);
                setIsAddConditionOpen(true);
              }
            }}
            onDeleteCondition={handleDeleteCondition}
          />
        </div>

        {/* Right Sticky Summary Sidebar */}
        <AgreementSummaryCard
          agreement={agreement}
          userRole={userRole}
          isLocked={isLocked}
          tenantSigned={tenantSigned}
          isAcknowledged={isAcknowledged}
          allRequiredConditionsAccepted={allRequiredConditionsAccepted}
          walletAddress={walletAddress}
          isConnectingWallet={isConnectingWallet}
          onConnectWallet={handleConnectWallet}
          onToggleAcknowledged={setIsAcknowledged}
          isFinalizing={isFinalizing}
          onFinalize={handleFinalize}
          onSaveDraft={handleSaveDraft}
          onPreviewPdf={() => setIsPdfPreviewOpen(true)}
          saveStatusMessage={saveStatusMessage}
        />
      </div>

      </div>
      {/* Modal Dialog UI Components (Zero Native JS Popups) */}
      <AddConditionDialog
        isOpen={isAddConditionOpen}
        initialCondition={editingCondition}
        onClose={() => {
          setIsAddConditionOpen(false);
          setEditingCondition(null);
        }}
        onAdd={handleAddConditionSubmit}
      />

      <ValidationAlertDialog
        isOpen={isValidationAlertOpen}
        title={validationAlertTitle}
        message={validationAlertMessage}
        onClose={() => setIsValidationAlertOpen(false)}
      />

      <PdfPreviewDialog
        isOpen={isPdfPreviewOpen}
        onClose={() => setIsPdfPreviewOpen(false)}
        agreement={agreement}
        isLocked={isLocked}
        blockchainHash={blockchainHash}
        pdfDownloadUrl={
          agreement.agreementId
            ? agreementService.getPdfDownloadUrl(agreement.agreementId)
            : null
        }
      />

      {/* Floating Save Notification Toast (100% zero layout shift) */}
      <AnimatePresence>
        {saveStatusMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 bg-[#14231f] text-white px-5 py-3 rounded-full shadow-2xl flex items-center gap-2.5 text-xs font-semibold border border-[#2a3f38]"
          >
            <CheckCircle2 className="w-4 h-4 text-[#48c78e]" />
            <span>{saveStatusMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}

export default function AgreementPage() {
  return (
    <Suspense fallback={<AgreementLoading />}>
      <AgreementContent />
    </Suspense>
  );
}
