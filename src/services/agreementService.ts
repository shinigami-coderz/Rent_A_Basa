import { RentalAgreementState, Listing } from '@/types';
import { mockListings } from '@/data/mockData';
import { listingService } from '@/services/listingService';
import { apiRequest } from '@/lib/apiClient';
import { authService } from '@/services/authService';
import {
  connectMetaMaskWallet,
  isMetaMaskInstalled,
  signAgreementWithMetaMask,
} from '@/lib/web3';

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
  landlordSigned: false,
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
    landlordId: listing.landlordId,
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
    landlordSigned: false,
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
  property_id?: string | null;
  listing_id?: string;
  landlord_id?: string;
  landlord_name?: string;
  landlord_email?: string;
  landlord_phone?: string;
  tenant_id?: string;
  tenant_name?: string;
  tenant_email?: string;
  tenant_phone?: string;
  property_title?: string;
  property_area?: string;
  listing_status?: string | null;
  property_signed_by_another?: boolean;
  status?: string;
  chain_status?: string;
  chain_tx_hash?: string | null;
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
    customRules?: string[];
  };
}

function serializeCustomConditions(
  conditions: RentalAgreementState['conditions']
): string[] {
  const defaultTitles = new Set([
    'Deposit received',
    'Move-in condition log signed',
    'Identity verified',
    'Notice before moving out',
  ]);
  const custom = conditions.filter((c) => !defaultTitles.has(c.title));
  if (custom.length > 20) {
    throw new Error(
      `At most 20 custom conditions are supported per agreement (currently ${custom.length}).`
    );
  }
  return custom.map((c) => {
    // Preserve legacy plain-string rules without duplicating title as description
    if (
      c.description === c.title &&
      c.stage === 'during_tenancy' &&
      c.required &&
      c.title.length <= 200
    ) {
      return c.title;
    }
    const packed = JSON.stringify({
      t: c.title,
      d: c.description,
      s: c.stage,
      r: c.required,
    });
    if (packed.length > 200) {
      throw new Error(
        `Condition "${c.title}" exceeds the 200-character storage limit (${packed.length}/200). Please shorten the title or description.`
      );
    }
    return packed;
  });
}

function hydrateCustomConditions(
  baseConditions: RentalAgreementState['conditions'],
  customRules?: string[]
): RentalAgreementState['conditions'] {
  if (!Array.isArray(customRules) || customRules.length === 0) {
    return baseConditions;
  }
  const existingTitles = new Set(baseConditions.map((c) => c.title));
  const extra: RentalAgreementState['conditions'] = [];
  customRules.forEach((raw, idx) => {
    const trimmed = (raw || '').trim();
    if (!trimmed) return;
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed) as {
          t?: string;
          d?: string;
          s?: 'before_move_in' | 'during_tenancy';
          r?: boolean;
        };
        if (parsed.t) {
          if (existingTitles.has(parsed.t)) {
            return;
          }
          existingTitles.add(parsed.t);
          extra.push({
            id: `custom-${idx}-${parsed.t.slice(0, 12)}`,
            title: parsed.t,
            description: parsed.d || parsed.t,
            stage:
              parsed.s === 'before_move_in' ? 'before_move_in' : 'during_tenancy',
            required: parsed.r ?? true,
            accepted: true,
          });
          return;
        }
      } catch {
        // Fall through to plain string only for non-JSON values
      }
    }
    if (!existingTitles.has(trimmed)) {
      existingTitles.add(trimmed);
      extra.push({
        id: `custom-${idx}-${trimmed.slice(0, 12)}`,
        title: trimmed,
        description: trimmed,
        stage: 'during_tenancy',
        required: true,
        accepted: true,
      });
    }
  });
  return [...baseConditions, ...extra];
}

