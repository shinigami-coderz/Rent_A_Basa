import { apiRequest, ApiError } from "@/lib/apiClient";

export interface WalletLinkRecord {
  id: string;
  previous_address: string;
  new_address: string;
  default_wallet_address?: string | null;
  link_type: string;
  linked_at: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "tenant" | "landlord" | "admin";
  wallet_address?: string;
  default_wallet_address?: string | null;
  wallet_source?: "profile_default" | "metamask";
  walletLinks?: WalletLinkRecord[];
  avatar_url?: string | null;
  nid_verified?: boolean;
  nid_verification_status?: NidVerificationStatus;
  disclaimer_accepted?: boolean;
  is_active?: boolean;
  created_at?: string;
}

export interface AuthResponse {
  user: AuthUser;
  tokens: {
    accessToken: string;
    refreshToken: string;
    expiresInSeconds: number;
  };
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface SignupPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: "tenant" | "landlord";
  disclaimerAccepted: boolean;
}

export type NidVerificationStatus =
  | "unverified"
  | "pending"
  | "verified"
  | "rejected";

export interface VerificationStatusResponse {
  emailVerified: boolean;
  emailVerifiedAt?: string | null;
  nidVerified: boolean;
  nidVerifiedAt?: string | null;
  nidVerificationStatus: NidVerificationStatus;
  nidRejectionReason?: string | null;
  latestRequest?: {
    id: string;
    status: NidVerificationStatus;
    nid_number_masked?: string | null;
    nid_front_photo_url?: string | null;
    nid_back_photo_url?: string | null;
    full_name?: string | null;
    date_of_birth?: string | null;
    admin_notes?: string | null;
    created_at?: string;
    reviewed_at?: string | null;
  } | null;
}

export interface SubmitNidPayload {
  nidNumber: string;
  fullName: string;
  dateOfBirth: string;
  nidFrontPhotoUrl: string;
  nidBackPhotoUrl: string;
}

export interface SubmitNidResponse {
  requestId: string;
  status: NidVerificationStatus;
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async signup(payload: SignupPayload): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/api/v1/auth/signup", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async logout(): Promise<void> {
    await apiRequest<{ message: string }>("/api/v1/auth/logout", {
      method: "POST",
    });
  },

  async getCurrentUser(): Promise<AuthUser | null> {
    try {
      const res = await apiRequest<{
        user: AuthUser;
        walletLinks?: WalletLinkRecord[];
      }>("/api/v1/auth/me");
      return {
        ...res.user,
        walletLinks: res.walletLinks ?? [],
      };
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return null;
      }
      throw error;
    }
  },

  async updateProfile(payload: {
    name?: string;
    phone?: string;
    avatarUrl?: string | null;
    walletAddress?: string;
    useDefaultWallet?: true;
  }): Promise<AuthUser> {
    const res = await apiRequest<{
      user: AuthUser;
      walletLinks?: WalletLinkRecord[];
    }>("/api/v1/auth/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return {
      ...res.user,
      walletLinks: res.walletLinks ?? [],
    };
  },

  async verifyEmailWithCode(email: string, code: string): Promise<void> {
    await apiRequest("/api/v1/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ email: email.trim().toLowerCase(), code }),
    });
  },

  async verifyEmailWithToken(token: string): Promise<void> {
    await apiRequest("/api/v1/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
  },

  async resendVerification(email: string): Promise<{ message: string }> {
    return apiRequest<{ message: string }>("/api/v1/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
  },

  async getVerificationStatus(): Promise<VerificationStatusResponse | null> {
    try {
      return await apiRequest<VerificationStatusResponse>(
        "/api/v1/auth/verification-status"
      );
    } catch {
      return null;
    }
  },

  async submitNidVerification(
    payload: SubmitNidPayload
  ): Promise<SubmitNidResponse> {
    return apiRequest<SubmitNidResponse>("/api/v1/auth/verify-nid", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    return apiRequest<{ message: string }>("/api/v1/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
  },

  async resetPasswordWithCode(
    email: string,
    code: string,
    newPassword: string
  ): Promise<{ message: string }> {
    return apiRequest<{ message: string }>("/api/v1/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        code,
        newPassword,
      }),
    });
  },

  async resetPasswordWithToken(
    token: string,
    newPassword: string
  ): Promise<{ message: string }> {
    return apiRequest<{ message: string }>("/api/v1/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, newPassword }),
    });
  },
};
