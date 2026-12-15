export interface UserProfile {
  name: string;
  initials: string;
  avatarUrl?: string | null;
  walletAddress?: string;
  defaultWalletAddress?: string | null;
  walletSource?: "profile_default" | "metamask";
  walletLinks?: Array<{
    id: string;
    previous_address: string;
    new_address: string;
    default_wallet_address?: string | null;
    link_type: string;
    linked_at: string;
  }>;
  role: "tenant" | "landlord" | "admin";
  isVerified: boolean;
  phone: string;
  email: string;
  currentAddress: string;
  landlordName: string;
  communityName: string;
  flat: string;
}

export interface PaymentMonthRecord {
  id: string;
  month: string;
  monthShort: string;
  year: number;
  dueDate: string;
  paidDate?: string;
  amount: number;
  status: "paid" | "paid_late" | "pending" | "upcoming" | "overdue" | "disputed";
  rawStatus?: string;
  isAdvance?: boolean;
  paymentMethod?: "bKash" | "Nagad" | "Bank Transfer" | "Cash" | "Other";
  txReference?: string;
  receiptFingerprint?: string;
}

export interface TenancyDetails {
  propertyTitle: string;
  listingId: string;
  monthlyRent: number;
  startDate: string;
  endDate: string;
  depositAmount: number;
  depositStatus: string;
  blockchainHash: string;
  agreementStatus: string;
}

export const mockUserProfile: UserProfile = {
  name: "Rafiq Hasan",
  initials: "RH",
  role: "tenant",
  isVerified: true,
  phone: "+880 1712-345678",
  email: "rafiq@example.com",
  currentAddress: "Flat 4B, House 12, Road 5, Dhanmondi, Dhaka",
  landlordName: "Mr. Karim",
  communityName: "Green View Apartments",
  flat: "Flat 4B",
};

export const mockTenancyDetails: TenancyDetails = {
  propertyTitle: "Sunlit 3-bed in Dhanmondi",
  listingId: "prop-1",
  monthlyRent: 28000,
  startDate: "12 Jun 2025",
  endDate: "11 Jun 2027",
  depositAmount: 56000,
  depositStatus: "Deposit status recorded on-chain",
  blockchainHash: "0x9f3a8b27c61e44f8d910a34b22c71e89a42d13bc",
  agreementStatus: "Active & Blockchain Anchored",
};

export const mockPaymentTimeline: { month: string; status: "paid" | "paid_late" | "upcoming" }[] = [
  { month: "Dec", status: "paid" },
  { month: "Jan", status: "paid" },
  { month: "Feb", status: "paid" },
  { month: "Mar", status: "paid" },
  { month: "Apr", status: "paid" },
  { month: "May", status: "paid" },
  { month: "Jun", status: "paid_late" },
  { month: "Jul", status: "paid" },
  { month: "Aug", status: "paid" },
  { month: "Sep", status: "paid" },
  { month: "Oct", status: "paid" },
  { month: "Nov", status: "upcoming" },
];

export const initialPaymentRecords: PaymentMonthRecord[] = [
  {
    id: "pay-nov-2026",
    month: "November 2026",
    monthShort: "Nov",
    year: 2026,
    dueDate: "Due 5 Nov",
    amount: 28000,
    status: "upcoming",
  },
  {
    id: "pay-oct-2026",
    month: "October 2026",
    monthShort: "Oct",
    year: 2026,
    dueDate: "Due 5 Oct",
    paidDate: "Paid 3 Oct",
    amount: 28000,
    status: "paid",
    paymentMethod: "bKash",
    txReference: "BK91A72F04",
    receiptFingerprint: "0x4b72...89a1",
  },
  {
    id: "pay-sep-2026",
    month: "September 2026",
    monthShort: "Sep",
    year: 2026,
    dueDate: "Due 5 Sep",
    paidDate: "Paid 4 Sep",
    amount: 28000,
    status: "paid",
    paymentMethod: "Bank Transfer",
    txReference: "EBL-TRX-82914",
    receiptFingerprint: "0x12a9...c308",
  },
  {
    id: "pay-aug-2026",
    month: "August 2026",
    monthShort: "Aug",
    year: 2026,
    dueDate: "Due 5 Aug",
    paidDate: "Paid 2 Aug",
    amount: 28000,
    status: "paid",
    paymentMethod: "bKash",
    txReference: "BK77D91A02",
    receiptFingerprint: "0x88f1...19e0",
  },
  {
    id: "pay-jul-2026",
    month: "July 2026",
    monthShort: "Jul",
    year: 2026,
    dueDate: "Due 5 Jul",
    paidDate: "Paid 6 Jul",
    amount: 28000,
    status: "paid_late",
    paymentMethod: "Cash",
    txReference: "CASH-REC-0726",
    receiptFingerprint: "0xd901...33fa",
  },
];
