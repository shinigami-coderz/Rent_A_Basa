/**
 * Rent_A_Basa - Standalone CLI Service Check Script
 * File: src/server/scripts/check-services.ts
 *
 * Usage:
 *   npm run check:services
 */

import { printStartupDiagnostic } from "../lib/lib.service-probe";

async function main() {
  await printStartupDiagnostic();
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Service check failed:", err);
  process.exit(1);
});
