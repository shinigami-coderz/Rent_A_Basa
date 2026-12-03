import { apiRequest } from "@/lib/apiClient";
import { authService, type AuthUser } from "@/services/authService";
import type {
  PaymentMonthRecord,
  TenancyDetails,
  UserProfile,
} from "@/data/mockProfile";

export interface ServerAgreementSummary {
  id: string;
  listing_id?: string;
  status?: string;
  terms_json?: {
    monthlyRentBdt?: number;
    depositBdt?: number;
    startDate?: string;
    endDate?: string;
  };
  blockchain_tx_hash?: string | null;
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
  const label = p.month_label || `Month ${idx + 1}`;
  const dueYear = p.due_date
    ? Number(p.due_date.slice(0, 4))
    : new Date().getFullYear();

  let status: PaymentMonthRecord["status"] = "upcoming";
  if (p.status === "confirmed" || p.status === "recorded" || p.status === "pending_confirmation") {
    status = "paid";
  } else if (p.status === "overdue") {
    status = "overdue";
  } else if (p.status === "paid_late") {
    status = "paid_late";
  }

  return {
    id: p.id,
    month: label,
    monthShort: label.slice(0, 3),
    year: dueYear,
    dueDate: p.due_date ? p.due_date.slice(0, 10) : "—",
    amount: Number(p.amount_bdt),
    status,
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
  }> {
    const user = await authService.getCurrentUser();
    if (!user) {
      return {
        user: null,
        profile: null,
        agreementId: null,
        tenancy: emptyTenancyDetails,
        payments: [],
      };
    }

    const profile = buildUserProfile(user);
    const data = await apiRequest<{ agreements: ServerAgreementSummary[] }>(
      "/api/v1/agreements"
    );

    const activeAgreement = data.agreements?.[0];
    if (!activeAgreement) {
      return {
        user,
        profile,
        agreementId: null,
        tenancy: emptyTenancyDetails,
        payments: [],
      };
    }

    const tenancy: TenancyDetails = {
      propertyTitle: `Agreement #${activeAgreement.id.slice(0, 8)}`,
      listingId: activeAgreement.listing_id || "",
      monthlyRent: Number(activeAgreement.terms_json?.monthlyRentBdt || 0),
      startDate: activeAgreement.terms_json?.startDate || "—",
      endDate: activeAgreement.terms_json?.endDate || "—",
      depositAmount: Number(activeAgreement.terms_json?.depositBdt || 0),
      depositStatus: activeAgreement.blockchain_tx_hash
        ? "Recorded on-chain"
        : "Recorded in draft",
      blockchainHash: activeAgreement.blockchain_tx_hash || "Pending anchor",
      agreementStatus: activeAgreement.status || "active",
    };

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
    proposal: unknown;
    settlement: { id?: string } | null;
  }> {
    return apiRequest<{
      proposal: unknown;
      settlement: { id?: string } | null;
    }>(`/api/v1/agreements/${encodeURIComponent(agreementId)}/settlement`);
  },

  async respondToDeduction(
    proposalId: string,
    response: "agreed" | "disputed",
    tenantNotes?: string
  ): Promise<void> {
    await apiRequest(
      `/api/v1/deduction-proposals/${encodeURIComponent(proposalId)}/respond`,
      {
        method: "POST",
        body: JSON.stringify({ response, tenantNotes }),
      }
    );
  },

  getSettlementPdfUrl(settlementId: string): string {
    return `/api/v1/settlements/${encodeURIComponent(settlementId)}/pdf`;
  },
};
