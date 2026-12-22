import { apiRequest } from "@/lib/apiClient";
import { authService, type AuthUser } from "@/services/authService";
import type {
  PaymentMonthRecord,
  TenancyDetails,
  UserProfile,
} from "@/data/mockProfile";

export interface ServerAgreementSummary {
  id: string;
  landlord_id?: string;
  tenant_id?: string;
  property_id?: string | null;
  listing_id?: string;
  property_title?: string;
  property_area?: string;
  landlord_name?: string;
  tenant_name?: string;
  status?: string;
  terms_json?: {
    monthlyRentBdt?: number;
    depositBdt?: number;
    startDate?: string;
    endDate?: string;
    propertyAddress?: string;
  };
  chain_tx_hash?: string | null;
  blockchain_tx_hash?: string | null;
}

export interface TenantAgreementItem {
  agreementId: string;
  tenantName: string;
  landlordName: string;
  propertyTitle: string;
  tenancy: TenancyDetails;
  payments: PaymentMonthRecord[];
}

export interface ServerPaymentRow {
  id: string;
  month_label?: string;
  due_date?: string;
  amount_bdt: string | number;
  status: string;
  paid_at?: string | null;
  payment_method?: string | null;
  reference_note?: string | null;
  transaction_reference?: string | null;
  record_hash?: string | null;
}

export function mapPaymentMethodToLabel(
  method?: string | null
): PaymentMonthRecord["paymentMethod"] {
  switch (method) {
    case "bkash":
      return "bKash";
    case "nagad":
      return "Nagad";
    case "bank_transfer":
      return "Bank Transfer";
    case "cash":
      return "Cash";
    case "other":
      return "Other";
    default:
      return undefined;
  }
}

export function mapLabelToPaymentMethod(
  label: NonNullable<PaymentMonthRecord["paymentMethod"]>
): "bkash" | "nagad" | "bank_transfer" | "cash" | "other" {
  switch (label) {
    case "bKash":
      return "bkash";
    case "Nagad":
      return "nagad";
    case "Bank Transfer":
      return "bank_transfer";
    case "Cash":
      return "cash";
    case "Other":
      return "other";
  }
}

export function mapServerPaymentToRecord(
  p: ServerPaymentRow,
  idx: number
): PaymentMonthRecord {
  const parsedDue = p.due_date ? new Date(p.due_date) : null;
  const validDue = parsedDue && !Number.isNaN(parsedDue.getTime()) ? parsedDue : null;
  const label =
    p.month_label ||
    (validDue
      ? validDue.toLocaleDateString("en-GB", { month: "long", year: "numeric" })
      : `Month ${idx + 1}`);
  const monthShort = validDue
    ? validDue.toLocaleDateString("en-GB", { month: "short" })
    : label.slice(0, 3);
  const dueYear = validDue ? validDue.getFullYear() : new Date().getFullYear();

  let status: PaymentMonthRecord["status"] = "upcoming";
  if (p.status === "confirmed") {
    status = "paid";
  } else if (p.status === "pending_confirmation" || p.status === "recorded") {
    status = "pending";
  } else if (p.status === "disputed") {
    status = "disputed";
  } else if (p.status === "overdue") {
    status = "overdue";
  } else if (p.status === "paid_late") {
    status = "paid_late";
  }

  const parsedPaid = p.paid_at ? new Date(p.paid_at) : null;
  const validPaid =
    parsedPaid && !Number.isNaN(parsedPaid.getTime()) ? parsedPaid : null;
  const now = new Date();
  const isFutureMonth = validDue
    ? validDue.getFullYear() > now.getFullYear() ||
      (validDue.getFullYear() === now.getFullYear() &&
        validDue.getMonth() > now.getMonth())
    : false;
  const isPaidBeforeDueMonth =
    validDue && validPaid
      ? validPaid.getFullYear() < validDue.getFullYear() ||
        (validPaid.getFullYear() === validDue.getFullYear() &&
          validPaid.getMonth() < validDue.getMonth())
      : false;
  const isAdvance =
    (status === "paid" || status === "paid_late" || status === "pending") &&
    (isFutureMonth || isPaidBeforeDueMonth);

  return {
    id: p.id,
    month: label,
    monthShort,
    year: dueYear,
    dueDate: p.due_date ? String(p.due_date).slice(0, 10) : "—",
    amount: Number(p.amount_bdt),
    status,
    rawStatus: p.status,
    isAdvance,
    paidDate: p.paid_at ? p.paid_at.slice(0, 10) : undefined,
    paymentMethod: mapPaymentMethodToLabel(p.payment_method),
    txReference: p.transaction_reference || p.reference_note || undefined,
    receiptFingerprint: p.record_hash
      ? `0x${p.record_hash.slice(0, 4)}...${p.record_hash.slice(-4)}`
      : undefined,
  };
}

