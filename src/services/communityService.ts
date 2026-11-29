import { apiRequest, ApiError } from "@/lib/apiClient";
import { authService, type AuthUser } from "@/services/authService";
import type { ChatMessage, CommunityNotice } from "@/data/mockCommunity";

export interface CommunityChannelItem {
  id: string;
  name: string;
  description: string;
  unreadCount?: number;
}

interface ServerNoticeRow {
  id: string;
  title: string;
  body: string;
  category?: string;
  pinned?: boolean;
  created_at?: string;
  posted_by_name?: string;
  posted_by_role?: string;
}

interface ServerMessageRow {
  id: string;
  channel_id: string;
  user_id?: string;
  sender_id?: string;
  sender_name?: string;
  user_name?: string;
  body?: string;
  content?: string;
  created_at: string;
}

export function mapServerNotice(n: ServerNoticeRow): CommunityNotice {
  const cat =
    n.category === "urgent" || n.category === "event" ? n.category : "general";

  return {
    id: n.id,
    title: n.title,
    content: n.body,
    category: cat,
    isPinned: Boolean(n.pinned),
    postedBy: n.posted_by_name || "Building Admin",
    postedRole: n.posted_by_role || "Admin",
    postedAt: n.created_at ? n.created_at.slice(0, 10) : "Today",
    createdAt: n.created_at || new Date().toISOString(),
  };
}

export function mapServerMessage(
  m: ServerMessageRow,
  currentUserId?: string
): ChatMessage {
  const senderId = m.user_id ?? m.sender_id ?? "";
  const senderName = m.user_name ?? m.sender_name ?? "Resident";
  return {
    id: m.id,
    channelId: m.channel_id,
    senderId,
    senderName,
    senderInitials: senderName.slice(0, 2).toUpperCase(),
    senderFlat: "Resident",
    senderRole: "tenant",
    avatarBg: "bg-[#0e6b57]",
    content: m.body ?? m.content ?? "",
    timestamp: new Date(m.created_at).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    isSelf: currentUserId ? senderId === currentUserId : false,
  };
}

export interface UserCommunitySummary {
  id: string;
  name: string;
  area?: string;
  address?: string;
  listing_id?: string | null;
  member_count?: number;
}

export const communityService = {
  async loadCommunityOverview(selectedCommunityId?: string): Promise<{
    user: AuthUser | null;
    communities: UserCommunitySummary[];
    communityId: string | null;
    buildingName: string;
    location: string;
    neighborCount: number;
    channels: CommunityChannelItem[];
    notices: CommunityNotice[];
  }> {
    const user = await authService.getCurrentUser();
    if (!user) {
      return {
        user: null,
        communities: [],
        communityId: null,
        buildingName: "No Community Joined",
        location: "Dhaka, Bangladesh",
        neighborCount: 0,
        channels: [],
        notices: [],
      };
    }

    const listRes = await apiRequest<{
      communities: UserCommunitySummary[];
    }>("/api/v1/communities?mine=true");

    const communities = listRes.communities || [];
    const active =
      (selectedCommunityId
        ? communities.find((c) => c.id === selectedCommunityId)
        : undefined) ?? communities[0];

    if (!active) {
      return {
        user,
        communities: [],
        communityId: null,
        buildingName: "No Community Joined",
        location: "Dhaka, Bangladesh",
        neighborCount: 0,
        channels: [],
        notices: [],
      };
    }

    const [detail, noticesRes] = await Promise.all([
      apiRequest<{
        community?: {
          name?: string;
          area?: string;
          member_count?: number;
        };
        channels?: Array<{
          id: string;
          name: string;
          description?: string;
        }>;
      }>(`/api/v1/communities/${encodeURIComponent(active.id)}`),
      apiRequest<{ notices: ServerNoticeRow[] }>(
        `/api/v1/communities/${encodeURIComponent(active.id)}/notices`
      ).catch((err) => {
        if (err instanceof ApiError && err.status === 403) {
          return { notices: [] as ServerNoticeRow[] };
        }
        throw err;
      }),
    ]);

    return {
      user,
      communities,
      communityId: active.id,
      buildingName: detail.community?.name || active.name,
      location:
        detail.community?.area || active.area || active.address || "Dhaka, Bangladesh",
      neighborCount: Number(
        detail.community?.member_count ?? active.member_count ?? 1
      ),
      channels: (detail.channels || []).map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description || "",
      })),
      notices: (noticesRes.notices || []).map(mapServerNotice),
    };
  },

  async loadChannelMessages(
    channelId: string,
    currentUserId?: string
  ): Promise<ChatMessage[]> {
    const res = await apiRequest<{ messages: ServerMessageRow[] }>(
      `/api/v1/channels/${encodeURIComponent(channelId)}/messages`
    );
    return (res.messages || []).map((m) => mapServerMessage(m, currentUserId));
  },

  async sendMessage(
    channelId: string,
    content: string,
    currentUser: AuthUser
  ): Promise<ChatMessage> {
    const res = await apiRequest<{ message: ServerMessageRow }>(
      `/api/v1/channels/${encodeURIComponent(channelId)}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ body: content }),
      }
    );

    const posted = res.message;
    return {
      id: posted.id,
      channelId: posted.channel_id,
      senderId: posted.user_id ?? posted.sender_id ?? currentUser.id,
      senderName: currentUser.name,
      senderInitials: currentUser.name.slice(0, 2).toUpperCase(),
      senderFlat: currentUser.role === "landlord" ? "Landlord" : "Resident",
      senderRole: currentUser.role === "landlord" ? "landlord" : "tenant",
      avatarBg: "bg-[#0e6b57]",
      content: posted.body ?? posted.content ?? content,
      timestamp: new Date(posted.created_at).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      isSelf: true,
    };
  },

  async publishNotice(
    communityId: string,
    noticeData: Omit<CommunityNotice, "id" | "createdAt">
  ): Promise<CommunityNotice> {
    const res = await apiRequest<{ notice: ServerNoticeRow }>(
      `/api/v1/communities/${encodeURIComponent(communityId)}/notices`,
      {
        method: "POST",
        body: JSON.stringify({
          title: noticeData.title,
          body: noticeData.content,
          category: noticeData.category,
          pinned: Boolean(noticeData.isPinned),
        }),
      }
    );
    return mapServerNotice(res.notice);
  },
};
