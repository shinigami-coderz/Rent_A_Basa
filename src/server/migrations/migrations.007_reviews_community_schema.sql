-- ==============================================================================
-- Rent_A_Basa - Migration 007: Reviews, Building Notices & Community Schema
-- File: src/server/migrations/migrations.007_reviews_community_schema.sql
--
-- Description:
--   Creates tables for:
--     1. reviews: Concluded tenancy reviews with category ratings, right-of-reply,
--        and canonical SHA-256/bytes32 content hash.
--     2. communities: Apartment buildings or residential community spaces.
--     3. community_members: Member rosters with unit labels and roles.
--     4. community_channels: Pre-configured discussion channels (general, notices, maintenance, events).
--     5. community_messages: Chat messages within channels with soft delete.
--     6. community_notices: Official building announcements (urgent/general/events).
--
-- Complies with:
--   - Hard Rule 1 (No money movement: reputation and communication tool only)
--   - Hard Rule 2 (No personal data on-chain; content hashed canonical bytes32)
--   - Decision D22/D23 (Strict tenancy link: only completed tenancies can be reviewed)
--
-- Follows naming convention: foldername.filename.extension
-- ==============================================================================

-- 1. Tenancy Reviews Table
CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agreement_id UUID NOT NULL REFERENCES agreements(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    target_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    role VARCHAR(32) NOT NULL CHECK (role IN ('tenant_to_landlord', 'landlord_to_tenant')),
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    review_text TEXT NOT NULL,
    category_ratings JSONB NOT NULL DEFAULT '{}',
    content_hash VARCHAR(66) NOT NULL, -- 0x-prefixed 66-character bytes32 canonical hash
    reply_text TEXT,
    replied_at TIMESTAMPTZ,
    is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
    revocation_reason TEXT,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_reviewer_per_agreement UNIQUE (agreement_id, reviewer_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_agreement_id ON reviews(agreement_id);
CREATE INDEX IF NOT EXISTS idx_reviews_target_id ON reviews(target_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer_id ON reviews(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_reviews_hash ON reviews(content_hash);

-- 2. Residential Communities Table
CREATE TABLE IF NOT EXISTS communities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    area VARCHAR(100) NOT NULL,
    admin_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_communities_area ON communities(area);
CREATE INDEX IF NOT EXISTS idx_communities_admin_id ON communities(admin_id);

-- 3. Community Members Table
CREATE TABLE IF NOT EXISTS community_members (
    community_id UUID NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(32) NOT NULL DEFAULT 'tenant' CHECK (role IN ('admin', 'landlord', 'tenant')),
    unit_label VARCHAR(100), -- e.g. 'Flat 4B', 'Unit 102'
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (community_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_community_members_user_id ON community_members(user_id);

-- 4. Community Channels Table
CREATE TABLE IF NOT EXISTS community_channels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id UUID NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    key VARCHAR(32) NOT NULL CHECK (key IN ('general', 'notices', 'maintenance', 'events')),
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_community_channel_key UNIQUE (community_id, key)
);

CREATE INDEX IF NOT EXISTS idx_community_channels_community_id ON community_channels(community_id);

-- 5. Community Messages Table (Chat)
CREATE TABLE IF NOT EXISTS community_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    channel_id UUID NOT NULL REFERENCES community_channels(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_community_messages_channel_id ON community_messages(channel_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_messages_user_id ON community_messages(user_id);

-- 6. Community Notices Table (Official Announcements)
CREATE TABLE IF NOT EXISTS community_notices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id UUID NOT NULL REFERENCES communities(id) ON DELETE CASCADE,
    posted_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    category VARCHAR(32) NOT NULL DEFAULT 'general' CHECK (category IN ('general', 'urgent', 'event', 'maintenance')),
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    pinned BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_community_notices_community_id ON community_notices(community_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_notices_pinned ON community_notices(community_id, pinned);
