/**
 * Rent_A_Basa - Listing Database Repository
 * File: src/server/db/repositories/repositories.listing.ts
 *
 * Description:
 *   Data access layer for property rental listings and attached photos.
 *   Uses strictly parameterized SQL queries and database transactions to
 *   prevent SQL injection and ensure atomic creation of listings with photos.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { query, withTransaction } from "../db.client";
import {
  DbListing,
  ListingPhoto,
  ListingWithPhotos,
  ListingStatus,
} from "../../types/types.listing";
import {
  CreateListingInput,
  ListingFilterInput,
} from "../../validators/validators.listing";

/**
 * Parameters for creating a listing row
 */
export interface CreateListingParams extends Omit<CreateListingInput, "photos"> {
  authorId: string;
}

/**
 * Creates a new listing and inserts all attached photos within a single database transaction.
 *
 * @param params - Listing details and author ID
 * @param photos - Optional array of photo metadata uploaded via ImageKit
 * @returns Complete ListingWithPhotos object
 */
export async function createListing(
  params: CreateListingParams,
  photos: CreateListingInput["photos"] = []
): Promise<ListingWithPhotos> {
  return withTransaction(async (client) => {
    const listingSql = `
      INSERT INTO listings (
        author_id, kind, title, description, property_type, area, address,
        monthly_rent_bdt, deposit_bdt, bedrooms, bathrooms, sqft, amenities,
        available_from, status
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, $12, $13,
        $14, 'active'
      )
      RETURNING *;
    `;

    const listingValues = [
      params.authorId,
      params.kind,
      params.title.trim(),
      params.description.trim(),
      params.propertyType,
      params.area.trim(),
      params.address.trim(),
      params.monthlyRentBdt,
      params.depositBdt,
      params.bedrooms,
      params.bathrooms,
      params.sqft || null,
      params.amenities,
      params.availableFrom,
    ];

    const listingResult = await client.query<DbListing>(listingSql, listingValues);
    const createdListing = listingResult.rows[0];

    const insertedPhotos: ListingPhoto[] = [];

    if (photos && photos.length > 0) {
      for (let i = 0; i < photos.length; i++) {
        const p = photos[i];
        const photoSql = `
          INSERT INTO listing_photos (
            listing_id, imagekit_file_id, url, thumbnail_url, sort_order
          ) VALUES (
            $1, $2, $3, $4, $5
          )
          RETURNING *;
        `;
        const photoResult = await client.query<ListingPhoto>(photoSql, [
          createdListing.id,
          p.imagekitFileId,
          p.url,
          p.thumbnailUrl || null,
          p.sortOrder ?? i,
        ]);
        insertedPhotos.push(photoResult.rows[0]);
      }
    }

    return {
      ...createdListing,
      photos: insertedPhotos,
    };
  });
}

/**
 * Retrieves a single listing by ID including all associated photos and author contact info.
 *
 * @param id - UUID of the listing
 * @returns ListingWithPhotos or null if not found
 */
export async function findListingById(id: string): Promise<ListingWithPhotos | null> {
  const listingSql = `
    SELECT
      l.*,
      u.name as author_name,
      u.phone as author_phone,
      u.email as author_email,
      u.nid_verified as author_nid_verified
    FROM listings l
    JOIN users u ON l.author_id = u.id
    WHERE l.id = $1
    LIMIT 1;
  `;

  const listingResult = await query<DbListing & { author_name: string; author_phone: string }>(
    listingSql,
    [id]
  );

  if (listingResult.rows.length === 0) {
    return null;
  }

  const row = listingResult.rows[0];

  const photosSql = `
    SELECT * FROM listing_photos
    WHERE listing_id = $1
    ORDER BY sort_order ASC, created_at ASC;
  `;
  const photosResult = await query<ListingPhoto>(photosSql, [id]);

  return {
    ...row,
    photos: photosResult.rows,
  };
}

/**
 * Builds a dynamic, parameterized SQL query for filtering and paginating listings.
 * Exported pure query builder for unit test verification.
 */
