import { apiRequest } from "@/lib/apiClient";

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export const notificationService = {
  async listNotifications(): Promise<AppNotification[]> {
    const res = await apiRequest<{ notifications: AppNotification[] }>(
      "/api/v1/notifications"
    );
    return res.notifications || [];
  },

  async markAllAsRead(notificationIds?: string[]): Promise<void> {
    await apiRequest("/api/v1/notifications/read", {
      method: "POST",
      body: JSON.stringify(
        notificationIds ? { notificationIds } : { markAll: true }
      ),
    });
  },
};
