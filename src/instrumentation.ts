/**
 * Next.js Server Instrumentation Hook
 * File: src/instrumentation.ts
 *
 * Runs once upon server initialization in the Node.js runtime.
 * Probes and logs connectivity status for Database, Blockchain, Email, and Storage.
 */

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const { printStartupDiagnostic } = await import("@/server/lib/lib.service-probe");
      await printStartupDiagnostic();
    } catch (error) {
      console.error("⚠️ [Rent_A_Basa] Service probe encountered an error on startup:", error);
    }
  }
}
