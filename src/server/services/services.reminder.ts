/**
 * @file services.reminder.ts
 * @description Milestone reminder scanner service for Rent_A_Basa.
 * Scans active tenancies, rent schedule due dates, and pending signatures to schedule
 * deterministic, deduplicated notifications for landlords and tenants.
 *
 * Complies with:
 *   - Hard Rule 1 (No money movement: milestone reminders only)
 *   - Idempotency via deduplication keys (dedupe_key)
 *
 * Follows naming convention: foldername.filename.extension
 */

import { query } from "../db/db.client";
import * as notificationRepo from "../db/repositories/repositories.notification";
import * as jobRepo from "../db/repositories/repositories.job";
import { DbReminder, ReminderKind } from "../types/types.notification";

/**
 * Scans upcoming rent due milestones and schedules reminders.
 * Schedules reminders 3 days before rent is due, on the due date, and 2 days overdue.
 *
 * @param targetDate - Optional reference date (defaults to current date).
 * @returns Summary of scheduled reminders created.
 */
export async function scanRentReminders(
  targetDate: Date = new Date()
): Promise<{ scheduledCount: number; reminders: DbReminder[] }> {
  const scheduledReminders: DbReminder[] = [];

  // Query payments due in the next 3 days, today, or overdue up to 7 days
  const sql = `
    SELECT
      p.id AS payment_id,
      p.agreement_id,
      p.due_date,
      p.amount_bdt AS amount,
      p.status,
      a.tenant_id,
      a.landlord_id
    FROM payments p
    JOIN agreements a ON a.id = p.agreement_id
    WHERE p.status IN ('upcoming', 'overdue')
      AND p.due_date >= ($1::date - INTERVAL '7 days')
      AND p.due_date <= ($1::date + INTERVAL '3 days');
  `;

  const paymentsResult = await query<{
    payment_id: string;
    agreement_id: string;
    due_date: string;
    amount: string;
    status: string;
    tenant_id: string;
    landlord_id: string;
  }>(sql, [targetDate.toISOString().split("T")[0]]);

  for (const p of paymentsResult.rows) {
    const paymentDueDate = new Date(p.due_date);
    const today = new Date(targetDate.toISOString().split("T")[0]);
    const diffDays = Math.round(
      (paymentDueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    let kind: ReminderKind | null = null;
    let targetUserId = p.tenant_id;
    let dedupeKey = "";

    if (diffDays === 3) {
      kind = "rent_due";
      dedupeKey = `rem:rent_due_3d:${p.payment_id}`;
    } else if (diffDays === 0) {
      kind = "rent_due";
      dedupeKey = `rem:rent_due_today:${p.payment_id}`;
    } else if (diffDays < 0 && p.status === "overdue") {
      kind = "rent_overdue";
      dedupeKey = `rem:rent_overdue_${Math.abs(diffDays)}d:${p.payment_id}`;
    }

    if (kind && dedupeKey) {
      const reminder = await notificationRepo.createReminder({
        agreementId: p.agreement_id,
        kind,
        targetUserId,
        targetDate: p.due_date,
        sendAt: targetDate,
        dedupeKey,
      });

      if (reminder) {
        scheduledReminders.push(reminder);
      }
    }
  }

  return {
    scheduledCount: scheduledReminders.length,
    reminders: scheduledReminders,
  };
}

/**
 * Scans pending agreement signatures and creates reminder entries for missing signers.
 *
 * @param targetDate - Optional reference date.
 */
export async function scanAgreementSignatureReminders(
  targetDate: Date = new Date()
): Promise<{ scheduledCount: number; reminders: DbReminder[] }> {
  const scheduledReminders: DbReminder[] = [];

  const sql = `
    SELECT
      id AS agreement_id,
      landlord_id,
      tenant_id,
      landlord_signed_at,
      tenant_signed_at,
      created_at
    FROM agreements
    WHERE status = 'pending_signatures'
      AND created_at <= ($1::timestamptz - INTERVAL '24 hours');
  `;

  const agreementsResult = await query<{
    agreement_id: string;
    landlord_id: string;
    tenant_id: string;
    landlord_signed_at: string | null;
    tenant_signed_at: string | null;
    created_at: string;
  }>(sql, [targetDate.toISOString()]);

  for (const a of agreementsResult.rows) {
    // If landlord has not signed
    if (!a.landlord_signed_at) {
      const dedupeKey = `rem:sign_landlord:${a.agreement_id}`;
      const rem = await notificationRepo.createReminder({
        agreementId: a.agreement_id,
        kind: "pending_signature",
        targetUserId: a.landlord_id,
        targetDate: targetDate.toISOString().split("T")[0],
        sendAt: targetDate,
        dedupeKey,
      });
      if (rem) scheduledReminders.push(rem);
    }

    // If tenant has not signed
    if (!a.tenant_signed_at) {
      const dedupeKey = `rem:sign_tenant:${a.agreement_id}`;
      const rem = await notificationRepo.createReminder({
        agreementId: a.agreement_id,
        kind: "pending_signature",
        targetUserId: a.tenant_id,
        targetDate: targetDate.toISOString().split("T")[0],
        sendAt: targetDate,
        dedupeKey,
      });
      if (rem) scheduledReminders.push(rem);
    }
  }

  return {
    scheduledCount: scheduledReminders.length,
    reminders: scheduledReminders,
  };
}

/**
 * Processes all due scheduled reminders by generating corresponding notifications
 * and updating the reminder status to 'sent'.
 *
 * @param targetDate - Cutoff timestamp for processing reminders.
 */
export async function processDueReminders(
  targetDate: Date = new Date()
): Promise<{ processedCount: number }> {
  const dueReminders = await notificationRepo.findDueReminders(targetDate);
  let processedCount = 0;

  for (const rem of dueReminders) {
    let title = "Tenancy Reminder";
    let message = "You have an important update regarding your tenancy agreement.";

    if (rem.kind === "rent_due") {
      title = "Upcoming Rent Due";
      message = `Your scheduled rent payment is due on ${rem.target_date}. Please ensure your payment record is submitted.`;
    } else if (rem.kind === "rent_overdue") {
      title = "Rent Payment Overdue";
      message = `Your rent payment due on ${rem.target_date} has not been confirmed. Please check with your landlord.`;
    } else if (rem.kind === "pending_signature") {
      title = "Tenancy Agreement Awaiting Signature";
      message = "You have an agreement pending your digital signature. Please review and sign.";
    }

    // Create in-app notification
    await notificationRepo.createNotification({
      userId: rem.target_user_id,
      channel: "in_app",
      type: rem.kind.toUpperCase(),
      title,
      message,
      payload: {
        agreement_id: rem.agreement_id,
        target_date: rem.target_date,
      },
      dedupeKey: `notif:${rem.dedupe_key}`,
    });

    // Mark reminder as sent
    await notificationRepo.updateReminderStatus(rem.id, "sent");
    processedCount++;
  }

  return { processedCount };
}
