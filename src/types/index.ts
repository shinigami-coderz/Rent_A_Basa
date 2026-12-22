export type PropertyType = 'Any' | 'Flat' | 'Room' | 'Duplex' | 'Sublet';

export interface Listing {
  id: string;
  title: string;
  location: string;
  area: string;
  beds: number;
  baths: number;
  sqft: number;
  rent: number;
  propertyType: PropertyType;
  status?: 'draft' | 'active' | 'rented' | 'paused' | 'archived';
  verified: boolean;
  saved?: boolean;
  availableFrom?: string;
  description?: string;
  floor?: string;
  totalFloors?: number;
  facing?: string;
  balconies?: number;
  securityDeposit?: number;
  serviceCharge?: number;
  landlordName?: string;
  landlordPhone?: string;
  landlordEmail?: string;
  landlordId?: string;
  landlordVerified?: boolean;
  amenities: {
    lift?: boolean;
    parking?: boolean;
    generator?: boolean;
    gasSupply?: boolean;
    furnished?: boolean;
    cctv?: boolean;
    securityGuard?: boolean;
    intercom?: boolean;
  };
  cardBgColor?: string;
  accentColor?: string;
  imageUrl?: string;
  images?: string[];
  tags?: string[];
  rating?: number;
}

export type IncrementType = 'never' | 'fixed' | 'percentage';

export interface RentalAgreementState {
  // 1. Parties
  landlordName: string;
  landlordPhone: string;
  landlordEmail: string;
  tenantName: string;
  tenantPhone: string;
  tenantEmail: string;

  // 2. Property
  propertyAddress: string;
  floorUnit: string;
  propertyType: string;
  bedrooms: string;

  // 3. Term and Rent
  startDate: string;
  durationMonths: number;
  monthlyRent: number;
  securityDeposit: number;
  rentDueDay: number;
  paymentMethod: string;
  lateFeePerDay: number;
  noticePeriodDays: number;

  // 4. Rent Increment
  incrementType: IncrementType;
  increaseAmount: number;
  increasePercentage: number;
  repeatEveryMonths: number;
  firstIncreaseDate: string;
  rentCap: number | null;

  // 5. Utilities and Rules
  utilities: {
    water: boolean;
    gas: boolean;
    electricity: boolean;
    internet: boolean;
    serviceCharge: boolean;
  };
  houseRules: {
    petsAllowed: boolean;
    sublettingAllowed: boolean;
    visitorsOvernight: boolean;
    smokingAllowed: boolean;
  };
  additionalNotes: string;

  // 6. Conditions
  conditions: {
    id: string;
    stage: 'before_move_in' | 'during_tenancy';
    title: string;
    description: string;
    required: boolean;
    accepted: boolean;
  }[];

  // Status & Lock
  agreementId?: string;
  landlordId?: string;
  isAcknowledged: boolean;
  landlordSigned: boolean;
  tenantSigned: boolean;
  isLocked: boolean;
  blockchainTxHash?: string;
}
