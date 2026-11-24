# 08 --- Notifications, Reminders and PDF Reports

## 1. Channels

-   **In-app**: bell/inbox in the web app; unread count; mark as read.
-   **Email**: SMTP via a configurable provider. No provider is assumed;
    the owner supplies credentials (**OWNER DECISION**). Use a
    development mail catcher locally.
-   SMS/WhatsApp/push are out of scope unless the owner adds them.

## 2. Event catalogue

| Event | Recipients | Channels |
|---|---|---|
| Application received / shortlisted / accepted / declined | landlord / tenant | in-app, email |
| Agreement draft shared / edited (resets confirmations) | other party | in-app, email |
| Signature requested / completed / agreement locked | both | in-app, email |
| Contract ready for review | both | in-app, email |
| Chain anchoring failed (after retries) | admin; affected users see timeline note | in-app, email (admin) |
| Condition log needs confirmation / confirmed | other party / both | in-app, email |
| Rent due / overdue (reminders) | tenant; landlord on overdue | in-app, email |
| Payment recorded → awaiting confirmation / confirmed / disputed | other party | in-app |
| Maintenance created / status changed / comment | other party | in-app, email |
| Move-out started, AI suggestions ready | both | in-app |
| Deduction proposed / item disputed / final signature needed / settled | other party / both | in-app, email |
| Renewal and notice-deadline reminders | both | in-app, email |
| PDF export ready | requester | in-app |

Respect per-user channel settings except for security/legal-critical
events (signature requested, lock completed, deduction proposed), which
always use in-app and email.

## 3. Rules

-   Every send writes a `notifications` row with `dedupe_key`; rerunning
    a job never duplicates.
-   Bounded retries (default 3, exponential backoff); permanent
    failures stored with error text; email failures never block the
    business action.
-   Templates exist in Bangla and English; selection follows
    `users.locale`. Keep wording neutral and factual: never accuse, never
    state legal consequences, never imply a record is legally binding.
-   Emails contain no sensitive document content; use links requiring
    login. Do not include phone numbers or addresses beyond what is
    needed.
-   Every email footer: "Rent_A_Basa is a records tool, not legal advice."
-   Unsubscribe controls for non-critical categories.

## 4. Email template skeleton

```text
Subject: [Rent_A_Basa] <action needed or status>
Hello <name>,
<one-sentence event description with agreement/property label>
<primary button: Open in Rent_A_Basa>
Date/time shown in Asia/Dhaka.
-- Rent_A_Basa · Rental records for Bangladesh. This is a records tool and not legal advice.
```

## 5. Dispute timeline PDF

Server-side generation (e.g. a headless-browser or PDF library;
choose after checking footprint on the host). Must render Bangla text
correctly with an embedded Unicode Bangla font (verify licence).

Sections:

1.  Cover: tenancy label, parties' display names, property, period,
    generated-at (Asia/Dhaka), export id, disclaimer.
2.  **Integrity summary**: table of every anchored item with status
    (Verified / Mismatch / Not anchored / Chain unavailable), short
    hash, tx hash, network, block, timestamp.
3.  Agreement terms (final locked version) and condition list.
4.  Timeline (chronological): agreement signed, condition log
    confirmations, rent/utility records (with confirmations and
    disputes), maintenance events, notices, move-out, deduction items
    and responses, settlement.
5.  Condition log photos as thumbnails with hash prefix and upload time;
    move-in vs move-out side by side for disputed items.
6.  AI notes section clearly labelled "AI suggestions — not findings".
7.  Closing disclaimer: records and evidence tool, not legal advice, test
    network only, does not replace a registered agreement.

Rules: show integrity status computed **at generation time**; never
omit a Mismatch; mark chain outage honestly; include a verification
instructions page describing how a third party recomputes hashes.
Access limited to the two parties and admin; each export is logged.
