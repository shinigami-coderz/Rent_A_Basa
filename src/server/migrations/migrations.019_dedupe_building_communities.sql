-- Rent_A_Basa - Migration 019: Merge Duplicate Building Communities
-- Ensures multiple apartments under the same landlord, building name, and area
-- map to a single shared community instead of duplicate community entries.

DO $$
DECLARE
  rec RECORD;
BEGIN
  FOR rec IN
    SELECT
      c.id AS dup_id,
      keeper.id AS keep_id
    FROM communities c
    JOIN LATERAL (
      SELECT k.id
      FROM communities k
      WHERE k.admin_id = c.admin_id
        AND LOWER(TRIM(k.name)) = LOWER(TRIM(c.name))
        AND LOWER(TRIM(k.area)) = LOWER(TRIM(c.area))
      ORDER BY k.created_at ASC, k.id ASC
      LIMIT 1
    ) keeper ON keeper.id <> c.id
  LOOP
    INSERT INTO community_members (community_id, user_id, role, unit_label)
    SELECT rec.keep_id, user_id, role, unit_label
    FROM community_members
    WHERE community_id = rec.dup_id
    ON CONFLICT (community_id, user_id) DO NOTHING;

    UPDATE community_notices
    SET community_id = rec.keep_id
    WHERE community_id = rec.dup_id;

    INSERT INTO community_channels (community_id, name, key, description)
    SELECT rec.keep_id, dc.name, dc.key, dc.description
    FROM community_channels dc
    WHERE dc.community_id = rec.dup_id
      AND NOT EXISTS (
        SELECT 1 FROM community_channels kc
        WHERE kc.community_id = rec.keep_id
          AND kc.key = dc.key
      );

    UPDATE community_messages m
    SET channel_id = kc.id
    FROM community_channels dc
    JOIN community_channels kc
      ON kc.community_id = rec.keep_id AND kc.key = dc.key
    WHERE m.channel_id = dc.id
      AND dc.community_id = rec.dup_id;

    DELETE FROM communities WHERE id = rec.dup_id;
  END LOOP;
END $$;
