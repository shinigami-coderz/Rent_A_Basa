import { apiRequest } from "@/lib/apiClient";

export interface TenancyReview {
  id: string;
  agreement_id: string;
  reviewer_id: string;
  target_id: string;
  rating: number;
  review_text: string;
  reply_text?: string | null;
  is_revoked?: boolean;
  created_at: string;
}

export interface SubmitReviewPayload {
  agreementId: string;
  rating: number;
  reviewText: string;
  categoryRatings?: {
    communication: number;
    maintenance: number;
    depositRefundPunctuality: number;
  };
}

export const reviewService = {
  async getReviewsForUser(targetId: string): Promise<TenancyReview[]> {
    const res = await apiRequest<{ reviews: TenancyReview[] }>(
      `/api/v1/reviews?targetId=${encodeURIComponent(targetId)}`
    );
    return res.reviews || [];
  },

  async submitReview(payload: SubmitReviewPayload): Promise<TenancyReview> {
    const res = await apiRequest<{ review: TenancyReview }>("/api/v1/reviews", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.review;
  },

  async replyToReview(reviewId: string, replyText: string): Promise<void> {
    await apiRequest(`/api/v1/reviews/${encodeURIComponent(reviewId)}/reply`, {
      method: "POST",
      body: JSON.stringify({ replyText }),
    });
  },
};
