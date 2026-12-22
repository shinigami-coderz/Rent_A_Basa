/**
 * Rent_A_Basa - Residential Community Database Repository
 * File: src/server/db/repositories/repositories.community.ts
 *
 * Description:
 *   Data access layer for apartment communities, resident rosters,
 *   discussion channels, chat messages, and official broadcast notices.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { query, withTransaction } from "../db.client";
import {
  DbCommunity,
  DbCommunityMember,
  DbCommunityChannel,
  DbCommunityMessage,
  DbCommunityNotice,
  CommunityMemberRole,
  CommunityMessageWithAuthor,
  CommunityNoticeWithAuthor,
  NoticeCategory,
} from "../../types/types.community";

/**
 * Creates a new residential community/building and automatically initializes
 * the 4 standard discussion channels (general, notices, maintenance, events)
 * and registers the creator as an 'admin' member.
 *
 * @param name - Building or complex name
 * @param address - Street address
 * @param area - Locality/area
 * @param adminId - User UUID of the community admin
 * @returns DbCommunity
 */
export async function createCommunity(
  name: string,
  address: string,
  area: string,
  adminId: string
): Promise<DbCommunity> {
  return withTransaction(async (client) => {
    // 1. Insert community row
    const commSql = `
      INSERT INTO communities (name, address, area, admin_id)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `;
    const commRes = await client.query<DbCommunity>(commSql, [
      name,
      address,
      area,
      adminId,
    ]);
    const community = commRes.rows[0];

    // 2. Register admin member
    const memberSql = `
      INSERT INTO community_members (community_id, user_id, role, unit_label)
      VALUES ($1, $2, 'admin', 'Building Admin');
    `;
    await client.query(memberSql, [community.id, adminId]);

    // 3. Initialize default channels
    const channels = [
      { name: "General Discussion", key: "general", desc: "Open chat for building residents" },
      { name: "Official Notices", key: "notices", desc: "Building administration announcements" },
      { name: "Maintenance & Repairs", key: "maintenance", desc: "Shared utilities, elevator, generator discussions" },
      { name: "Events & Gatherings", key: "events", desc: "Rooftop gatherings, meetings and community events" },
    ];

    for (const ch of channels) {
      await client.query(
        `INSERT INTO community_channels (community_id, name, key, description) VALUES ($1, $2, $3, $4);`,
        [community.id, ch.name, ch.key, ch.desc]
      );
    }

    return community;
  });
}

/**
 * Retrieves a community by ID.
 *
 * @param id - Community UUID
 * @returns DbCommunity or null
 */
export async function findCommunityById(
  id: string
): Promise<DbCommunity | null> {
  const sql = `SELECT * FROM communities WHERE id = $1 LIMIT 1;`;
  const result = await query<DbCommunity>(sql, [id]);
  return result.rows[0] || null;
}

/**
 * Finds a residential community linked to a specific property listing.
 */
export async function findCommunityByListingId(
  listingId: string
): Promise<DbCommunity | null> {
  const sql = `SELECT * FROM communities WHERE listing_id = $1 LIMIT 1;`;
  const result = await query<DbCommunity>(sql, [listingId]);
  return result.rows[0] || null;
}

/**
 * Auto-heals/syncs community memberships for a user from their existing
 * locked/active agreements and owned property listings.
 */
export async function syncUserCommunitiesFromAgreementsAndListings(
  userId: string
): Promise<void> {
  const lockedAgreements = await query<{
    property_id: string | null;
    landlord_id: string;
    tenant_id: string;
    title: string | null;
    address: string | null;
    area: string | null;
  }>(
    `
    SELECT
      a.property_id,
      a.landlord_id,
      a.tenant_id,
      l.title,
      l.address,
      l.area
    FROM agreements a
    LEFT JOIN listings l ON a.property_id = l.id
    WHERE (a.landlord_id = $1 OR a.tenant_id = $1)
      AND a.status IN ('locked', 'active')
      AND a.property_id IS NOT NULL;
    `,
    [userId]
  );

  for (const ag of lockedAgreements.rows) {
    if (!ag.property_id) continue;
    await ensureCommunityForListing({
      listingId: ag.property_id,
      name: ag.title || "Apartment Community",
      address: ag.address || "Dhaka",
      area: ag.area || "Dhaka",
      landlordId: ag.landlord_id,
      tenantId: ag.tenant_id,
    });
  }

  const ownedListings = await query<{
    id: string;
    title: string;
    address: string;
    area: string;
    author_id: string;
  }>(
    `
    SELECT id, title, address, area, author_id
    FROM listings
    WHERE author_id = $1;
    `,
    [userId]
  );

  for (const lst of ownedListings.rows) {
    await ensureCommunityForListing({
      listingId: lst.id,
      name: lst.title,
      address: lst.address,
      area: lst.area,
      landlordId: lst.author_id,
    });
  }
}

