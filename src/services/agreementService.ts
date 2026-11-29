import { RentalAgreementState, Listing } from '@/types';
import { mockListings } from '@/data/mockData';
import { listingService } from '@/services/listingService';
import { apiRequest } from '@/lib/apiClient';

export const initialAgreementState: RentalAgreementState = {
  landlordName: '',
  landlordPhone: '',
  landlordEmail: '',
  tenantName: '',
  tenantPhone: '',
  tenantEmail: '',

  propertyAddress: '',
  floorUnit: '',
  propertyType: 'Flat',
  bedrooms: '1',

  startDate: new Date().toISOString().slice(0, 10),
  durationMonths: 12,
  monthlyRent: 0,
  securityDeposit: 0,
  rentDueDay: 5,
  paymentMethod: 'Bank transfer',
  lateFeePerDay: 100,
  noticePeriodDays: 60,

  incrementType: 'fixed',
  increaseAmount: 0,
  increasePercentage: 0,
  repeatEveryMonths: 12,
  firstIncreaseDate: '',
  rentCap: null,

  utilities: {
    water: true,
    gas: false,
    electricity: false,
    internet: false,
    serviceCharge: true,
  },
  houseRules: {
    petsAllowed: false,
    sublettingAllowed: false,
    visitorsOvernight: true,
    smokingAllowed: false,
  },
  additionalNotes: '',

  conditions: [
    {
      id: 'c-1',
      stage: 'before_move_in',
      title: 'Deposit received',
      description: 'The tenant pays the security deposit before getting the keys.',
      required: true,
      accepted: true,
    },
    {
      id: 'c-2',
      stage: 'before_move_in',
      title: 'Move-in condition log signed',
      description: 'Both parties confirm the timestamped photos of the flat.',
      required: true,
      accepted: true,
    },
    {
      id: 'c-3',
      stage: 'before_move_in',
      title: 'Identity verified',
      description: 'Both parties complete verification on the platform.',
      required: true,
      accepted: true,
    },
    {
      id: 'c-4',
      stage: 'during_tenancy',
      title: 'Pay rent by the due date',
      description: 'Late fees apply after the due day.',
      required: true,
      accepted: true,
    },
    {
      id: 'c-5',
      stage: 'during_tenancy',
      title: 'No structural changes',
      description: 'Any change needs written approval from the landlord.',
      required: true,
      accepted: true,
    },
    {
      id: 'c-6',
      stage: 'during_tenancy',
      title: 'Report damage promptly',
      description: 'Log maintenance issues in the app within 48 hours.',
      required: true,
      accepted: true,
    },
  ],

  isAcknowledged: false,
  landlordSigned: true,
  tenantSigned: false,
  isLocked: false,
};

/**
 * Generates a unique RentalAgreement tailored specifically to a listing's metadata.
 */
function createAgreementForListing(listing: Listing): RentalAgreementState {
  const deposit = listing.securityDeposit || listing.rent * 2;
  const isHighValue = listing.rent >= 35000;

  return {
    landlordName: listing.landlordName || '',
    landlordPhone: listing.landlordPhone || '',
    landlordEmail: listing.landlordEmail || '',
    tenantName: '',
    tenantPhone: '',
    tenantEmail: '',

    propertyAddress: `${listing.title}, ${listing.location}`,
    floorUnit: listing.floor || '4B',
    propertyType: listing.propertyType || 'Flat',
    bedrooms: String(listing.beds || 3),

    startDate: listing.availableFrom || '2026-12-01',
    durationMonths: isHighValue ? 24 : 12,
    monthlyRent: listing.rent,
    securityDeposit: deposit,
    rentDueDay: 5,
    paymentMethod: 'Bank transfer',
    lateFeePerDay: 100,
    noticePeriodDays: 60,

    incrementType: isHighValue ? 'percentage' : 'fixed',
    increaseAmount: 1500,
    increasePercentage: 5,
    repeatEveryMonths: 12,
    firstIncreaseDate: '2027-12-01',
    rentCap: null,

    utilities: {
      water: true,
      gas: Boolean(listing.amenities?.gasSupply),
      electricity: false,
      internet: false,
      serviceCharge: Boolean(listing.amenities?.lift),
    },
    houseRules: {
      petsAllowed: false,
      sublettingAllowed: false,
      visitorsOvernight: listing.propertyType !== 'Room',
      smokingAllowed: false,
    },
    additionalNotes: `Tenancy agreement drafted for ${listing.title}. Condition log and deposit record are anchored on Rent_A_Basa tamper-evident blockchain test ledger.`,

    conditions: [
      {
        id: `c-${listing.id}-1`,
        stage: 'before_move_in',
        title: 'Deposit received',
        description: `The tenant pays the security deposit of ৳ ${deposit.toLocaleString()} before getting the keys.`,
        required: true,
        accepted: true,
      },
      {
        id: `c-${listing.id}-2`,
        stage: 'before_move_in',
        title: 'Move-in condition log signed',
        description: 'Both parties confirm the timestamped photos of the flat in the app.',
        required: true,
        accepted: true,
      },
      {
        id: `c-${listing.id}-3`,
        stage: 'before_move_in',
        title: 'Identity verified',
        description: 'Both parties complete verification on the Rent_A_Basa platform.',
        required: true,
        accepted: true,
      },
      {
        id: `c-${listing.id}-4`,
        stage: 'during_tenancy',
        title: 'Pay rent by the due date',
        description: `Rent of ৳ ${listing.rent.toLocaleString()} must be settled by the 5th of each month.`,
        required: true,
        accepted: true,
      },
      {
        id: `c-${listing.id}-5`,
        stage: 'during_tenancy',
        title: 'No structural changes',
        description: 'Any change needs written approval from the landlord.',
        required: true,
        accepted: true,
      },
      {
        id: `c-${listing.id}-6`,
        stage: 'during_tenancy',
        title: 'Report damage promptly',
        description: 'Log maintenance issues in the app within 48 hours.',
        required: true,
        accepted: true,
      },
    ],

    isAcknowledged: false,
    landlordSigned: true,
    tenantSigned: false,
    isLocked: false,
  };
}

