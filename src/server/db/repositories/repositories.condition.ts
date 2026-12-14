/**
 * Rent_A_Basa - Condition Log Database Repository
 * File: src/server/db/repositories/repositories.condition.ts
 *
 * Description:
 *   Data access layer for property condition logs and photo evidence.
 *   Uses atomic transactions to ensure both the inspection log and all
 *   room/area photos are committed together, or rolled back on failure.
 *
 * Complies with:
 *   - Hard Rule 6 (Confirmed logs have no update path)
 *   - Decision D10 (ImageKit media with SHA-256 hash digests)
 *
 * Follows naming convention: foldername.filename.extension
 */

import { query, withTransaction } from "../db.client";
import {
  DbConditionLog,
  ConditionPhoto,
  ConditionLogWithPhotos,
} from "../../types/types.condition";
import { CreateConditionLogInput } from "../../validators/validators.condition";

/**
 * Creates a new condition log and attaches all photo evidence records in an atomic transaction.
 *
 * @param agreementId - Target agreement UUID
 * @param authorId - Authenticated creator UUID
 * @param input - Condition log parameters and photo evidence
 * @param logHash - Computed RFC 8785 canonical hash of the inspection
 * @returns ConditionLogWithPhotos
 */
export async function createConditionLog(
  agreementId: string,
  authorId: string,
  input: CreateConditionLogInput,
  logHash: string
): Promise<ConditionLogWithPhotos> {
  return withTransaction(async (client) => {
    const logSql = `
      INSERT INTO condition_logs (
        agreement_id, author_id, kind, status, overall_notes, log_hash
      ) VALUES (
        $1, $2, $3, 'draft', $4, $5
      )
      RETURNING *;
    `;

    const logValues = [
      agreementId,
      authorId,
      input.kind,
      input.overallNotes || null,
      logHash,
    ];

    const logResult = await client.query<DbConditionLog>(logSql, logValues);
    const createdLog = logResult.rows[0];

    const insertedPhotos: ConditionPhoto[] = [];

    for (let i = 0; i < input.photos.length; i++) {
      const p = input.photos[i];
      const photoSql = `
        INSERT INTO condition_photos (
          log_id, area_name, condition_rating, notes,
          imagekit_file_id, url, thumbnail_url, sha256_hash, sort_order
        ) VALUES (
          $1, $2, $3, $4,
          $5, $6, $7, $8, $9
        )
        RETURNING *;
      `;

      const photoValues = [
        createdLog.id,
        p.areaName.trim(),
        p.conditionRating,
        p.notes?.trim() || null,
        p.imagekitFileId,
        p.url,
        p.thumbnailUrl || null,
        p.sha256Hash.toLowerCase().trim(),
        p.sortOrder ?? i,
      ];

      const photoResult = await client.query<ConditionPhoto>(photoSql, photoValues);
      insertedPhotos.push(photoResult.rows[0]);
    }

    return {
      ...createdLog,
      photos: insertedPhotos,
    };
  });
}

/**
 * Retrieves a single condition log by ID with all sorted photo evidence.
 *
 * @param id - Condition log UUID
 * @returns ConditionLogWithPhotos or null if not found
 */
export async function findConditionLogById(
  id: string
): Promise<ConditionLogWithPhotos | null> {
  const logSql = `
    SELECT 
      cl.*,
      a.name as author_name,
      c.name as confirmed_by_name
    FROM condition_logs cl
    JOIN users a ON cl.author_id = a.id
    LEFT JOIN users c ON cl.confirmed_by = c.id
    WHERE cl.id = $1
    LIMIT 1;
  `;

  const logResult = await query<
    DbConditionLog & { author_name: string; confirmed_by_name: string | null }
  >(logSql, [id]);

  if (logResult.rows.length === 0) {
    return null;
  }

  const logRow = logResult.rows[0];

  const photosSql = `
    SELECT * FROM condition_photos
    WHERE log_id = $1
    ORDER BY sort_order ASC, created_at ASC;
  `;

  const photosResult = await query<ConditionPhoto>(photosSql, [id]);

  return {
    ...logRow,
    photos: photosResult.rows,
  };
}

/**
 * Lists all condition logs (e.g. move-in and move-out) for a specific agreement.
 *
 * @param agreementId - Agreement UUID
 * @returns Array of ConditionLogWithPhotos
 */
export async function findConditionLogsForAgreement(
  agreementId: string
): Promise<ConditionLogWithPhotos[]> {
  const sql = `
    SELECT 
      cl.*,
      a.name as author_name,
      c.name as confirmed_by_name,
      COALESCE(
        json_agg(p.* ORDER BY p.sort_order ASC, p.created_at ASC) FILTER (WHERE p.id IS NOT NULL),
        '[]'
      ) as photos
    FROM condition_logs cl
    JOIN users a ON cl.author_id = a.id
    LEFT JOIN users c ON cl.confirmed_by = c.id
    LEFT JOIN condition_photos p ON cl.id = p.log_id
    WHERE cl.agreement_id = $1
    GROUP BY cl.id, a.name, c.name
    ORDER BY cl.created_at ASC;
  `;

  const result = await query<ConditionLogWithPhotos>(sql, [agreementId]);
  return result.rows;
}

/**
 * Confirms a condition log by the other party.
 * Advances status to 'confirmed', which triggers the PostgreSQL immutability lock.
 *
 * @param id - Condition log UUID
 * @param confirmedByUserId - Counterparty user UUID
 * @returns Updated DbConditionLog
 */
export async function confirmConditionLog(
  id: string,
  confirmedByUserId: string
): Promise<DbConditionLog | null> {
  const sql = `
    UPDATE condition_logs
    SET 
      status = 'confirmed',
      confirmed_by = $1,
      confirmed_at = NOW(),
      updated_at = NOW()
    WHERE id = $2 AND status IN ('draft', 'pending_confirmation')
    RETURNING *;
  `;

  const result = await query<DbConditionLog>(sql, [confirmedByUserId, id]);
  return result.rows[0] || null;
}
