-- Rent_A_Basa - Migration 018: Profile Default Wallet & Wallet Switch Link History
-- Adds a unique per-profile default EVM wallet (with AES-256-GCM encrypted key)
-- for users without MetaMask, and tracks links between previous/default addresses
-- and switched MetaMask addresses.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS default_wallet_address VARCHAR(42),
  ADD COLUMN IF NOT EXISTS default_wallet_private_key_encrypted BYTEA,
  ADD COLUMN IF NOT EXISTS wallet_source VARCHAR(20) NOT NULL DEFAULT 'profile_default';

UPDATE users
SET default_wallet_address = wallet_address
WHERE default_wallet_address IS NULL
  AND wallet_address IS NOT NULL;

CREATE TABLE IF NOT EXISTS user_wallet_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  previous_address VARCHAR(42) NOT NULL,
  new_address VARCHAR(42) NOT NULL,
  default_wallet_address VARCHAR(42),
  link_type VARCHAR(30) NOT NULL DEFAULT 'metamask_switch',
  linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_wallet_links_user_id
  ON user_wallet_links(user_id, linked_at DESC);
