/**
 * Rent_A_Basa - Idempotent Database Seed Script
 * File: src/server/db/db.seed.ts
 *
 * Seeds synthetic users, active listings, and a sample residential community
 * into PostgreSQL so frontend + backend flows work out of the box.
 *
 * Usage: npm run db:seed
 */

import "dotenv/config";
import { withTransaction, dbPool } from "./db.client";
import { hashPassword } from "../lib/lib.password";

async function seedDatabase(): Promise<void> {
  console.log("[Seed] Starting idempotent database seed...");

  const landlordPasswordHash = await hashPassword("LandlordPass123!");
  const tenantPasswordHash = await hashPassword("TenantPass123!");
  const adminPasswordHash = await hashPassword("AdminPass123!");

  await withTransaction(async (client) => {
    // 1. Seed synthetic Landlord, Tenant & Admin users
    await client.query(
      `
      INSERT INTO users (
        name, email, phone, password_hash, role, wallet_address,
        is_verified, email_verified, email_verified_at,
        nid_verified, nid_verified_at, nid_verification_status,
        disclaimer_accepted_at
      )
      VALUES ($1, $2, $3, $4, 'admin', $5, TRUE, TRUE, NOW(), TRUE, NOW(), 'verified', NOW())
      ON CONFLICT (email) DO UPDATE SET
        role = 'admin',
        is_verified = TRUE,
        email_verified = TRUE,
        nid_verified = TRUE,
        nid_verification_status = 'verified';
      `,
      [
        "Platform Admin",
        "admin@example.com",
        "+8801710000000",
        adminPasswordHash,
        "0x3333333333333333333333333333333333333333",
      ]
    );
    const landlordRes = await client.query<{ id: string }>(
      `
      INSERT INTO users (name, email, phone, password_hash, role, wallet_address, is_verified, disclaimer_accepted_at)
      VALUES ($1, $2, $3, $4, 'landlord', $5, TRUE, NOW())
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
      RETURNING id;
      `,
      [
        "Karim Chowdhury",
        "karim@example.com",
        "+8801711000001",
        landlordPasswordHash,
        "0x1111111111111111111111111111111111111111",
      ]
    );
    const landlordId = landlordRes.rows[0].id;

    const tenantRes = await client.query<{ id: string }>(
      `
      INSERT INTO users (name, email, phone, password_hash, role, wallet_address, is_verified, disclaimer_accepted_at)
      VALUES ($1, $2, $3, $4, 'tenant', $5, TRUE, NOW())
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
      RETURNING id;
      `,
      [
        "Rafiq Hasan",
        "rafiq@example.com",
        "+8801712000002",
        tenantPasswordHash,
        "0x2222222222222222222222222222222222222222",
      ]
    );
    const tenantId = tenantRes.rows[0].id;

    // 2. Seed synthetic Listings if none exist yet
    const existingListings = await client.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM listings;"
    );

    if (Number(existingListings.rows[0].count) === 0) {
      const sampleListings = [
        {
          title: "Sunlit 3-Bed Family Flat in Dhanmondi",
          description:
            "Bright, spacious, and well-ventilated 3-bedroom flat in a calm residential lane in Dhanmondi, Dhaka. Includes south-facing balconies, open drawing-dining area, lift, generator, and 24/7 security.",
          property_type: "flat",
          area: "Dhanmondi",
          address: "House 12, Road 5, Dhanmondi, Dhaka 1205",
          monthly_rent_bdt: "28000.00",
          deposit_bdt: "56000.00",
          bedrooms: 3,
          bathrooms: 3,
          sqft: 1450,
          amenities: ["lift", "parking", "generator", "gas_line", "cctv", "security_guard"],
          available_from: "2026-12-01",
          photo:
            "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80",
        },
        {
          title: "Modern 2-Bed Apartment near Banani Road 11",
          description:
            "Well-maintained 2-bedroom apartment close to Banani Road 11 supermarkets, cafes, and transit links. Features dedicated parking, backup generator, and intercom.",
          property_type: "flat",
          area: "Banani",
          address: "Road 11, Block F, Banani, Dhaka 1213",
          monthly_rent_bdt: "34000.00",
          deposit_bdt: "68000.00",
          bedrooms: 2,
          bathrooms: 2,
          sqft: 1200,
          amenities: ["lift", "parking", "generator", "gas_line", "cctv", "intercom"],
          available_from: "2026-12-05",
          photo:
            "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80",
        },
        {
          title: "Quiet Single Room Sublet in Uttara Sector 7",
          description:
            "Clean, furnished single room sublet ideal for a student or young professional in Uttara Sector 7. Includes Wi-Fi, cylinder gas access, and peaceful study environment.",
          property_type: "sublet",
          area: "Uttara",
          address: "Road 9, Sector 7, Uttara, Dhaka 1230",
          monthly_rent_bdt: "11500.00",
          deposit_bdt: "23000.00",
          bedrooms: 1,
          bathrooms: 1,
          sqft: 420,
          amenities: ["furnished", "wifi", "cylinder_gas", "security_guard"],
          available_from: "2026-12-01",
          photo:
            "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80",
        },
      ];

      for (const item of sampleListings) {
        const lRes = await client.query<{ id: string }>(
          `
          INSERT INTO listings (
            author_id, kind, title, description, property_type, area, address,
            monthly_rent_bdt, deposit_bdt, bedrooms, bathrooms, sqft, amenities,
            available_from, status
          )
          VALUES ($1, 'vacancy', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'active')
          RETURNING id;
          `,
          [
            landlordId,
            item.title,
            item.description,
            item.property_type,
            item.area,
            item.address,
            item.monthly_rent_bdt,
            item.deposit_bdt,
            item.bedrooms,
            item.bathrooms,
            item.sqft,
            item.amenities,
            item.available_from,
          ]
        );

        await client.query(
          `
          INSERT INTO listing_photos (listing_id, imagekit_file_id, url, thumbnail_url, sort_order)
          VALUES ($1, $2, $3, $3, 0);
          `,
          [lRes.rows[0].id, `seed-${lRes.rows[0].id}`, item.photo]
        );
      }
      console.log(`[Seed] Inserted ${sampleListings.length} sample listings.`);
    }

    // 3. Seed synthetic Community if none exists yet
    const existingCommunities = await client.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM communities;"
    );

    if (Number(existingCommunities.rows[0].count) === 0) {
      const commRes = await client.query<{ id: string }>(
        `
        INSERT INTO communities (name, address, area, admin_id)
        VALUES ($1, $2, $3, $4)
        RETURNING id;
        `,
        [
          "Green View Apartments",
          "House 12, Road 5, Dhanmondi, Dhaka",
          "Dhanmondi",
          landlordId,
        ]
      );
      const communityId = commRes.rows[0].id;

      await client.query(
        `
        INSERT INTO community_members (community_id, user_id, role, unit_label)
        VALUES
          ($1, $2, 'admin', 'Owner Suite'),
          ($1, $3, 'tenant', 'Flat 4B')
        ON CONFLICT DO NOTHING;
        `,
        [communityId, landlordId, tenantId]
      );

      const generalRes = await client.query<{ id: string }>(
        `
        INSERT INTO community_channels (community_id, name, key, description)
        VALUES ($1, 'General', 'general', 'Building-wide resident chat and updates')
        RETURNING id;
        `,
        [communityId]
      );

      await client.query(
        `
        INSERT INTO community_channels (community_id, name, key, description)
        VALUES ($1, 'Maintenance', 'maintenance', 'Report lift, water, or generator issues')
        `,
        [communityId]
      );

      await client.query(
        `
        INSERT INTO community_messages (channel_id, user_id, body)
        VALUES ($1, $2, $3);
        `,
        [
          generalRes.rows[0].id,
          landlordId,
          "Welcome to Green View Apartments community channel!",
        ]
      );

      await client.query(
        `
        INSERT INTO community_notices (community_id, posted_by, category, title, body, pinned)
        VALUES ($1, $2, 'general', $3, $4, TRUE);
        `,
        [
          communityId,
          landlordId,
          "Monthly Generator Maintenance",
          "Routine generator servicing is scheduled for Friday 10:00 AM - 11:00 AM.",
        ]
      );

      console.log("[Seed] Inserted sample community, channels, and notice.");
    }
  });

  console.log("[Seed] Done! Sample login accounts:");
  console.log("  Admin:    admin@example.com / AdminPass123!");
  console.log("  Landlord: karim@example.com / LandlordPass123!");
  console.log("  Tenant:   rafiq@example.com / TenantPass123!");
}

seedDatabase()
  .catch((err) => {
    console.error("[Seed] Failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await dbPool.end();
  });
