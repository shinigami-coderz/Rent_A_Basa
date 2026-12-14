-- Migration 016: Add optional avatar_url column to users for profile photo persistence

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS avatar_url TEXT NULL;
