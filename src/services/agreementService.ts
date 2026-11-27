import { RentalAgreementState, Listing } from '@/types';
import { mockListings } from '@/data/mockData';
import { listingService } from '@/services/listingService';
import { apiRequest } from '@/lib/apiClient';

export const initialAgreementState: RentalAgreementState = {
  landlordName: 'Mr. Karim',
  landlordPhone: '+880 1XXX-XXXXXX',
  landlordEmail: 'karim@example.com',
  tenantName: 'Rafiq Hasan',
  tenantPhone: '+880 1XXX-XXXXXX',
  tenantEmail: 'rafiq@example.com',

  propertyAddress: 'Flat 4B, House 12, Road 5, Dhanmondi, Dhaka',
  floorUnit: '4B',
  propertyType: 'Flat',
  bedrooms: '3',

  startDate: '2026-11-01',
  durationMonths: 24,
  monthlyRent: 28000,
  securityDeposit: 56000,
  rentDueDay: 5,
  paymentMethod: 'Bank transfer',
  lateFeePerDay: 100,
  noticePeriodDays: 60,

  incrementType: 'fixed',
  increaseAmount: 1500,
  increasePercentage: 5,
  repeatEveryMonths: 12,
  firstIncreaseDate: '2027-11-01',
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
    landlordName: listing.landlordName || 'Mr. Karim Chowdhury',
    landlordPhone: listing.landlordPhone || '+880 1711-XXXXXX',
    landlordEmail: listing.landlordEmail || 'landlord@rentabasa.com',
    tenantName: 'Rafiq Hasan',
    tenantPhone: '+880 1912-XXXXXX',
    tenantEmail: 'rafiq@example.com',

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
class AgreementService {
  private agreements: Map<string, RentalAgreementState> = new Map();

  constructor() {
    // Pre-populate with initial agreement for default prop-1
    this.agreements.set('prop-1', { ...initialAgreementState });
  }

  private getStorageKey(propertyId: string): string {
    return `rent_a_basa_agreement_${propertyId}`;
  }

  async getAgreement(propertyId: string = 'prop-1'): Promise<RentalAgreementState> {
    await new Promise((resolve) => setTimeout(resolve, 60));

    // 1. Try browser localStorage if available
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem(this.getStorageKey(propertyId));
        if (cached) {
          const parsed = JSON.parse(cached) as RentalAgreementState;
          this.agreements.set(propertyId, parsed);
          return { ...parsed };
        }
      } catch {
        // Fallback to memory
      }
    }

    // 2. Check memory map
    if (this.agreements.has(propertyId)) {
      return { ...this.agreements.get(propertyId)! };
    }

    // 3. Generate unique tailored agreement from listing metadata (DB or mock)
    const listing =
      mockListings.find((l) => l.id === propertyId) ??
      (await listingService.getListingById(propertyId));
    const newAgreement = listing
      ? { ...createAgreementForListing(listing), agreementId: undefined as string | undefined }
      : { ...initialAgreementState };

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(propertyId)) {
      try {
        const listRes = await apiRequest<{
          agreements: Array<{
            id: string;
            listing_id: string;
            status?: string;
            blockchain_tx_hash?: string | null;
          }>;
        }>('/api/v1/agreements');
        const matched = listRes.agreements?.find(
          (a) => a.id === propertyId || a.listing_id === propertyId
        );
        if (matched) {
          newAgreement.agreementId = matched.id;
          if (matched.status === 'locked' || matched.status === 'active') {
            newAgreement.isLocked = true;
            newAgreement.tenantSigned = true;
          }
          if (matched.blockchain_tx_hash) {
            newAgreement.blockchainTxHash = matched.blockchain_tx_hash;
          }
        }
      } catch {
        // Keep generated draft if user has no matching agreement yet
      }
    }

    this.agreements.set(propertyId, newAgreement);

    // Save to storage
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(this.getStorageKey(propertyId), JSON.stringify(newAgreement));
      } catch {
        // Ignore storage errors
      }
    }

    return { ...newAgreement };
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
