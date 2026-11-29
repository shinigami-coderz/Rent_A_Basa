-- Migration 017: Link residential communities 1-to-1 with property listings

ALTER TABLE communities
  ADD COLUMN IF NOT EXISTS listing_id UUID NULL REFERENCES listings(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_communities_listing_id_unique
  ON communities(listing_id)
  WHERE listing_id IS NOT NULL;
