/**
 * Rent_A_Basa - Residential Community & Apartment Module Domain Types
 * File: src/server/types/types.community.ts
 *
 * Description:
 *   TypeScript types and interfaces for apartment buildings, resident rosters,
 *   discussion channels, chat messages, and official broadcast notices.
 *
 * Follows naming convention: foldername.filename.extension
 */

/**
 * Community member access roles
 */
export type CommunityMemberRole = "admin" | "landlord" | "tenant";

/**
 * Pre-configured channel keys
 */
export type ChannelKey = "general" | "notices" | "maintenance" | "events";

/**
 * Official notice categories
 */
export type NoticeCategory = "general" | "urgent" | "event" | "maintenance";

/**
 * Represents a row in the `communities` table
 */
export interface DbCommunity {
  id: string;
  name: string;
  address: string;
  area: string;
  admin_id: string;
  created_at: Date;
  updated_at: Date;
}

/**
 * Represents a row in the `community_members` table
 */
export interface DbCommunityMember {
  community_id: string;
  user_id: string;
  role: CommunityMemberRole;
  unit_label: string | null;
  joined_at: Date;
}

/**
 * Represents a row in the `community_channels` table
 */
export interface DbCommunityChannel {
  id: string;
  community_id: string;
  name: string;
  key: ChannelKey;
  description: string | null;
  created_at: Date;
}

/**
 * Represents a row in the `community_messages` table
 */
export interface DbCommunityMessage {
  id: string;
  channel_id: string;
  user_id: string;
  body: string;
  created_at: Date;
  deleted_at: Date | null;
}

/**
 * Represents a row in the `community_notices` table
 */
export interface DbCommunityNotice {
  id: string;
  community_id: string;
  posted_by: string;
  category: NoticeCategory;
  title: string;
  body: string;
  pinned: boolean;
  created_at: Date;
  updated_at: Date;
}

/**
 * Community message joined with sender name and residential unit details
 */
export interface CommunityMessageWithAuthor extends DbCommunityMessage {
  author_name: string;
  author_role?: CommunityMemberRole;
  unit_label?: string | null;
}

/**
 * Notice record joined with poster user details
 */
export interface CommunityNoticeWithAuthor extends DbCommunityNotice {
  posted_by_name: string;
  posted_by_role?: CommunityMemberRole;
}
