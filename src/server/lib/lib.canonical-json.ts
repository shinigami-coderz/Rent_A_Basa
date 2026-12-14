/**
 * Rent_A_Basa - RFC 8785 Canonical JSON Stringifier
 * File: src/server/lib/lib.canonical-json.ts
 *
 * Description:
 *   Deterministic JSON canonicalization according to RFC 8785 (JSON Canonicalization Scheme - JCS).
 *   Ensures that identical JavaScript data structures produce identical, byte-for-byte UTF-8
 *   strings across different platforms, runtimes, and serialization engines.
 *
 * Rules:
 *   1. Keys in objects are sorted by Unicode code point (lexicographical sorting).
 *   2. Whitespace outside string literals is strictly forbidden.
 *   3. Floating point numbers must strictly follow IEEE 754 canonical string representations.
 *   4. Strings use minimal escapes (only required JSON escapes: \", \\, and control characters \u0000 to \u001f).
 *
 * Follows naming convention: foldername.filename.extension
 */

/**
 * Recursively canonicalizes and serializes any JavaScript value into an RFC 8785 canonical string.
 *
 * @param value - The value to serialize (object, array, string, number, boolean, null)
 * @returns Deterministic RFC 8785 canonical JSON string
 */
export function canonicalizeJson(value: any): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  // Handle arrays: canonicalize each element in order
  if (Array.isArray(value)) {
    const elements = value.map((element) =>
      element === undefined ? "null" : canonicalizeJson(element)
    );
    return `[${elements.join(",")}]`;
  }

  // Handle objects: sort keys lexicographically by Unicode code point
  const sortedKeys = Object.keys(value).sort((a, b) => {
    if (a < b) return -1;
    if (a > b) return 1;
    return 0;
  });

  const properties: string[] = [];

  for (const key of sortedKeys) {
    const val = value[key];
    // Skip undefined object values, matching JSON.stringify behavior
    if (val === undefined) {
      continue;
    }
    properties.push(`${JSON.stringify(key)}:${canonicalizeJson(val)}`);
  }

  return `{${properties.join(",")}}`;
}
