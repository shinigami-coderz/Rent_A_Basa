-- ==============================================================================
-- Rent_A_Basa - Migration 002: Listings & Listing Photos Schema
-- File: src/server/migrations/migrations.002_listings_schema.sql
--
-- Description:
--   Creates the schema for property rental listings and uploaded media photos:
--     1. listings: Property details, pricing in BDT numeric(12,2), amenities, status.
--     2. listing_photos: Associated photo metadata uploaded via ImageKit.
--
-- Notes:
--   - Uses UUID primary keys via gen_random_uuid().
--   - Money strictly stored as NUMERIC(12,2) BDT (Hard Rule: No floating-point).
--   - Author can be either Landlord (vacancies) or Tenant (rental requests).
--   - Follows naming convention: foldername.filename.extension
-- ==============================================================================

-- 1. Listings Table
CREATE TABLE IF NOT EXISTS listings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind VARCHAR(32) NOT NULL DEFAULT 'vacancy' CHECK (kind IN ('vacancy', 'tenant_request')),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    property_type VARCHAR(32) NOT NULL CHECK (property_type IN ('flat', 'room', 'sublet', 'duplex', 'commercial')),
    area VARCHAR(100) NOT NULL,
    address TEXT NOT NULL,
    monthly_rent_bdt NUMERIC(12, 2) NOT NULL CHECK (monthly_rent_bdt > 0),
    deposit_bdt NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (deposit_bdt >= 0),
    bedrooms INT NOT NULL DEFAULT 1 CHECK (bedrooms >= 0),
    bathrooms INT NOT NULL DEFAULT 1 CHECK (bathrooms >= 0),
    sqft INT CHECK (sqft > 0),
    amenities TEXT[] NOT NULL DEFAULT '{}',
    available_from DATE NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'rented', 'paused', 'archived')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indices for search, area filtering, price ranges, and author lookups
CREATE INDEX IF NOT EXISTS idx_listings_author_id ON listings(author_id);
CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);
CREATE INDEX IF NOT EXISTS idx_listings_area ON listings(area);
CREATE INDEX IF NOT EXISTS idx_listings_property_type ON listings(property_type);
CREATE INDEX IF NOT EXISTS idx_listings_monthly_rent ON listings(monthly_rent_bdt);
CREATE INDEX IF NOT EXISTS idx_listings_created_at ON listings(created_at DESC);

-- 2. Listing Photos Table
CREATE TABLE IF NOT EXISTS listing_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    imagekit_file_id VARCHAR(255) NOT NULL,
    url TEXT NOT NULL,
    thumbnail_url TEXT,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_listing_photos_listing_id ON listing_photos(listing_id);
CREATE INDEX IF NOT EXISTS idx_listing_photos_sort_order ON listing_photos(listing_id, sort_order ASC);
