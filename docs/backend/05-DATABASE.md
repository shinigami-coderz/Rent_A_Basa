# 05 --- Database Design (PostgreSQL)

Conventions: `uuid` primary keys (`gen_random_uuid()`), `timestamptz`
UTC, `created_at/updated_at` on all tables, money as `numeric(12,2)` BDT,
soft delete via `deleted_at` where users may remove content. Migrations
must be forward-only, idempotent to re-run via a migration tool, and
tested on a fresh database. The DDL below is a design guide; the agent
may refine names but must keep the semantics.

## 1. Identity

```sql
users(id, email unique, phone, password_hash, role enum('tenant','landlord','admin'),
      full_name, locale enum('bn','en') default 'en',
      email_verified bool default false, email_verified_at timestamptz,
      email_verification_token varchar(255), email_verification_expires_at timestamptz,
      nid_number_encrypted bytea, nid_front_photo_url text, nid_back_photo_url text,
      nid_verified bool default false, nid_verified_at timestamptz,
      nid_verification_status enum('none','pending','verified','rejected') default 'none',
      nid_rejection_reason text,
      disclaimer_version, disclaimer_accepted_at, last_login_at, status)
profiles(user_id pk fk, current_address, avatar_file_id, bio)
wallets(id, user_id fk unique, address unique, encrypted_private_key bytea,
        key_version int, created_at)          -- key never leaves backend
verification_requests(id, user_id fk, verification_type varchar(32) default 'nid',
                      nid_number_encrypted bytea, nid_front_photo_url text, nid_back_photo_url text,
                      status enum('pending','verified','rejected') default 'pending',
                      reviewed_by fk, reviewed_at timestamptz, admin_notes text,
                      created_at, updated_at)
```

## 2. Marketplace

```sql
listings(id, landlord_id fk, kind enum('vacancy','tenant_request'), title,
         area, address, lat, lng, property_type enum('flat','room','duplex','sublet'),
         bedrooms int, bathrooms int, sqft int, monthly_rent, deposit,
         available_from date, amenities text[]  -- lift,parking,generator,gas,furnished
         description, terms text, status enum('draft','active','paused','rented','removed'),
         verified bool, verified_by, verified_at)
listing_photos(id, listing_id, file_id, sort_order)
saved_listings(user_id, listing_id, created_at, pk(user_id,listing_id))
applications(id, listing_id, tenant_id, message, status enum('sent','shortlisted','accepted','declined','withdrawn'),
             created_at, unique(listing_id, tenant_id))
```

(`tenant_request` listings are authored by tenants; rename `landlord_id`
to `author_id` in implementation.)

## 3. Files

```sql
files(id, owner_id, kind enum('listing_photo','condition_photo','moveout_photo','agreement_upload',
      'receipt','maintenance_photo','evidence','pdf','avatar','id_document'),
      storage_key, mime, size_bytes, sha256 char(64), uploaded_at, exif_json)
```

`sha256` is computed server-side on upload from the original bytes and
is immutable.

## 4. Agreements

```sql
agreements(id, listing_id null, landlord_id, tenant_id, tenancy_id null,
           version int, parent_agreement_id null,
           status enum('draft','pending_confirmation','confirmed','contract_generated',
                       'pending_signatures','locked','completed','terminated'),
           source enum('manual','ai_extracted'), upload_file_id null,
           terms jsonb not null,         -- canonical terms, schema_version inside
           terms_hash char(66) null,     -- keccak256 of canonical JSON, set at lock
           locked_at, created_at)
agreement_terms_flags(agreement_id, field_path, confidence, source_snippet, confirmed_by_user bool)
agreement_conditions(id, agreement_id, phase enum('before_move_in','during_tenancy'),
                     title, description, required bool, builtin_key null,
                     accepted_by_landlord_at, accepted_by_tenant_at)
agreement_signatures(id, agreement_id, user_id, wallet_address, signed_at,
                     signature text, chain_event_id null, unique(agreement_id,user_id))
```

`terms` JSON mirrors the Agreement form: parties, property
(address, unit, type, bedrooms), term (start_date, duration_months,
monthly_rent, security_deposit, rent_due_day, payment_method,
late_fee_per_day, notice_period_days), rent_increment (type
never|fixed|percentage, amount, repeat_months, first_on, cap),
utilities_included[], house_rules{pets,subletting,visitors,smoking},
notes. Personal fields stay in the DB only.

## 5. Contracts and chain

```sql
contract_templates(id, key, version, solidity_source_hash, abi jsonb, param_schema jsonb,
                   audited_at, audited_by, status enum('draft','approved','retired'))
contract_instances(id, agreement_id, template_id, params jsonb, params_hash,
                   explanation_bn, explanation_en, checks jsonb,  -- schema/static-analysis/test results
                   status enum('generated','validated','awaiting_signatures','deployed','failed'),
                   network, chain_id, address null, deploy_tx null, deployed_at)
chain_events(id, agreement_id, contract_instance_id, event_type, subject_type, subject_id,
             payload_hash char(66), idempotency_key unique, tx_hash null, block_number null,
             network, status enum('queued','submitted','confirmed','failed'), attempts int,
             last_error, created_at, confirmed_at)
```

