/**
 * Next.js Server Instrumentation Hook
 * File: src/instrumentation.ts
 *
 * Runs once upon server initialization in the Node.js runtime.
 * Probes subsystem connectivity and starts daily maintenance schedulers.
 */

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const { printStartupDiagnostic } = await import("@/server/lib/lib.service-probe");
      await printStartupDiagnostic();

      const { startDailySchedulers } = await import("@/server/lib/lib.scheduler");
      startDailySchedulers();
    } catch (error) {
      console.error("⚠️ [Rent_A_Basa] Startup initialization encountered an error:", error);
    }
  }
}
