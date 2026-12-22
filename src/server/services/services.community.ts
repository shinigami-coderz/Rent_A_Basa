/**
 * Rent_A_Basa - Residential Community Domain Services
 * File: src/server/services/services.community.ts
 *
 * Description:
 *   Domain service coordinating apartment building spaces, membership rosters,
 *   channels, real-time resident discussions, and official announcements.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { withTransaction } from "../db/db.client";
import {
  createCommunity,
  findCommunityById,
  findCommunitiesForUser,
  findCommunityMembersWithUsers,
  listCommunities,
  findCommunityMember,
  addCommunityMember,
  findChannelsForCommunity,
  findChannelById,
  createMessage,
  findMessagesForChannel,
  softDeleteMessage,
  createNotice,
  findNoticesForCommunity,
} from "../db/repositories/repositories.community";
import { recordAuditLog, findUserById } from "../db/repositories/repositories.user";
import { findAgreementsForUser } from "../db/repositories/repositories.agreement";
import { findListingById } from "../db/repositories/repositories.listing";
import {
  CreateCommunityInput,
  createCommunitySchema,
  PostCommunityMessageInput,
  postCommunityMessageSchema,
  CreateCommunityNoticeInput,
  createCommunityNoticeSchema,
} from "../validators/validators.community";
import {
  DbCommunity,
  DbCommunityMember,
  DbCommunityChannel,
  CommunityMessageWithAuthor,
  CommunityNoticeWithAuthor,
} from "../types/types.community";

/**
 * Creates a new residential community/building with automated channel provisioning.
 *
 * @param userId - Creator user UUID (becomes building admin)
 * @param input - Community parameters (name, address, area)
 * @param auditContext - IP for audit logging
 * @returns The newly created DbCommunity
 */