/**
 * Lists only communities where the given user is a member (landlord or rented tenant).
 */
export async function findCommunitiesForUser(
  userId: string
): Promise<(DbCommunity & { member_count: number })[]> {
  await syncUserCommunitiesFromAgreementsAndListings(userId);
  const sql = `
    SELECT
      c.*,
      (SELECT COUNT(*)::int FROM community_members m2 WHERE m2.community_id = c.id) AS member_count
    FROM communities c
    INNER JOIN community_members cm ON c.id = cm.community_id
    WHERE cm.user_id = $1
    ORDER BY c.created_at DESC;
  `;
  const result = await query<DbCommunity & { member_count: number }>(sql, [userId]);
  return result.rows;
}

/**
 * Ensures a dedicated residential community exists for a property listing and
 * enrolls the landlord (and optionally the tenant once an agreement is finalized).
 */
export async function ensureCommunityForListing(params: {
  listingId: string;
  name: string;
  address: string;
  area: string;
  landlordId: string;
  tenantId?: string;
  unitLabel?: string;
}): Promise<DbCommunity> {
  return withTransaction(async (client) => {
    const existingRes = await client.query<DbCommunity>(
      `
      SELECT * FROM communities
      WHERE listing_id = $1
         OR (
           admin_id = $2
           AND LOWER(TRIM(name)) = LOWER(TRIM($3))
         )
      ORDER BY CASE WHEN listing_id = $1 THEN 0 ELSE 1 END, created_at ASC
      LIMIT 1;
      `,
      [params.listingId, params.landlordId, params.name]
    );

    let community = existingRes.rows[0];
    if (!community) {
      const commRes = await client.query<DbCommunity>(
        `
        INSERT INTO communities (name, address, area, admin_id, listing_id)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *;
        `,
        [params.name, params.address, params.area, params.landlordId, params.listingId]
      );
      community = commRes.rows[0];

      const channels = [
        { name: "General Discussion", key: "general", desc: "Open chat for apartment residents" },
        { name: "Official Notices", key: "notices", desc: "Landlord announcements" },
        { name: "Maintenance & Repairs", key: "maintenance", desc: "Shared utilities, elevator, generator discussions" },
        { name: "Events & Gatherings", key: "events", desc: "Meetings and community events" },
      ];
      for (const ch of channels) {
        await client.query(
          `INSERT INTO community_channels (community_id, name, key, description) VALUES ($1, $2, $3, $4);`,
          [community.id, ch.name, ch.key, ch.desc]
        );
      }
    }

    await client.query(
      `
      INSERT INTO community_members (community_id, user_id, role, unit_label)
      VALUES ($1, $2, 'landlord', 'Landlord')
      ON CONFLICT (community_id, user_id) DO NOTHING;
      `,
      [community.id, params.landlordId]
    );

    if (params.tenantId) {
      await client.query(
        `
        INSERT INTO community_members (community_id, user_id, role, unit_label)
        VALUES ($1, $2, 'tenant', $3)
        ON CONFLICT (community_id, user_id) DO UPDATE
        SET unit_label = COALESCE(EXCLUDED.unit_label, community_members.unit_label);
        `,
        [community.id, params.tenantId, params.unitLabel || "Tenant"]
      );
    }

    return community;
  });
}

/**
 * Lists communities with optional area filtering.
 *
 * @param area - Optional area filter
 * @returns Array of DbCommunity
 */
export async function listCommunities(
  area?: string
): Promise<DbCommunity[]> {
  if (area) {
    const sql = `
      SELECT DISTINCT ON (LOWER(TRIM(name))) *
      FROM communities
      WHERE area ILIKE $1
      ORDER BY LOWER(TRIM(name)) ASC, created_at ASC;
    `;
    const result = await query<DbCommunity>(sql, [`%${area}%`]);
    return result.rows;
  }
  const sql = `
    SELECT DISTINCT ON (LOWER(TRIM(name))) *
    FROM communities
    ORDER BY LOWER(TRIM(name)) ASC, created_at ASC;
  `;
  const result = await query<DbCommunity>(sql);
  return result.rows;
}