export function buildUserProfile(user: AuthUser): UserProfile {
  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return {
    name: user.name,
    initials: initials || "U",
    avatarUrl: user.avatar_url ?? null,
    walletAddress: user.wallet_address,
    defaultWalletAddress: user.default_wallet_address ?? null,
    walletSource: user.wallet_source ?? "profile_default",
    walletLinks: user.walletLinks ?? [],
    role: user.role,
    isVerified: Boolean(user.is_active ?? true),
    phone: user.phone,
    email: user.email,
    currentAddress: "—",
    landlordName: "—",
    communityName: "Rent_A_Basa Member",
    flat: "—",
  };
}

export const emptyTenancyDetails: TenancyDetails = {
  propertyTitle: "No active tenancy agreement yet",
  listingId: "",
  monthlyRent: 0,
  startDate: "—",
  endDate: "—",
  depositAmount: 0,
  depositStatus: "Not recorded",
  blockchainHash: "—",
  agreementStatus: "No active agreement",
};

export const profileService = {
  async loadProfileAndTenancy(): Promise<{
    user: AuthUser | null;
    profile: UserProfile | null;
    agreementId: string | null;
    tenancy: TenancyDetails;
    payments: PaymentMonthRecord[];
    landlordTenants: TenantAgreementItem[];
  }> {
    const user = await authService.getCurrentUser();
    if (!user) {
      return {
        user: null,
        profile: null,
        agreementId: null,
        tenancy: emptyTenancyDetails,
        payments: [],
        landlordTenants: [],
      };
    }

    const profile = buildUserProfile(user);
    const [data, commRes] = await Promise.all([
      apiRequest<{ agreements: ServerAgreementSummary[] }>("/api/v1/agreements"),
      apiRequest<{ communities?: Array<{ name?: string }> }>(
        "/api/v1/communities?mine=true"
      ).catch(() => ({ communities: [] })),
    ]);

    if (commRes.communities?.[0]?.name) {
      profile.communityName = commRes.communities[0].name;
    }

    const allAgreements = data.agreements || [];

    const buildTenancy = (ag: ServerAgreementSummary): TenancyDetails => {
      const resolvedTxHash = ag.chain_tx_hash || ag.blockchain_tx_hash;
      return {
        propertyTitle: ag.property_title || `Agreement #${ag.id.slice(0, 8)}`,
        listingId: ag.property_id || ag.listing_id || "",
        monthlyRent: Number(ag.terms_json?.monthlyRentBdt || 0),
        startDate: ag.terms_json?.startDate || "—",
        endDate: ag.terms_json?.endDate || "—",
        depositAmount: Number(ag.terms_json?.depositBdt || 0),
        depositStatus: resolvedTxHash
          ? "Recorded on-chain"
          : "Recorded in agreement",
        blockchainHash: resolvedTxHash || "Pending anchor",
        agreementStatus: ag.status || "active",
      };
    };

    let landlordTenants: TenantAgreementItem[] = [];
    if (user.role === "landlord") {
      const relevantAgreements = allAgreements.filter(
        (a) =>
          (a.status === "locked" ||
            a.status === "active" ||
            a.status === "completed") &&
          (!a.landlord_id || a.landlord_id === user.id)
      );
      landlordTenants = await Promise.all(
        relevantAgreements.map(async (ag) => {
          const payData = await apiRequest<{ payments: ServerPaymentRow[] }>(
            `/api/v1/agreements/${encodeURIComponent(ag.id)}/payments`
          ).catch(() => ({ payments: [] }));
          return {
            agreementId: ag.id,
            tenantName: ag.tenant_name || `Tenant (${ag.id.slice(0, 6)})`,
            landlordName: ag.landlord_name || user.name,
            propertyTitle:
              ag.property_title || `Agreement #${ag.id.slice(0, 8)}`,
            tenancy: buildTenancy(ag),
            payments: (payData.payments || []).map(mapServerPaymentToRecord),
          };
        })
      );
    }

    const activeAgreement =
      allAgreements.find(
        (a) => a.status === "locked" || a.status === "active"
      ) ??
      allAgreements.find((a) => a.status === "completed") ??
      allAgreements[0];
    if (!activeAgreement) {
      return {
        user,
        profile,
        agreementId: null,
        tenancy: emptyTenancyDetails,
        payments: [],
        landlordTenants,
      };
    }

    if (activeAgreement.landlord_name) {
      profile.landlordName = activeAgreement.landlord_name;
    }
    if (
      activeAgreement.terms_json?.propertyAddress ||
      activeAgreement.property_title
    ) {
      profile.currentAddress =
        activeAgreement.terms_json?.propertyAddress ||
        `${activeAgreement.property_title}${
          activeAgreement.property_area ? `, ${activeAgreement.property_area}` : ""
        }`;
    }

    const firstLandlordItem = landlordTenants[0];
    if (user.role === "landlord" && firstLandlordItem) {
      return {
        user,
        profile,
        agreementId: firstLandlordItem.agreementId,
        tenancy: firstLandlordItem.tenancy,
        payments: firstLandlordItem.payments,
        landlordTenants,
      };
    }

    const tenancy = buildTenancy(activeAgreement);

    const payData = await apiRequest<{ payments: ServerPaymentRow[] }>(
      `/api/v1/agreements/${encodeURIComponent(activeAgreement.id)}/payments`
    );

    const payments = (payData.payments || []).map(mapServerPaymentToRecord);
    return {
      user,
      profile,
      agreementId: activeAgreement.id,
      tenancy,
      payments,
      landlordTenants,
    };
  },

  async recordPayment(
    recordId: string,
    data: {
      method: NonNullable<PaymentMonthRecord["paymentMethod"]>;
      paidDate: string;
      txRef: string;
    }
  ): Promise<{ recordHash?: string | null }> {
    const parsedDate = new Date(data.paidDate);
    const paidAtIso = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const res = await apiRequest<{
      payment?: { record_hash?: string | null };
    }>(`/api/v1/payments/${encodeURIComponent(recordId)}/record`, {
      method: "POST",
      body: JSON.stringify({
        paymentMethod: mapLabelToPaymentMethod(data.method),
        paidAt: paidAtIso,
        transactionReference: data.txRef,
      }),
    });

    return { recordHash: res.payment?.record_hash };
  },

  async confirmPayment(paymentId: string, notes?: string): Promise<void> {
    await apiRequest(
      `/api/v1/payments/${encodeURIComponent(paymentId)}/confirm`,
      {
        method: "POST",
        body: JSON.stringify(notes ? { notes } : {}),
      }
    );
  },

  async disputePayment(paymentId: string, reason: string): Promise<void> {
    await apiRequest(
      `/api/v1/payments/${encodeURIComponent(paymentId)}/dispute`,
      {
        method: "POST",
        body: JSON.stringify({ reason }),
      }
    );
  },

  async loadConditionLogs(agreementId: string): Promise<
    Array<{
      id: string;
      log_type: string;
      room_area: string;
      item_condition: string;
      notes?: string | null;
      photo_urls?: string[];
      is_confirmed?: boolean;
    }>
  > {
    const res = await apiRequest<{
      conditionLogs: Array<{
        id: string;
        log_type: string;
        room_area: string;
        item_condition: string;
        notes?: string | null;
        photo_urls?: string[];
        is_confirmed?: boolean;
      }>;
    }>(`/api/v1/agreements/${encodeURIComponent(agreementId)}/condition-logs`);
    return res.conditionLogs || [];
  },

  async confirmConditionLog(logId: string): Promise<void> {
    await apiRequest(
      `/api/v1/condition-logs/${encodeURIComponent(logId)}/confirm`,
      {
        method: "POST",
        body: JSON.stringify({}),
      }
    );
  },

  async loadSettlement(agreementId: string): Promise<{
    proposal: {
      id: string;
      status: string;
      deposit_bdt: string | number;
      total_deductions_bdt: string | number;
      refund_to_tenant_bdt: string | number;
      disputed_amount_bdt: string | number;
      landlord_notes?: string | null;
      tenant_response_notes?: string | null;
      items: Array<{
        id: string;
        area_name: string;
        title: string;
        description: string;
        amount_bdt: string | number;
        evidence_urls: string[];
        status: "proposed" | "accepted" | "disputed";
        tenant_response?: "accepted" | "disputed" | null;
        tenant_comment?: string | null;
      }>;
    } | null;
    settlement: {
      id: string;
      status: "pending_signatures" | "settled";
      deposit_bdt: string | number;
      retained_by_landlord_bdt: string | number;
      refund_to_tenant_bdt: string | number;
      disputed_amount_bdt: string | number;
      settlement_hash: string;
      landlord_signed_at?: string | null;
      tenant_signed_at?: string | null;
    } | null;
  }> {
    return apiRequest(
      `/api/v1/agreements/${encodeURIComponent(agreementId)}/settlement`
    );
  },

  async proposeDeductions(
    agreementId: string,
    payload: {
      landlordNotes?: string;
      items: Array<{
        areaName: string;
        title: string;
        description: string;
        amountBdt: number;
        evidenceUrls: string[];
      }>;
    }
  ) {
    return apiRequest<{ proposal: unknown }>(
      `/api/v1/agreements/${encodeURIComponent(agreementId)}/settlement`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  },

  async respondToDeductions(
    proposalId: string,
    responses: Array<{
      itemId: string;
      response: "accepted" | "disputed";
      comment?: string;
    }>,
    tenantResponseNotes?: string
  ) {
    return apiRequest<{ proposal: unknown }>(
      `/api/v1/deduction-proposals/${encodeURIComponent(proposalId)}/respond`,
      {
        method: "POST",
        body: JSON.stringify({ responses, tenantResponseNotes }),
      }
    );
  },

  async generateSettlement(agreementId: string) {
    return apiRequest<{ settlement: unknown }>(
      `/api/v1/agreements/${encodeURIComponent(agreementId)}/settlement/generate`,
      {
        method: "POST",
        body: JSON.stringify({}),
      }
    );
  },

  async signSettlement(settlementId: string) {
    return apiRequest<{ settlement: unknown }>(
      `/api/v1/settlements/${encodeURIComponent(settlementId)}/sign`,
      {
        method: "POST",
        body: JSON.stringify({}),
      }
    );
  },

  getSettlementPdfUrl(settlementId: string): string {
    return `/api/v1/settlements/${encodeURIComponent(settlementId)}/pdf`;
  },
};