export async function createResidentialCommunity(
  userId: string,
  input: CreateCommunityInput,
  auditContext?: { ipAddress?: string }
): Promise<DbCommunity> {
  const validated = createCommunitySchema.parse(input);

  const community = await createCommunity(
    validated.name,
    validated.address,
    validated.area,
    userId
  );

  await recordAuditLog({
    userId,
    action: "COMMUNITY_CREATED",
    entityType: "community",
    entityId: community.id,
    payload: {
      name: community.name,
      area: community.area,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return community;
}

/**
 * Joins a resident into an apartment building community.
 *
 * @param userId - Requesting resident user UUID
 * @param communityId - Community UUID
 * @param unitLabel - Optional unit/flat designation (e.g. 'Flat 4B')
 * @returns DbCommunityMember
 */
export async function joinCommunity(
  userId: string,
  communityId: string,
  unitLabel?: string
): Promise<DbCommunityMember> {
  const community = await findCommunityById(communityId);
  if (!community) {
    throw new Error(`Community with ID '${communityId}' not found`);
  }

  const existingMember = await findCommunityMember(communityId, userId);
  if (!existingMember && community.admin_id !== userId) {
    const user = await findUserById(userId);
    if (user?.role !== "admin") {
      const agreements = await findAgreementsForUser(userId);
      const activeOrCompleted = agreements.filter(
        (ag) => ag.status === "locked" || ag.status === "completed"
      );

      let hasCommunityTenancy = activeOrCompleted.some(
        (ag) => ag.landlord_id === community.admin_id
      );

      if (!hasCommunityTenancy) {
        const normalizedCommunityArea = community.area.trim().toLowerCase();
        const normalizedCommunityAddr = community.address.trim().toLowerCase();

        for (const ag of activeOrCompleted) {
          if (!ag.property_id) continue;
          const listing = await findListingById(ag.property_id);
          if (
            listing &&
            listing.area.trim().toLowerCase() === normalizedCommunityArea &&
            listing.address.trim().toLowerCase() === normalizedCommunityAddr
          ) {
            hasCommunityTenancy = true;
            break;
          }
        }
      }

      if (!hasCommunityTenancy) {
        throw new Error(
          "Unauthorized: Active or completed tenancy verification in this building community is required"
        );
      }
    }
  }

  const normalizedUnitLabel = unitLabel?.trim().slice(0, 100) || null;
  const member = await addCommunityMember(
    communityId,
    userId,
    existingMember?.role ?? "tenant",
    normalizedUnitLabel
  );

  return member;
}

/**
 * Sends a message in a community discussion channel.
 * Validates membership to prevent unauthorized external access.
 *
 * @param userId - Sender user UUID
 * @param channelId - Channel UUID
 * @param input - Message body
 * @returns CommunityMessageWithAuthor
 */
export async function sendChannelMessage(
  userId: string,
  channelId: string,
  input: PostCommunityMessageInput
): Promise<CommunityMessageWithAuthor> {
  const validated = postCommunityMessageSchema.parse(input);

  const user = await findUserById(userId);
  if (user?.role === "admin") {
    throw new Error(
      "Unauthorized: Platform administrators cannot post chat messages in communities. Use official notices or broadcast instead."
    );
  }

  const channel = await findChannelById(channelId);
  if (!channel) {
    throw new Error(`Channel with ID '${channelId}' not found`);
  }

  // Enforce community membership check
  const member = await findCommunityMember(channel.community_id, userId);
  if (!member) {
    throw new Error("Unauthorized: You must be a registered member of this community to post messages");
  }

  // Notices channel is read-only for regular members (admin notices posted via createNotice)
  if (channel.key === "notices" && member.role !== "admin") {
    throw new Error("The #notices channel is reserved for administrative broadcast announcements");
  }

  const message = await createMessage(channelId, userId, validated.body);
  return message;
}

/**
 * Retrieves chat history for a channel.
 *
 * @param userId - Caller UUID
 * @param channelId - Channel UUID
 * @param limit - Page size
 * @param before - Optional pagination cursor
 * @returns Array of CommunityMessageWithAuthor
 */
export async function getChannelMessages(
  userId: string,
  channelId: string,
  limit = 50,
  before?: Date
): Promise<CommunityMessageWithAuthor[]> {
  const channel = await findChannelById(channelId);
  if (!channel) {
    throw new Error(`Channel with ID '${channelId}' not found`);
  }

  const user = await findUserById(userId);
  const member = await findCommunityMember(channel.community_id, userId);
  if (!member && user?.role !== "admin") {
    throw new Error("Unauthorized: You must be a registered member of this community to view messages");
  }

  return findMessagesForChannel(channelId, limit, before);
}

/**
 * Soft deletes a chat message authored by the caller.
 *
 * @param userId - Caller UUID
 * @param messageId - Message UUID
 * @returns boolean
 */
export async function deleteChannelMessage(
  userId: string,
  messageId: string
): Promise<boolean> {
  const deleted = await softDeleteMessage(messageId, userId);
  if (!deleted) {
    throw new Error("Failed to delete message: Message not found or unauthorized");
  }
  return true;
}

/**
 * Publishes an official building notice broadcast.
 * Restricted strictly to platform administrators.
 *
 * @param userId - Caller UUID
 * @param communityId - Community UUID
 * @param input - Notice parameters
 * @param auditContext - IP for audit logging
 * @returns CommunityNoticeWithAuthor
 */
export async function publishNotice(
  userId: string,
  communityId: string,
  input: CreateCommunityNoticeInput,
  auditContext?: { ipAddress?: string }
): Promise<CommunityNoticeWithAuthor> {
  const validated = createCommunityNoticeSchema.parse(input);

  const community = await findCommunityById(communityId);
  if (!community) {
    throw new Error(`Community with ID '${communityId}' not found`);
  }

  const user = await findUserById(userId);
  if (!user || user.role !== "admin") {
    throw new Error("Unauthorized: Only platform administrators can publish official notices");
  }

  const notice = await createNotice(communityId, userId, validated);

  await recordAuditLog({
    userId,
    action: "COMMUNITY_NOTICE_POSTED",
    entityType: "community_notice",
    entityId: notice.id,
    payload: {
      communityId,
      category: notice.category,
      title: notice.title,
      pinned: notice.pinned,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return notice;
}

/**
 * Broadcasts a special official notice across ALL apartment communities.
 * Restricted strictly to platform administrators.
 */
export async function broadcastNoticeToAllCommunities(
  userId: string,
  input: CreateCommunityNoticeInput,
  auditContext?: { ipAddress?: string }
): Promise<{ count: number; notices: CommunityNoticeWithAuthor[] }> {
  const validated = createCommunityNoticeSchema.parse(input);
  const user = await findUserById(userId);
  if (!user || user.role !== "admin") {
    throw new Error("Unauthorized: Only platform administrators can broadcast to all communities");
  }

  const allCommunities = await listCommunities();
  if (allCommunities.length === 0) {
    return { count: 0, notices: [] };
  }

  const rawTitle = validated.title.startsWith("[Broadcast]")
    ? validated.title
    : `[Broadcast] ${validated.title}`;
  const broadcastTitle = rawTitle.slice(0, 255);

  const createdNotices = await withTransaction(async (client) => {
    const inserted: CommunityNoticeWithAuthor[] = [];
    for (const community of allCommunities) {
      // Idempotency guard: reuse existing identical broadcast notice created recently
      const existingRes = await client.query<CommunityNoticeWithAuthor>(
        `
        SELECT n.*, u.name AS posted_by_name, u.role AS posted_by_role
        FROM community_notices n
        JOIN users u ON u.id = n.posted_by
        WHERE n.community_id = $1
          AND n.posted_by = $2
          AND n.title = $3
          AND n.body = $4
          AND n.category = $5
          AND n.pinned = $6
          AND n.created_at >= NOW() - INTERVAL '10 minutes'
        LIMIT 1;
        `,
        [
          community.id,
          userId,
          broadcastTitle,
          validated.body,
          validated.category,
          Boolean(validated.pinned ?? true),
        ]
      );
      if (existingRes.rows.length > 0) {
        inserted.push(existingRes.rows[0]);
        continue;
      }

      const insertRes = await client.query<CommunityNoticeWithAuthor>(
        `
        WITH ins AS (
          INSERT INTO community_notices (
            community_id, posted_by, category, title, body, pinned
          ) VALUES ($1, $2, $3, $4, $5, $6)
          RETURNING *
        )
        SELECT ins.*, u.name AS posted_by_name, u.role AS posted_by_role
        FROM ins
        JOIN users u ON u.id = ins.posted_by;
        `,
        [
          community.id,
          userId,
          validated.category,
          broadcastTitle,
          validated.body,
          validated.pinned ?? true,
        ]
      );
      inserted.push(insertRes.rows[0]);
    }

    await client.query(
      `
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, payload, ip_address)
      VALUES ($1, 'COMMUNITY_BROADCAST_PUBLISHED', 'community_notice', $2, $3::jsonb, $4);
      `,
      [
        userId,
        inserted[0]?.id || userId,
        JSON.stringify({
          communityCount: inserted.length,
          category: validated.category,
          title: broadcastTitle,
        }),
        auditContext?.ipAddress || null,
      ]
    );

    return inserted;
  });

  return { count: createdNotices.length, notices: createdNotices };
}

/**
 * Retrieves official notices for a community. Visible to anyone.
 *
 * @param _userId - Optional caller UUID (unused; notices are publicly readable)
 * @param communityId - Community UUID
 * @param limit - Page size
 * @returns Array of CommunityNoticeWithAuthor
 */
export async function getCommunityNotices(
  _userId: string | null,
  communityId: string,
  limit = 20
): Promise<CommunityNoticeWithAuthor[]> {
  const community = await findCommunityById(communityId);
  if (!community) {
    throw new Error(`Community with ID '${communityId}' not found`);
  }

  return findNoticesForCommunity(communityId, limit);
}

/**
 * Retrieves community overview including configured channels.
 *
 * @param communityId - Community UUID
 * @returns Community details and channels
 */
export async function getCommunityOverview(
  communityId: string
): Promise<{
  community: DbCommunity;
  channels: DbCommunityChannel[];
  members: Array<{
    user_id: string;
    name: string;
    role: string;
    unit_label: string | null;
  }>;
  memberCount: number;
}> {
  const community = await findCommunityById(communityId);
  if (!community) {
    throw new Error(`Community with ID '${communityId}' not found`);
  }

  const [channels, members] = await Promise.all([
    findChannelsForCommunity(communityId),
    findCommunityMembersWithUsers(communityId),
  ]);

  return {
    community,
    channels,
    members,
    memberCount: members.length,
  };
}

/**
 * Lists communities for discovery.
 *
 * @param area - Optional area filter
 * @returns Array of DbCommunity
 */
export async function discoverCommunities(
  area?: string
): Promise<DbCommunity[]> {
  return listCommunities(area);
}

/**
 * Lists only the apartment communities the user belongs to (as landlord or rented tenant).
 */
export async function getUserCommunities(
  userId: string
): Promise<(DbCommunity & { member_count: number })[]> {
  return findCommunitiesForUser(userId);
}