/**
 * Checks member record for a user in a community.
 *
 * @param communityId - Community UUID
 * @param userId - User UUID
 * @returns DbCommunityMember or null
 */
export async function findCommunityMember(
  communityId: string,
  userId: string
): Promise<DbCommunityMember | null> {
  const sql = `
    SELECT * FROM community_members
    WHERE community_id = $1 AND user_id = $2
    LIMIT 1;
  `;
  const result = await query<DbCommunityMember>(sql, [communityId, userId]);
  return result.rows[0] || null;
}

/**
 * Lists all real members of a community with their names and roles.
 */
export async function findCommunityMembersWithUsers(
  communityId: string
): Promise<
  Array<{
    user_id: string;
    name: string;
    role: string;
    unit_label: string | null;
  }>
> {
  const sql = `
    SELECT cm.user_id, u.name, cm.role, cm.unit_label
    FROM community_members cm
    JOIN users u ON cm.user_id = u.id
    WHERE cm.community_id = $1
    ORDER BY cm.joined_at ASC;
  `;
  const result = await query<{
    user_id: string;
    name: string;
    role: string;
    unit_label: string | null;
  }>(sql, [communityId]);
  return result.rows;
}

/**
 * Adds or updates a member in a community.
 *
 * @param communityId - Community UUID
 * @param userId - User UUID
 * @param role - Access role
 * @param unitLabel - Optional apartment/flat unit label
 * @returns DbCommunityMember
 */
export async function addCommunityMember(
  communityId: string,
  userId: string,
  role: CommunityMemberRole,
  unitLabel?: string | null
): Promise<DbCommunityMember> {
  const sql = `
    INSERT INTO community_members (community_id, user_id, role, unit_label)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (community_id, user_id) DO UPDATE
    SET unit_label = COALESCE(EXCLUDED.unit_label, community_members.unit_label)
    RETURNING *;
  `;
  const result = await query<DbCommunityMember>(sql, [
    communityId,
    userId,
    role,
    unitLabel || null,
  ]);
  return result.rows[0];
}

/**
 * Lists all channels configured for a community.
 *
 * @param communityId - Community UUID
 * @returns Array of DbCommunityChannel
 */
export async function findChannelsForCommunity(
  communityId: string
): Promise<DbCommunityChannel[]> {
  const sql = `
    SELECT * FROM community_channels
    WHERE community_id = $1
    ORDER BY created_at ASC;
  `;
  const result = await query<DbCommunityChannel>(sql, [communityId]);
  return result.rows;
}

/**
 * Retrieves a channel by ID.
 *
 * @param channelId - Channel UUID
 * @returns DbCommunityChannel or null
 */
export async function findChannelById(
  channelId: string
): Promise<DbCommunityChannel | null> {
  const sql = `SELECT * FROM community_channels WHERE id = $1 LIMIT 1;`;
  const result = await query<DbCommunityChannel>(sql, [channelId]);
  return result.rows[0] || null;
}

/**
 * Posts a chat message in a community channel.
 *
 * @param channelId - Channel UUID
 * @param userId - Sender user UUID
 * @param body - Message text
 * @returns CommunityMessageWithAuthor
 */
export async function createMessage(
  channelId: string,
  userId: string,
  body: string
): Promise<CommunityMessageWithAuthor> {
  const sql = `
    INSERT INTO community_messages (channel_id, user_id, body)
    VALUES ($1, $2, $3)
    RETURNING *;
  `;
  const result = await query<DbCommunityMessage>(sql, [channelId, userId, body]);
  const created = result.rows[0];

  const authorSql = `
    SELECT 
      m.*,
      u.name as author_name,
      cm.role as author_role,
      cm.unit_label
    FROM community_messages m
    JOIN users u ON m.user_id = u.id
    JOIN community_channels ch ON m.channel_id = ch.id
    LEFT JOIN community_members cm ON ch.community_id = cm.community_id AND m.user_id = cm.user_id
    WHERE m.id = $1
    LIMIT 1;
  `;
  const authorRes = await query<CommunityMessageWithAuthor>(authorSql, [created.id]);
  return authorRes.rows[0];
}