function hydrateFromServerAgreement(
  base: RentalAgreementState,
  matched: ServerAgreementRow
): RentalAgreementState {
  const t = matched.terms_json || {};
  const isLocked =
    matched.status === 'locked' ||
    matched.status === 'active' ||
    matched.status === 'completed';
  return {
    ...base,
    agreementId: matched.id,
    landlordId: matched.landlord_id || base.landlordId,
    landlordName: matched.landlord_name || t.landlordName || base.landlordName,
    landlordPhone: matched.landlord_phone || t.landlordPhone || base.landlordPhone,
    landlordEmail: matched.landlord_email || t.landlordEmail || base.landlordEmail,
    tenantName: matched.tenant_name || t.tenantName || base.tenantName,
    tenantPhone: matched.tenant_phone || t.tenantPhone || base.tenantPhone,
    tenantEmail: matched.tenant_email || t.tenantEmail || base.tenantEmail,
    propertyAddress:
      t.propertyAddress ||
      (matched.property_title
        ? `${matched.property_title}${matched.property_area ? `, ${matched.property_area}` : ''}`
        : base.propertyAddress),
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
    conditions: hydrateCustomConditions(base.conditions, t.customRules),
    isLocked,
    isAcknowledged: isLocked || base.isAcknowledged,
    landlordSigned: Boolean(matched.landlord_signed_at) || isLocked,
    tenantSigned: Boolean(matched.tenant_signed_at) || isLocked,
    blockchainTxHash:
      matched.chain_tx_hash ?? matched.blockchain_tx_hash ?? base.blockchainTxHash,
  };
}

class AgreementService {
  private agreements: Map<string, RentalAgreementState> = new Map();

  private getStorageKey(propertyId: string): string {
    return `rent_a_basa_agreement_${propertyId || 'default'}`;
  }

  async getActiveTenantTenancy(): Promise<{
    agreementId: string;
    propertyId?: string | null;
  } | null> {
    try {
      const res = await apiRequest<{ agreements: ServerAgreementRow[] }>(
        '/api/v1/agreements'
      );
      const active = (res.agreements || []).find(
        (a) =>
          a.status === 'locked' ||
          a.status === 'active' ||
          (Boolean(a.tenant_signed_at) &&
            a.status !== 'completed' &&
            a.status !== 'terminated')
      );
      if (!active) return null;
      return {
        agreementId: active.id,
        propertyId: active.property_id || active.listing_id || null,
      };
    } catch {
      return null;
    }
  }

  async listUserAgreementsAndProperties(user: {
    id: string;
    role: 'tenant' | 'landlord' | 'admin';
  }): Promise<
    Array<{
      key: string;
      hrefId: string;
      agreementId?: string;
      listingId?: string;
      title: string;
      area: string;
      monthlyRent: number;
      status: string;
      landlordName?: string;
      tenantName?: string;
      landlordSigned: boolean;
      tenantSigned: boolean;
      isLocked: boolean;
    }>
  > {
    let serverAgreements: ServerAgreementRow[] = [];
    try {
      const res = await apiRequest<{ agreements: ServerAgreementRow[] }>('/api/v1/agreements');
      serverAgreements = res.agreements || [];
    } catch {
      serverAgreements = [];
    }

    type AgreementHubItem = {
      key: string;
      hrefId: string;
      agreementId?: string;
      listingId?: string;
      title: string;
      area: string;
      monthlyRent: number;
      status: string;
      landlordName?: string;
      tenantName?: string;
      landlordSigned: boolean;
      tenantSigned: boolean;
      isLocked: boolean;
    };

    const visibleServerAgreements = serverAgreements.filter((a) => {
      const isSignedOrLocked =
        a.status === 'locked' ||
        a.status === 'active' ||
        a.status === 'completed' ||
        a.status === 'terminated' ||
        Boolean(a.landlord_signed_at) ||
        Boolean(a.tenant_signed_at);
      if (isSignedOrLocked) return true;
      // Keep unsigned drafts visible until the property is signed/rented by someone
      if (a.listing_status === 'rented' || a.property_signed_by_another) {
        return false;
      }
      return true;
    });

    const items: AgreementHubItem[] = visibleServerAgreements.map((a) => {
      const isLocked =
        a.status === 'locked' || a.status === 'active' || a.status === 'completed';
      const landlordSigned = Boolean(a.landlord_signed_at) || isLocked;
      const tenantSigned = Boolean(a.tenant_signed_at) || isLocked;
      const resolvedStatus = isLocked
        ? a.status || 'locked'
        : landlordSigned || tenantSigned
          ? 'awaiting_counterparty_signature'
          : a.status || 'draft';
      return {
        key: `agr-${a.id}`,
        hrefId: a.id,
        agreementId: a.id,
        listingId: a.property_id || a.listing_id || undefined,
        title:
          a.property_title ||
          a.terms_json?.propertyAddress ||
          'Rental Agreement',
        area: a.property_area || '',
        monthlyRent: Number(a.terms_json?.monthlyRentBdt || 0),
        status: resolvedStatus,
        landlordName: a.landlord_name || a.terms_json?.landlordName,
        tenantName: a.tenant_name || a.terms_json?.tenantName,
        landlordSigned,
        tenantSigned,
        isLocked,
      };
    });

    if (user.role === 'landlord') {
      try {
        const allListings = await listingService.getListings();
        const myListings = allListings.filter((l) => l.landlordId === user.id);
        const coveredListingIds = new Set(
          items
            .filter(
              (i) => i.status !== 'completed' && i.status !== 'terminated'
            )
            .map((i) => i.listingId)
            .filter(Boolean)
        );
        for (const l of myListings) {
          if (!coveredListingIds.has(l.id)) {
            items.push({
              key: `lst-${l.id}`,
              hrefId: l.id,
              agreementId: undefined,
              listingId: l.id,
              title: l.title,
              area: l.area,
              monthlyRent: l.rent,
              status: l.status === 'rented' ? 'rented' : 'no_agreement',
              landlordName: l.landlordName,
              tenantName: undefined,
              landlordSigned: false,
              tenantSigned: false,
              isLocked: l.status === 'rented',
            });
          }
        }
      } catch {
        // Ignore listing fetch error
      }
    }

    return items;
  }