/**
 * Service to handle Rental Agreement lifecycle per property.
 * Maintains isolated, unique agreements for every house in memory and localStorage.
 */
interface ServerAgreementRow {
  id: string;
  listing_id: string;
  status?: string;
  blockchain_tx_hash?: string | null;
  landlord_signed_at?: string | null;
  tenant_signed_at?: string | null;
  terms_json?: {
    propertyAddress?: string;
    floorUnit?: string;
    propertyType?: string;
    bedrooms?: string | number;
    startDate?: string;
    durationMonths?: number;
    monthlyRentBdt?: number;
    depositBdt?: number;
    rentDueDay?: number;
    paymentMethod?: string;
    lateFeePerDay?: number;
    noticePeriodDays?: number;
    incrementType?: 'never' | 'fixed' | 'percentage';
    increaseAmount?: number;
    increasePercentage?: number;
    repeatEveryMonths?: number;
    firstIncreaseDate?: string;
    rentCap?: number | null;
    landlordName?: string;
    landlordPhone?: string;
    landlordEmail?: string;
    tenantName?: string;
    tenantPhone?: string;
    tenantEmail?: string;
  };
}

function hydrateFromServerAgreement(
  base: RentalAgreementState,
  matched: ServerAgreementRow
): RentalAgreementState {
  const t = matched.terms_json || {};
  const isLocked = matched.status === 'locked' || matched.status === 'active';
  return {
    ...base,
    agreementId: matched.id,
    landlordName: t.landlordName || base.landlordName,
    landlordPhone: t.landlordPhone || base.landlordPhone,
    landlordEmail: t.landlordEmail || base.landlordEmail,
    tenantName: t.tenantName || base.tenantName,
    tenantPhone: t.tenantPhone || base.tenantPhone,
    tenantEmail: t.tenantEmail || base.tenantEmail,
    propertyAddress: t.propertyAddress || base.propertyAddress,
    floorUnit: t.floorUnit || base.floorUnit,
    propertyType: t.propertyType || base.propertyType,
    bedrooms: t.bedrooms ? String(t.bedrooms) : base.bedrooms,
    startDate: t.startDate || base.startDate,
    durationMonths: t.durationMonths ?? base.durationMonths,
    monthlyRent: t.monthlyRentBdt ?? base.monthlyRent,
    securityDeposit: t.depositBdt ?? base.securityDeposit,
    rentDueDay: t.rentDueDay ?? base.rentDueDay,
    paymentMethod: t.paymentMethod || base.paymentMethod,
    lateFeePerDay: t.lateFeePerDay ?? base.lateFeePerDay,
    noticePeriodDays: t.noticePeriodDays ?? base.noticePeriodDays,
    incrementType: t.incrementType || base.incrementType,
    increaseAmount: t.increaseAmount ?? base.increaseAmount,
    increasePercentage: t.increasePercentage ?? base.increasePercentage,
    repeatEveryMonths: t.repeatEveryMonths ?? base.repeatEveryMonths,
    firstIncreaseDate: t.firstIncreaseDate || base.firstIncreaseDate,
    rentCap: t.rentCap ?? base.rentCap,
    isLocked,
    landlordSigned: Boolean(matched.landlord_signed_at) || isLocked,
    tenantSigned: Boolean(matched.tenant_signed_at) || isLocked,
    blockchainTxHash: matched.blockchain_tx_hash ?? base.blockchainTxHash,
  };
}

class AgreementService {
  private agreements: Map<string, RentalAgreementState> = new Map();

  private getStorageKey(propertyId: string): string {
    return `rent_a_basa_agreement_${propertyId || 'default'}`;
  }