/**
 * Lists messages in a channel with pagination and author details.
 *
 * @param channelId - Channel UUID
 * @param limit - Page size
 * @param before - Optional cursor timestamp for historical chat scrolling
 * @returns Array of CommunityMessageWithAuthor
 */
export async function findMessagesForChannel(
  channelId: string,
  limit = 50,
  before?: Date
): Promise<CommunityMessageWithAuthor[]> {
  if (before) {
    const sql = `
      SELECT 
        m.*,
        u.name as author_name,
        cm.role as author_role,
        cm.unit_label
      FROM community_messages m
      JOIN users u ON m.user_id = u.id
      JOIN community_channels ch ON m.channel_id = ch.id
      LEFT JOIN community_members cm ON ch.community_id = cm.community_id AND m.user_id = cm.user_id
      WHERE m.channel_id = $1 AND m.deleted_at IS NULL AND m.created_at < $2
      ORDER BY m.created_at DESC
      LIMIT $3;
    `;
    const result = await query<CommunityMessageWithAuthor>(sql, [channelId, before, limit]);
    return result.rows.reverse();
  }

  const sql = `
    SELECT 
      m.*,
      u.name as author_name,
      cm.role as author_role,
      cm.unit_label
    FROM community_messages m
    JOIN users u ON m.user_id = u.id
    JOIN community_channels ch ON m.channel_id = ch.id
    LEFT JOIN community_members cm ON ch.community_id = cm.community_id AND m.user_id = cm.user_id
    WHERE m.channel_id = $1 AND m.deleted_at IS NULL
    ORDER BY m.created_at DESC
    LIMIT $2;
  `;
  const result = await query<CommunityMessageWithAuthor>(sql, [channelId, limit]);
  return result.rows.reverse();
}

/**
 * Soft deletes a message by setting deleted_at.
 *
 * @param messageId - Message UUID
 * @param userId - Requesting user UUID
 * @returns boolean
 */
export async function softDeleteMessage(
  messageId: string,
  userId: string
): Promise<boolean> {
  const sql = `
    UPDATE community_messages
    SET deleted_at = NOW()
    WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
    RETURNING id;
  `;
  const result = await query(sql, [messageId, userId]);
  return result.rows.length > 0;
}

/**
 * Creates an official community notice announcement.
 *
 * @param communityId - Community UUID
 * @param postedBy - Admin user UUID
 * @param data - Notice contents
 * @returns CommunityNoticeWithAuthor
 */
export async function createNotice(
  communityId: string,
  postedBy: string,
  data: {
    category: NoticeCategory;
    title: string;
    body: string;
    pinned?: boolean;
  }
): Promise<CommunityNoticeWithAuthor> {
  const sql = `
    INSERT INTO community_notices (
      community_id, posted_by, category, title, body, pinned
    ) VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *;
  `;
  const result = await query<DbCommunityNotice>(sql, [
    communityId,
    postedBy,
    data.category,
    data.title,
    data.body,
    Boolean(data.pinned),
  ]);
  const created = result.rows[0];

  const authorSql = `
    SELECT 
      n.*,
      u.name as posted_by_name,
      cm.role as posted_by_role
    FROM community_notices n
    JOIN users u ON n.posted_by = u.id
    LEFT JOIN community_members cm ON n.community_id = cm.community_id AND n.posted_by = cm.user_id
    WHERE n.id = $1
    LIMIT 1;
  `;
  const authorRes = await query<CommunityNoticeWithAuthor>(authorSql, [created.id]);
  return authorRes.rows[0];
}

/**
 * Lists notices for a community ordered with pinned notices first.
 *
 * @param communityId - Community UUID
 * @param limit - Page size
 * @returns Array of CommunityNoticeWithAuthor
 */
export async function findNoticesForCommunity(
  communityId: string,
  limit = 20
): Promise<CommunityNoticeWithAuthor[]> {
  const sql = `
    SELECT 
      n.*,
      u.name as posted_by_name,
      cm.role as posted_by_role
    FROM community_notices n
    JOIN users u ON n.posted_by = u.id
    LEFT JOIN community_members cm ON n.community_id = cm.community_id AND n.posted_by = cm.user_id
    WHERE n.community_id = $1
    ORDER BY n.pinned DESC, n.created_at DESC
    LIMIT $2;
  `;
  const result = await query<CommunityNoticeWithAuthor>(sql, [communityId, limit]);
  return result.rows;
}