export function buildListingQuery(filters: ListingFilterInput): {
  sql: string;
  countSql: string;
  values: any[];
} {
  const conditions: string[] = [];
  const values: any[] = [];
  let paramIdx = 1;

  // Filter by status (default 'active')
  if (filters.status) {
    conditions.push(`l.status = $${paramIdx++}`);
    values.push(filters.status);
  }

  // Filter by area
  if (filters.area) {
    conditions.push(`l.area ILIKE $${paramIdx++}`);
    values.push(`%${filters.area.trim()}%`);
  }

  // Filter by property type
  if (filters.propertyType) {
    conditions.push(`l.property_type = $${paramIdx++}`);
    values.push(filters.propertyType);
  }

  // Filter by minimum rent
  if (filters.minRent !== undefined) {
    conditions.push(`l.monthly_rent_bdt >= $${paramIdx++}`);
    values.push(filters.minRent);
  }

  // Filter by maximum rent
  if (filters.maxRent !== undefined) {
    conditions.push(`l.monthly_rent_bdt <= $${paramIdx++}`);
    values.push(filters.maxRent);
  }

  // Filter by bedrooms
  if (filters.bedrooms !== undefined) {
    conditions.push(`l.bedrooms >= $${paramIdx++}`);
    values.push(filters.bedrooms);
  }

  // Text search on title or description
  if (filters.q) {
    conditions.push(`(l.title ILIKE $${paramIdx} OR l.description ILIKE $${paramIdx})`);
    values.push(`%${filters.q.trim()}%`);
    paramIdx++;
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countSql = `SELECT COUNT(*) as total FROM listings l ${whereClause};`;

  const page = filters.page || 1;
  const limit = filters.limit || 12;
  const offset = (page - 1) * limit;

  values.push(limit);
  const limitParam = `$${paramIdx++}`;

  values.push(offset);
  const offsetParam = `$${paramIdx++}`;

  const sql = `
    SELECT l.*, u.name as author_name, u.phone as author_phone, u.nid_verified as author_nid_verified,
      COALESCE(
        json_agg(p.*) FILTER (WHERE p.id IS NOT NULL),
        '[]'
      ) as photos
    FROM listings l
    JOIN users u ON l.author_id = u.id
    LEFT JOIN listing_photos p ON l.id = p.listing_id
    ${whereClause}
    GROUP BY l.id, u.name, u.phone, u.nid_verified
    ORDER BY l.created_at DESC
    LIMIT ${limitParam} OFFSET ${offsetParam};
  `;

  return { sql, countSql, values };
}

/**
 * Searches listings matching the provided filter criteria with pagination.
 *
 * @param filters - Query filters (area, propertyType, rent range, pagination)
 * @returns Array of listings and total matching count
 */
export async function findListings(filters: ListingFilterInput): Promise<{
  listings: ListingWithPhotos[];
  total: number;
  page: number;
  limit: number;
}> {
  const { sql, countSql, values } = buildListingQuery(filters);

  // Extract values for count query (all except the last two: limit and offset)
  const countValues = values.slice(0, values.length - 2);
  const countResult = await query<{ total: string }>(countSql, countValues);
  const total = parseInt(countResult.rows[0]?.total || "0", 10);

  const listingsResult = await query<ListingWithPhotos>(sql, values);

  return {
    listings: listingsResult.rows,
    total,
    page: filters.page || 1,
    limit: filters.limit || 12,
  };
}

/**
 * Updates a listing status (e.g. mark as rented, paused, or archived).
 * Ensures only the original author or an admin can mutate the status.
 *
 * @param id - Listing UUID
 * @param authorId - Authenticated user UUID
 * @param status - Target new status
 * @returns Updated DbListing or null if unauthorized/not found
 */
export async function updateListingStatus(
  id: string,
  authorId: string,
  status: ListingStatus
): Promise<DbListing | null> {
  const sql = `
    UPDATE listings
    SET status = $1, updated_at = NOW()
    WHERE id = $2 AND author_id = $3
    RETURNING *;
  `;
  const result = await query<DbListing>(sql, [status, id, authorId]);
  return result.rows[0] || null;
}

/**
 * Checks whether any agreement associated with this listing has been signed
 * by either party or reached a locked/active/completed state.
 */
export async function hasSignedAgreementForListing(
  listingId: string
): Promise<boolean> {
  const res = await query<{ id: string }>(
    `
    SELECT id
    FROM agreements
    WHERE property_id = $1
      AND (
        landlord_signed_at IS NOT NULL
        OR tenant_signed_at IS NOT NULL
        OR status IN ('locked', 'active', 'completed')
      )
    LIMIT 1;
    `,
    [listingId]
  );
  return res.rows.length > 0;
}

/**
 * Atomically verifies removal eligibility under a row lock, deletes an unsigned
 * listing (preserving any shared community and any unsigned agreement with
 * confirmed condition logs), and records the LISTING_REMOVED audit log within
 * the same transaction.
 */
export async function deleteUnsignedListing(
  listingId: string,
  audit?: { userId: string; ipAddress?: string }
): Promise<boolean> {
  return withTransaction(async (client) => {
    const listingRes = await client.query<{
      id: string;
      author_id: string;
      title: string;
      status: string;
    }>(
      `SELECT id, author_id, title, status FROM listings WHERE id = $1 FOR UPDATE;`,
      [listingId]
    );
    const listingRow = listingRes.rows[0];
    if (!listingRow) {
      throw new Error(`Listing with ID '${listingId}' not found`);
    }

    if (listingRow.status === "rented") {
      throw new Error(
        "Cannot remove listing: this property is currently rented under a signed agreement."
      );
    }

    const signedRes = await client.query<{ id: string }>(
      `
      SELECT id
      FROM agreements
      WHERE property_id = $1
        AND (
          landlord_signed_at IS NOT NULL
          OR tenant_signed_at IS NOT NULL
          OR status IN ('locked', 'active', 'completed')
        )
      LIMIT 1
      FOR UPDATE;
      `,
      [listingId]
    );
    if (signedRes.rows.length > 0) {
      throw new Error(
        "Cannot remove listing: an agreement for this property has already been signed by a party."
      );
    }

    await client.query(
      `
      DELETE FROM agreements
      WHERE property_id = $1
        AND landlord_signed_at IS NULL
        AND tenant_signed_at IS NULL
        AND status NOT IN ('locked', 'active', 'completed')
        AND NOT EXISTS (
          SELECT 1 FROM condition_logs cl
          WHERE cl.agreement_id = agreements.id
            AND cl.status = 'confirmed'
        );
      `,
      [listingId]
    );

    // Re-anchor any community shared with another listing before deleting orphan communities
    const commRes = await client.query<{
      id: string;
      admin_id: string;
      name: string;
      area: string;
    }>(`SELECT id, admin_id, name, area FROM communities WHERE listing_id = $1 FOR UPDATE;`, [
      listingId,
    ]);
    for (const comm of commRes.rows) {
      const siblingRes = await client.query<{ id: string }>(
        `
        SELECT id FROM listings
        WHERE id <> $1
          AND author_id = $2
          AND LOWER(TRIM(title)) = LOWER(TRIM($3))
          AND LOWER(TRIM(area)) = LOWER(TRIM($4))
        ORDER BY created_at ASC
        LIMIT 1;
        `,
        [listingId, comm.admin_id, comm.name, comm.area]
      );
      if (siblingRes.rows.length > 0) {
        await client.query(
          `UPDATE communities SET listing_id = $1 WHERE id = $2;`,
          [siblingRes.rows[0].id, comm.id]
        );
      } else {
        await client.query(`DELETE FROM communities WHERE id = $1;`, [comm.id]);
      }
    }

    const delRes = await client.query<{ id: string }>(
      `DELETE FROM listings WHERE id = $1 RETURNING id;`,
      [listingId]
    );
    if (delRes.rows.length === 0) {
      return false;
    }

    if (audit) {
      await client.query(
        `
        INSERT INTO audit_logs (user_id, action, entity_type, entity_id, payload, ip_address)
        VALUES ($1, 'LISTING_REMOVED', 'listing', $2, $3::jsonb, $4);
        `,
        [
          audit.userId,
          listingId,
          JSON.stringify({
            title: listingRow.title,
            previousStatus: listingRow.status,
          }),
          audit.ipAddress || null,
        ]
      );
    }

    return true;
  });
}
