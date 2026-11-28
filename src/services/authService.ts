import { apiRequest, ApiError } from "@/lib/apiClient";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "tenant" | "landlord" | "admin";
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
      const res = await apiRequest<{ user: AuthUser }>("/api/v1/auth/me");
      return res.user;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return null;
      }
      throw error;
    }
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

  async getVerificationStatus(): Promise<{
    emailVerified: boolean;
    nidVerified: boolean;
  } | null> {
    try {
      return await apiRequest<{
        emailVerified: boolean;
        nidVerified: boolean;
      }>("/api/v1/auth/verification-status");
    } catch {
      return null;
    }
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
