import { apiRequest } from "@/lib/apiClient";
import type { NidVerificationStatus } from "@/services/authService";

export interface AdminVerificationRequestItem {
  id: string;
  user_id: string;
  verification_type: string;
  status: NidVerificationStatus;
  nid_number_masked?: string | null;
  nid_front_photo_url?: string | null;
  nid_back_photo_url?: string | null;
  full_name?: string | null;
  date_of_birth?: string | null;
  admin_notes?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  created_at: string;
  user_email?: string;
  user_name?: string;
  user_role?: "tenant" | "landlord" | "admin";
}

export interface AdminVerificationsResponse {
  requests: AdminVerificationRequestItem[];
  total: number;
}

export interface ReviewVerificationPayload {
  action: "approve" | "reject";
  adminNotes?: string;
  rejectionReason?: string;
}

export const adminService = {
  async listVerifications(
    status?: string,
    limit = 50,
    offset = 0
  ): Promise<AdminVerificationsResponse> {
    const params = new URLSearchParams();
    if (status && status !== "all") params.set("status", status);
    params.set("limit", String(limit));
    params.set("offset", String(offset));
    return apiRequest<AdminVerificationsResponse>(
      `/api/v1/admin/verifications?${params.toString()}`
    );
  },

  async reviewVerification(
    requestId: string,
    payload: ReviewVerificationPayload
  ): Promise<{ request: AdminVerificationRequestItem }> {
    return apiRequest<{ request: AdminVerificationRequestItem }>(
      `/api/v1/admin/verifications/${requestId}/review`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  },
};