## 6. Tenancy

```sql
tenancies(id, agreement_id, landlord_id, tenant_id, property_label, start_date, end_date,
          status enum('pending_move_in','active','notice_given','moving_out','settled','closed'),
          notice_given_at null, notice_by null)
condition_logs(id, tenancy_id, kind enum('move_in','move_out'), status enum('draft','pending_other_party','confirmed'),
               log_hash char(66) null, locked_at null, chain_event_id null)
condition_rooms(id, log_id, name, notes, status enum('pending','signed'),
                landlord_signed_at, tenant_signed_at)
condition_items(id, room_id, label, rating enum('good','minor_issue','damaged','missing'), note)
condition_photos(id, room_id, item_id null, file_id, taken_at_client null, uploaded_at)
payments(id, tenancy_id, kind enum('rent','deposit','late_fee','service_charge'), period date null,
         due_date, amount_due, amount_paid, paid_on null, method enum('bank_transfer','bkash','cash'),
         reference, receipt_file_id, recorded_by, confirmed_by_other_at,
         status enum('upcoming','paid','paid_late','overdue','disputed'), chain_event_id null)
utility_bills(id, tenancy_id, utility enum('water','gas','electricity','internet','service_charge','other'),
              period, total_amount, due_date, status, file_id)
bill_splits(id, bill_id, user_id, share_amount, paid_on null, confirmed bool)
maintenance_requests(id, tenancy_id, raised_by, title, description, status enum('open','in_progress','resolved'),
                     resolved_at, created_at)
maintenance_comments(id, request_id, user_id, body, file_ids[], created_at)
```

## 7. Move-out and deductions

```sql
moveout_comparisons(id, tenancy_id, move_in_log_id, move_out_log_id, ai_job_id, status)
moveout_diffs(id, comparison_id, room_id, description, confidence, move_in_photo_id, move_out_photo_id,
              origin enum('ai','landlord','tenant'), human_status enum('suggested','accepted','edited','discarded'))
deduction_proposals(id, tenancy_id, version, status enum('draft','proposed','tenant_responded','revised',
                    'final_pending_signatures','settled'), total_amount, deposit_amount, proposal_hash, settled_at)
deduction_items(id, proposal_id, description, amount, diff_id null, evidence_file_ids[])
deduction_responses(id, item_id, response enum('accepted','disputed'), comment, evidence_file_ids[], responded_at)
settlements(id, tenancy_id, proposal_id, refund_to_tenant, retained_by_landlord, disputed_amount,
            landlord_signed_at, tenant_signed_at, settlement_hash, chain_event_id)
```

## 8. Reminders, notifications, audit, exports

```sql
reminders(id, tenancy_id, kind enum('rent_due','rent_overdue','renewal','notice_deadline','pending_signature','pending_confirmation'),
          target_user_id, target_date, send_at, status, dedupe_key unique)
notifications(id, user_id, channel enum('in_app','email'), type, payload jsonb, dedupe_key unique,
              status enum('queued','sent','failed','read'), attempts, last_error, sent_at, read_at)
audit_log(id, actor_id, action, subject_type, subject_id, before jsonb, after jsonb, ip, user_agent, at)
ai_jobs(id, user_id, task, provider, model, prompt_version, input_hashes[], output jsonb, valid bool,
        latency_ms, usage jsonb, error, created_at)
exports(id, tenancy_id, requested_by, file_id, integrity_summary jsonb, generated_at)
jobs(id, type, payload, run_at, status, attempts, max_attempts, last_error, locked_by, locked_at)
```

## 9. Community (in scope, built in Phase 8)

```sql
communities(id, name, address, admin_user_id)
community_members(community_id, user_id, role enum('admin','landlord','tenant'), unit_label, joined_at)
community_channels(id, community_id, key enum('notices','general','maintenance','events'))
community_messages(id, channel_id, user_id, body, created_at, deleted_at)
community_notices(id, community_id, category enum('general','urgent','event'), title, body, pinned, posted_by, created_at)
```

## 10. Integrity rules

-   Locked agreements, confirmed condition logs and settled proposals
    are protected by DB triggers (reject UPDATE/DELETE on locked rows)
    in addition to application checks.
-   `audit_log` is append-only (no UPDATE/DELETE grants to the app role).
-   Unique constraints and `dedupe_key`s prevent duplicate reminders,
    notifications and chain events.
-   Index: listings (status, area, monthly_rent, property_type),
    payments (tenancy_id, due_date), chain_events (status), jobs
    (status, run_at).
-   Fixtures in `db/seeds/` must be synthetic only.
