/**
 * Rent_A_Basa - Unit Tests for Listing Repository Query Builder
 * File: src/server/tests/tests.repositories.listing.test.ts
 *
 * Verifies parameterized SQL query generation, WHERE clause construction,
 * price ranges, area matching, and pagination offsets.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildListingQuery } from "../db/repositories/repositories.listing";

describe("Listing Repository Query Builder (repositories.listing.ts)", () => {
  it("should build default query with active status and pagination limits", () => {
    const { sql, countSql, values } = buildListingQuery({
      page: 1,
      limit: 12,
      status: "active",
    });

    assert.ok(sql.includes("WHERE l.status = $1"));
    assert.ok(sql.includes("LIMIT $2 OFFSET $3"));
    assert.strictEqual(values[0], "active");
    assert.strictEqual(values[1], 12);
    assert.strictEqual(values[2], 0);

    assert.ok(countSql.includes("SELECT COUNT(*)"));
    assert.ok(countSql.includes("WHERE l.status = $1"));
  });

  it("should incorporate area, rent ranges, and propertyType filters securely into parameters", () => {
    const { sql, values } = buildListingQuery({
      area: "Gulshan",
      propertyType: "flat",
      minRent: 20000,
      maxRent: 50000,
      bedrooms: 2,
      page: 2,
      limit: 10,
    });

    assert.ok(sql.includes("l.area ILIKE"));
    assert.ok(sql.includes("l.property_type ="));
    assert.ok(sql.includes("l.monthly_rent_bdt >="));
    assert.ok(sql.includes("l.monthly_rent_bdt <="));
    assert.ok(sql.includes("l.bedrooms >="));

    // Verify parameter values
    assert.ok(values.includes("%Gulshan%"));
    assert.ok(values.includes("flat"));
    assert.ok(values.includes(20000));
    assert.ok(values.includes(50000));
    assert.ok(values.includes(2));

    // Verify offset for page 2, limit 10 is (2-1)*10 = 10
    const offset = values[values.length - 1];
    assert.strictEqual(offset, 10);
  });

  it("should handle full-text search parameters across title and description", () => {
    const { sql, values } = buildListingQuery({
      q: "balcony",
      status: "active",
    });

    assert.ok(sql.includes("(l.title ILIKE"));
    assert.ok(sql.includes("OR l.description ILIKE"));
    assert.ok(values.includes("%balcony%"));
  });
});
