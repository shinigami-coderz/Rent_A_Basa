# 14 --- Environment Variable Reference

The coding agent must create `.env.example` with placeholders only. The
real `.env` must never be committed. Names below are a guide; verify
against the selected libraries/providers.

``` dotenv
# Runtime
NODE_ENV=development
TZ=Asia/Dhaka
APP_TIMEZONE=Asia/Dhaka
APP_BASE_URL=http://localhost:5173
API_BASE_URL=http://localhost:4000
DEFAULT_LOCALE=en
SUPPORTED_LOCALES=en,bn

# PostgreSQL
POSTGRES_DB=rent_a_basa
POSTGRES_USER=rent_a_basa_app
POSTGRES_PASSWORD=REPLACE_WITH_STRONG_RANDOM_SECRET
POSTGRES_HOST=postgres
POSTGRES_PORT=5432
DATABASE_URL=postgres://rent_a_basa_app:REPLACE@postgres:5432/rent_a_basa

# Auth
JWT_ACCESS_SECRET=REPLACE_WITH_STRONG_RANDOM_SECRET
JWT_REFRESH_SECRET=REPLACE_WITH_STRONG_RANDOM_SECRET
JWT_ACCESS_TTL_MINUTES=15
JWT_REFRESH_TTL_DAYS=14
PASSWORD_HASH_COST=REPLACE_PER_LIBRARY_GUIDANCE
DISCLAIMER_VERSION=1

# Object storage (S3-compatible) -- or Cloudinary, per owner decision
STORAGE_DRIVER=s3
S3_ENDPOINT=http://object-store:9000
S3_REGION=REPLACE
S3_BUCKET=rent-a-basa-files
S3_ACCESS_KEY_ID=REPLACE
S3_SECRET_ACCESS_KEY=REPLACE
SIGNED_URL_TTL_SECONDS=300
MAX_UPLOAD_MB=10
ALLOWED_IMAGE_TYPES=image/jpeg,image/png,image/webp
ALLOWED_DOC_TYPES=application/pdf,image/jpeg,image/png
# CLOUDINARY_URL=REPLACE_IF_USED

# AI (provider and model chosen after Phase 1 verification)
AI_PROVIDER=REPLACE_gemini_or_openai
AI_API_KEY=REPLACE_WITH_SECRET
AI_MODEL_EXTRACTION=REPLACE_AFTER_VERIFICATION
AI_MODEL_VISION=REPLACE_AFTER_VERIFICATION
AI_REQUEST_TIMEOUT_MS=60000
AI_DAILY_LIMIT_PER_USER=20
AI_CONFIDENCE_HIGHLIGHT_THRESHOLD=0.8
AI_PROMPT_VERSION=1

# Blockchain (TEST OR PRIVATE NETWORKS ONLY)
CHAIN_NAME=hardhat-local
CHAIN_ID=31337
CHAIN_RPC_URL=http://hardhat-node:8545
CHAIN_CONFIRMATIONS=1
CHAIN_ALLOW_MAINNET=false
RELAYER_PRIVATE_KEY=REPLACE_TEST_KEY_ONLY
WALLET_ENCRYPTION_KEY=REPLACE_WITH_32_BYTE_RANDOM_KEY
WALLET_ENCRYPTION_KEY_VERSION=1
CHAIN_TX_MAX_ATTEMPTS=5
CHAIN_BLOCK_EXPLORER_URL=

# Email
SMTP_HOST=mailcatcher
SMTP_PORT=1025
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=Rent_A_Basa <no-reply@example.invalid>
EMAIL_ENABLED=true

# Jobs and reminders
JOBS_ENABLED=true
REMINDER_SCAN_CRON=0 7 * * *
NOTIFICATION_DISPATCH_CRON=* * * * *
RENT_REMINDER_DAYS_BEFORE=3
RENEWAL_REMINDER_DAYS=60,30
NOTICE_REMINDER_DAYS_BEFORE=7
SIGNATURE_REMINDER_HOURS=24,72
NOTIFICATION_MAX_ATTEMPTS=3

# Business defaults
CURRENCY=BDT
LATE_FEE_GRACE_DAYS=0
MAX_DEDUCTION_RATIO=1.0

# Feature flags
FEATURE_COMMUNITY=false
FEATURE_AI_EXTRACTION=true
FEATURE_AI_PHOTO_COMPARE=true
FEATURE_PHONE_OTP=false

# Security
CORS_ALLOWED_ORIGINS=http://localhost:5173
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=120
LOG_LEVEL=info
```

## Rules

-   Every variable is validated at startup; the app fails fast with a
    clear message (never printing secret values).
-   `CHAIN_ALLOW_MAINNET` must remain `false`; if `CHAIN_ID` is on the
    code's mainnet deny-list the app refuses to start regardless.
-   `WALLET_ENCRYPTION_KEY` loss makes all platform-managed wallets
    unusable: back it up securely and offline.
-   Use separate values for development, demo and production; never
    reuse keys across environments.
-   Do not log environment values.