  async getAgreement(propertyId: string = ''): Promise<RentalAgreementState | null> {
    const cacheKey = propertyId || 'default';

    // 1. Check backend agreements first (real user agreements)
    let matchedServerAgreement: ServerAgreementRow | undefined;
    let serverAgreementsList: ServerAgreementRow[] = [];
    try {
      const listRes = await apiRequest<{
        agreements: ServerAgreementRow[];
      }>('/api/v1/agreements');
      serverAgreementsList = listRes.agreements || [];
      if (propertyId) {
        matchedServerAgreement =
          serverAgreementsList.find((a) => a.id === propertyId) ??
          serverAgreementsList.find(
            (a) =>
              (a.property_id === propertyId || a.listing_id === propertyId) &&
              a.status !== 'completed' &&
              a.status !== 'terminated'
          );
      } else if (serverAgreementsList.length) {
        matchedServerAgreement =
          serverAgreementsList.find(
            (a) => a.status !== 'completed' && a.status !== 'terminated'
          ) ?? serverAgreementsList[0];
      }
    } catch {
      // Unauthenticated or no agreements yet
    }

    // 2. If no propertyId was requested and user has no existing agreement, ask them to pick a property
    if (!propertyId && !matchedServerAgreement) {
      return null;
    }

    // 3. Resolve listing metadata from live API first (fallback to mock only if unavailable)
    const targetListingId =
      matchedServerAgreement?.property_id ||
      matchedServerAgreement?.listing_id ||
      propertyId;
    let listing: Listing | null = null;
    if (targetListingId) {
      listing =
        (await listingService.getListingById(targetListingId)) ??
        mockListings.find((l) => l.id === targetListingId) ??
        null;
    }

    // If opened by listingId (not exact agreement.id) and the listing is currently 'active'
    // (re-listed after move-out), do not lock it with a previous tenancy's locked/completed agreement.
    if (
      matchedServerAgreement &&
      propertyId &&
      matchedServerAgreement.id !== propertyId &&
      listing?.status === 'active' &&
      (matchedServerAgreement.status === 'locked' ||
        matchedServerAgreement.status === 'active' ||
        matchedServerAgreement.status === 'completed' ||
        matchedServerAgreement.status === 'terminated')
    ) {
      matchedServerAgreement = serverAgreementsList.find(
        (a) =>
          (a.property_id === propertyId || a.listing_id === propertyId) &&
          (a.status === 'draft' ||
            a.status === 'pending_confirmation' ||
            a.status === 'confirmed')
      );
    }

    let resolved: RentalAgreementState = listing
      ? { ...createAgreementForListing(listing), agreementId: undefined }
      : { ...initialAgreementState };

    if (matchedServerAgreement) {
      resolved = hydrateFromServerAgreement(resolved, matchedServerAgreement);
    }

    // 4. Apply saved local draft ONLY if neither party has signed and it is not locked;
    //    otherwise purge any leftover local draft so a signed agreement never stays in draft.
    const isSignedOrLocked =
      resolved.isLocked || resolved.landlordSigned || resolved.tenantSigned;
    if (typeof window !== 'undefined') {
      try {
        if (isSignedOrLocked) {
          localStorage.removeItem(this.getStorageKey(cacheKey));
          if (resolved.agreementId) {
            localStorage.removeItem(this.getStorageKey(resolved.agreementId));
          }
        } else {
          const cached = localStorage.getItem(this.getStorageKey(cacheKey));
          if (cached) {
            const parsed = JSON.parse(cached) as RentalAgreementState;
            resolved = {
              ...resolved,
              ...parsed,
              agreementId: resolved.agreementId,
              // Never trust localStorage for party identity or lock/signature flags
              tenantName: resolved.tenantName,
              tenantPhone: resolved.tenantPhone,
              tenantEmail: resolved.tenantEmail,
              blockchainTxHash: resolved.blockchainTxHash,
              isLocked: resolved.isLocked,
              landlordSigned: resolved.landlordSigned,
              tenantSigned: resolved.tenantSigned,
            };
          }
        }
      } catch {
        // Ignore storage errors
      }
    }

    this.agreements.set(cacheKey, resolved);
    return { ...resolved };
  }