  async getAgreement(propertyId: string = ''): Promise<RentalAgreementState> {
    const cacheKey = propertyId || 'default';

    // 1. Check backend agreements first (real user agreements)
    let matchedServerAgreement: ServerAgreementRow | undefined;
    try {
      const listRes = await apiRequest<{
        agreements: ServerAgreementRow[];
      }>('/api/v1/agreements');
      if (propertyId) {
        matchedServerAgreement = listRes.agreements?.find(
          (a) => a.id === propertyId || a.listing_id === propertyId
        );
      } else if (listRes.agreements?.length) {
        matchedServerAgreement = listRes.agreements[0];
      }
    } catch {
      // Unauthenticated or no agreements yet
    }

    // 2. Resolve listing metadata from live API first (fallback to mock only if unavailable)
    const targetListingId = matchedServerAgreement?.listing_id || propertyId;
    let listing: Listing | null = null;
    if (targetListingId) {
      listing =
        (await listingService.getListingById(targetListingId)) ??
        mockListings.find((l) => l.id === targetListingId) ??
        null;
    } else {
      const allListings = await listingService.getListings();
      listing = allListings[0] ?? null;
    }

    let resolved: RentalAgreementState = listing
      ? { ...createAgreementForListing(listing), agreementId: undefined }
      : { ...initialAgreementState };

    if (matchedServerAgreement) {
      resolved = hydrateFromServerAgreement(resolved, matchedServerAgreement);
    }

    // 3. Apply saved local draft only if not locked on server
    if (!resolved.isLocked && typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem(this.getStorageKey(cacheKey));
        if (cached) {
          const parsed = JSON.parse(cached) as RentalAgreementState;
          resolved = { ...resolved, ...parsed, agreementId: resolved.agreementId };
        }
      } catch {
        // Ignore storage errors
      }
    }

    this.agreements.set(cacheKey, resolved);
    return { ...resolved };
  }

  async saveDraft(
    propertyId: string = 'prop-1',
    data: Partial<RentalAgreementState>
  ): Promise<{ success: boolean }> {
    await new Promise((resolve) => setTimeout(resolve, 100));

    const current = await this.getAgreement(propertyId);
    const updated: RentalAgreementState = {
      ...current,
      ...data,
    };

    this.agreements.set(propertyId, updated);

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(this.getStorageKey(propertyId), JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
    }

    return { success: true };
  }

  async finalizeAndLock(
    propertyId: string = 'prop-1',
    data: RentalAgreementState
  ): Promise<{ success: boolean; txHash: string }> {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const isUuidBacked =
      uuidRegex.test(propertyId) || Boolean(data.agreementId && uuidRegex.test(data.agreementId));

    if (isUuidBacked) {
      const targetAgreementId = data.agreementId || propertyId;
      const res = await apiRequest<{
        agreement?: { id: string; blockchain_tx_hash?: string | null };
      }>(`/api/v1/agreements/${encodeURIComponent(targetAgreementId)}/sign`, {
        method: 'POST',
        body: JSON.stringify({
          signature: `eip712-online-ack:${targetAgreementId}:${Date.now()}`,
        }),
      });

      const txHash = res.agreement?.blockchain_tx_hash;
      if (!txHash) {
        throw new Error(
          'Agreement signing completed without a blockchain transaction hash.'
        );
      }

      const updated: RentalAgreementState = {
        ...data,
        agreementId: res.agreement?.id || targetAgreementId,
        isLocked: true,
        tenantSigned: true,
        blockchainTxHash: txHash,
      };
      this.agreements.set(propertyId, updated);
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(this.getStorageKey(propertyId), JSON.stringify(updated));
        } catch {
          // Ignore storage errors
        }
      }
      return { success: true, txHash };
    }

    await new Promise((resolve) => setTimeout(resolve, 300));

    const txHash =
      '0x' +
      Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('');

    const updated: RentalAgreementState = {
      ...data,
      isLocked: true,
      tenantSigned: true,
      blockchainTxHash: txHash,
    };

    this.agreements.set(propertyId, updated);

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(this.getStorageKey(propertyId), JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
    }

    return { success: true, txHash };
  }

  async verifyAgreement(agreementId: string): Promise<{
    chainStatus:
      | 'verified'
      | 'pending_confirmation'
      | 'mismatch'
      | 'not_anchored'
      | 'chain_unavailable';
    agreementHash?: string;
    chainTxHash?: string | null;
    isTamperFree?: boolean;
  }> {
    try {
      const res = await apiRequest<{
        chainStatus?:
          | 'verified'
          | 'pending_confirmation'
          | 'mismatch'
          | 'not_anchored'
          | 'chain_unavailable';
        agreementHash?: string;
        chainTxHash?: string | null;
        isTamperFree?: boolean;
        isValid?: boolean;
      }>(`/api/v1/agreements/${encodeURIComponent(agreementId)}/verify`);

      return {
        chainStatus:
          res.chainStatus ||
          (res.isTamperFree || res.isValid ? 'verified' : 'not_anchored'),
        agreementHash: res.agreementHash,
        chainTxHash: res.chainTxHash,
        isTamperFree: res.isTamperFree ?? res.isValid,
      };
    } catch {
      return { chainStatus: 'chain_unavailable' };
    }
  }

  getPdfDownloadUrl(agreementId: string): string {
    return `/api/v1/agreements/${encodeURIComponent(agreementId)}/pdf`;
  }
}

export const agreementService = new AgreementService();