  async saveDraft(
    propertyId: string = '',
    data: Partial<RentalAgreementState>
  ): Promise<{ success: boolean }> {
    const cacheKey = propertyId || 'default';
    const current = (await this.getAgreement(propertyId)) ?? { ...initialAgreementState };
    if (current.isLocked || current.landlordSigned || current.tenantSigned) {
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem(this.getStorageKey(cacheKey));
          if (current.agreementId) {
            localStorage.removeItem(this.getStorageKey(current.agreementId));
          }
        } catch {
          // Ignore storage errors
        }
      }
      throw new Error('Signed or locked agreements cannot be saved as a draft.');
    }
    const updated: RentalAgreementState = {
      ...current,
      ...data,
    };

    this.agreements.set(cacheKey, updated);

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (updated.agreementId && uuidRegex.test(updated.agreementId)) {
      const start = new Date(updated.startDate || new Date().toISOString().slice(0, 10));
      const end = new Date(start);
      end.setMonth(end.getMonth() + Math.max(1, Number(updated.durationMonths || 12)));
      const endDate = end.toISOString().slice(0, 10);
      const templateType =
        updated.propertyType?.toLowerCase() === 'sublet' ||
        updated.propertyType?.toLowerCase() === 'room'
          ? 'SubletRoom'
          : 'FixedTermTenancy';
      const rentIncrementPolicy =
        updated.incrementType === 'never'
          ? { type: 'none' as const }
          : updated.incrementType === 'percentage'
            ? {
                type: 'percentage' as const,
                percentage: Math.min(20, Math.max(1, Number(updated.increasePercentage || 5))),
                effectiveAfterMonths: Math.max(6, Number(updated.repeatEveryMonths || 12)),
                ...(updated.rentCap ? { maxCapBdt: Number(updated.rentCap) } : {}),
              }
            : {
                type: 'fixed_bdt' as const,
                amountBdt: Math.max(1, Number(updated.increaseAmount || 1000)),
                effectiveAfterMonths: Math.max(6, Number(updated.repeatEveryMonths || 12)),
              };

      await apiRequest(`/api/v1/agreements/${encodeURIComponent(updated.agreementId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          templateType,
          templateVersion: '1.0.0',
          monthlyRentBdt: Math.max(1, Number(updated.monthlyRent || 1000)),
          depositBdt: Math.max(0, Number(updated.securityDeposit || 0)),
          rentDueDay: Math.min(28, Math.max(1, Number(updated.rentDueDay || 5))),
          noticePeriodDays: Math.min(180, Math.max(30, Number(updated.noticePeriodDays || 60))),
          startDate: updated.startDate || new Date().toISOString().slice(0, 10),
          endDate,
          rentIncrement: rentIncrementPolicy,
          utilities: {
            electricity: updated.utilities.electricity ? 'landlord' : 'tenant',
            water: updated.utilities.water ? 'landlord' : 'tenant',
            gas: updated.utilities.gas ? 'landlord' : 'tenant',
            serviceCharge: updated.utilities.serviceCharge ? 'landlord' : 'tenant',
            internet: updated.utilities.internet ? 'landlord' : 'tenant',
          },
          customRules: serializeCustomConditions(updated.conditions),
        }),
      });
    }

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(this.getStorageKey(cacheKey), JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
    }

    return { success: true };
  }

  async finalizeAndLock(
    propertyId: string = '',
    data: RentalAgreementState
  ): Promise<{
    success: boolean;
    txHash: string;
    isLocked?: boolean;
    agreementId?: string;
    landlordSigned?: boolean;
    tenantSigned?: boolean;
  }> {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    let targetAgreementId =
      data.agreementId && uuidRegex.test(data.agreementId)
        ? data.agreementId
        : undefined;

    // If no backend agreement exists yet and propertyId is a listing UUID, create one for tenant
    if (!targetAgreementId && uuidRegex.test(propertyId)) {
      try {
        const [currentUser, listingRes] = await Promise.all([
          authService.getCurrentUser(),
          apiRequest<{ listing?: { id: string; author_id?: string; title?: string; address?: string } }>(
            `/api/v1/listings/${encodeURIComponent(propertyId)}`
          ),
        ]);
        const landlordId = listingRes.listing?.author_id;
        if (
          currentUser &&
          currentUser.role === 'tenant' &&
          landlordId &&
          landlordId !== currentUser.id
        ) {
          const start = new Date(data.startDate || new Date().toISOString().slice(0, 10));
          const end = new Date(start);
          end.setMonth(end.getMonth() + Math.max(1, Number(data.durationMonths || 12)));
          const endDate = end.toISOString().slice(0, 10);

          const templateType =
            data.propertyType?.toLowerCase() === 'sublet' ||
            data.propertyType?.toLowerCase() === 'room'
              ? 'SubletRoom'
              : 'FixedTermTenancy';

          const rentIncrementPolicy =
            data.incrementType === 'never'
              ? { type: 'none' as const }
              : data.incrementType === 'percentage'
                ? {
                    type: 'percentage' as const,
                    percentage: Math.min(20, Math.max(1, Number(data.increasePercentage || 5))),
                    effectiveAfterMonths: Math.max(6, Number(data.repeatEveryMonths || 12)),
                    ...(data.rentCap ? { maxCapBdt: Number(data.rentCap) } : {}),
                  }
                : {
                    type: 'fixed_bdt' as const,
                    amountBdt: Math.max(1, Number(data.increaseAmount || 1000)),
                    effectiveAfterMonths: Math.max(6, Number(data.repeatEveryMonths || 12)),
                  };

          const createdRes = await apiRequest<{
            agreement: { id: string };
          }>('/api/v1/agreements', {
            method: 'POST',
            body: JSON.stringify({
              propertyId,
              landlordId,
              tenantId: currentUser.id,
              templateType,
              terms: {
                templateType,
                templateVersion: '1.0.0',
                monthlyRentBdt: Math.max(1, Number(data.monthlyRent || 1000)),
                depositBdt: Math.max(0, Number(data.securityDeposit || 0)),
                rentDueDay: Math.min(28, Math.max(1, Number(data.rentDueDay || 5))),
                noticePeriodDays: Math.min(180, Math.max(30, Number(data.noticePeriodDays || 60))),
                startDate: data.startDate || new Date().toISOString().slice(0, 10),
                endDate,
                rentIncrement: rentIncrementPolicy,
                utilities: {
                  electricity: data.utilities.electricity ? 'landlord' : 'tenant',
                  water: data.utilities.water ? 'landlord' : 'tenant',
                  gas: data.utilities.gas ? 'landlord' : 'tenant',
                  serviceCharge: data.utilities.serviceCharge ? 'landlord' : 'tenant',
                  internet: data.utilities.internet ? 'landlord' : 'tenant',
                },
                customRules: serializeCustomConditions(data.conditions),
              },
            }),
          });
          targetAgreementId = createdRes.agreement.id;
        }
      } catch (createErr) {
        // Re-throw real backend validation/role/NID/availability errors
        if (
          createErr instanceof Error &&
          (createErr.message.includes('NID') ||
            createErr.message.includes('tenant') ||
            createErr.message.includes('landlord') ||
            createErr.message.includes('not available') ||
            createErr.message.includes('rented') ||
            createErr.message.includes('already have an active') ||
            createErr.message.includes('move-out settlement'))
        ) {
          throw createErr;
        }
      }
    }

    if (targetAgreementId) {
      // 1. Check whether user has MetaMask active/installed; otherwise sign with profile default wallet
      const currentUser = await authService.getCurrentUser();
      const useMetaMask =
        isMetaMaskInstalled() && currentUser?.wallet_source === 'metamask';

      if (useMetaMask) {
        const { address } = await connectMetaMaskWallet();
        await authService.updateProfile({ walletAddress: address });
      }

      // 2. Fetch authoritative agreement status, agreement_hash & contract_address
      const detailRes = await apiRequest<{
        agreement: {
          id: string;
          status?: string;
          agreement_hash: string;
          contract_address?: string | null;
        };
      }>(`/api/v1/agreements/${encodeURIComponent(targetAgreementId)}`);

      // 2b. If agreement is still draft or pending_confirmation, confirm for current user first
      if (
        detailRes.agreement.status === 'draft' ||
        detailRes.agreement.status === 'pending_confirmation'
      ) {
        const confirmRes = await apiRequest<{
          agreement: { status?: string };
        }>(`/api/v1/agreements/${encodeURIComponent(targetAgreementId)}/confirm`, {
          method: 'POST',
        });

        if (confirmRes.agreement?.status !== 'confirmed') {
          throw new Error(
            'Your confirmation is recorded. Waiting for the other party to confirm the agreement terms before signing.'
          );
        }
      }

      // 3. Sign canonical digest via MetaMask or Profile Default Wallet
      let signPayload: { signature?: string; useDefaultWallet?: boolean };
      if (useMetaMask) {
        const { signature } = await signAgreementWithMetaMask({
          agreementId: targetAgreementId,
          agreementHash: detailRes.agreement.agreement_hash,
          contractAddress: detailRes.agreement.contract_address || undefined,
        });
        signPayload = { signature };
      } else {
        signPayload = { useDefaultWallet: true };
      }

      // 4. Submit ECDSA signature to backend
      const res = await apiRequest<{
        agreement?: {
          id: string;
          status?: string;
          landlord_signed_at?: string | null;
          tenant_signed_at?: string | null;
          chain_tx_hash?: string | null;
          blockchain_tx_hash?: string | null;
        };
      }>(`/api/v1/agreements/${encodeURIComponent(targetAgreementId)}/sign`, {
        method: 'POST',
        body: JSON.stringify(signPayload),
      });

      const txHash =
        res.agreement?.chain_tx_hash || res.agreement?.blockchain_tx_hash || '';
      const locked =
        res.agreement?.status === 'locked' ||
        res.agreement?.status === 'active' ||
        res.agreement?.status === 'completed';
      const landlordSigned = Boolean(res.agreement?.landlord_signed_at) || locked;
      const tenantSigned = Boolean(res.agreement?.tenant_signed_at) || locked;

      const updated: RentalAgreementState = {
        ...data,
        agreementId: res.agreement?.id || targetAgreementId,
        isLocked: locked,
        landlordSigned,
        tenantSigned,
        ...(txHash ? { blockchainTxHash: txHash } : {}),
      };
      this.agreements.set(propertyId || 'default', updated);
      if (typeof window !== 'undefined') {
        try {
          if (locked || landlordSigned || tenantSigned) {
            localStorage.removeItem(this.getStorageKey(propertyId || 'default'));
            if (updated.agreementId) {
              localStorage.removeItem(this.getStorageKey(updated.agreementId));
            }
          } else {
            localStorage.setItem(this.getStorageKey(propertyId || 'default'), JSON.stringify(updated));
          }
        } catch {
          // Ignore storage errors
        }
      }
      return {
        success: true,
        txHash,
        isLocked: locked,
        agreementId: updated.agreementId,
        landlordSigned,
        tenantSigned,
      };
    }

    // No persisted DB agreement exists yet (e.g. landlord opened agreement before any tenant initiated)
    const activeUser = await authService.getCurrentUser();
    if (activeUser?.role === 'landlord') {
      throw new Error(
        'No tenant has initiated an agreement for this property yet. Save your draft terms now; signing will unlock once a tenant starts the agreement from the listing.'
      );
    }

    throw new Error(
      'Unable to locate or create a persisted agreement for this property. Please open the agreement from a valid property listing.'
    );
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
