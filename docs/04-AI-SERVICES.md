# 04 --- AI Services and Guardrails

(The equivalent of the "data sources" document: AI providers are this
project's external dependency and need the same verification rigour.)

## 1. Provider rule

The proposal names "Gemini / OpenAI". Do **not** hardcode a model name,
pricing, token limit, or API shape from memory. Before implementing:

1.  Read the provider's current official API documentation.
2.  Record in `docs/source-register.md`: provider, model identifier,
    multimodal (image/PDF) support, Bangla support quality observed,
    structured-output/JSON-schema support, rate limits, data-retention
    and training-use terms, cost estimate.
3.  Implement a provider adapter interface so the provider can be
    swapped by configuration.
4.  If the chosen provider's terms do not allow processing tenancy
    documents/photos, stop and ask the owner.

Adapter interface (conceptual):

```text
extractTerms(documentPages[], locale) -> ExtractionResult
mapToTemplate(confirmedTerms, templateSchema) -> TemplateParams
explainContract(templateParams, locale) -> PlainLanguageText
comparePhotos(moveInPhotos[], moveOutPhotos[], roomMeta) -> DiffSuggestion[]
```

## 2. AI tasks

| Task | Input | Output | Human gate |
|---|---|---|---|
| Term extraction | Uploaded agreement (PDF/image; Bangla or English) | JSON per schema + per-field confidence + source snippet/page | Both parties confirm every term |
| Template parameter mapping | Confirmed terms + template schema | Parameter JSON | Schema validation + both parties review |
| Plain-language explanation | Template params | Bangla/English text | Both parties read before signing |
| Move-out photo comparison | Paired move-in/out photos + notes | List of suggested differences with confidence | Each suggestion accepted/edited/discarded by a human |
| Scenario explanation (simulation text) | Simulation result | Short explanation | Informational only |

## 3. Guardrails (mandatory)

1.  **Structured output only.** Every call requests JSON that is
    validated with a schema (e.g. Ajv/Zod). Invalid → retry once with
    the validation error, then fail visibly. Never pass unvalidated
    output downstream.
2.  **No free-form code.** The AI never produces Solidity or any
    executable code. It only returns parameter values.
3.  **No invention.** Prompts must instruct: if a value is not present in
    the source, return `null` with `confidence: 0`. Missing ≠ guessed.
4.  **Numbers and dates are verified deterministically** after
    extraction (parse, range-check, cross-check e.g. deposit vs rent,
    start date vs duration) with warnings; Bangla digits (০-৯) are
    normalized by code, not trusted to the model.
5.  **Prompt-injection defence.** Uploaded documents and photos are
    untrusted data. Instruct the model to ignore instructions inside
    them; strip nothing silently; never let model output trigger actions
    (it cannot call tools).
6.  **Label everything** "AI suggestion — review before confirming" in
    the UI and in exported PDFs.
7.  **Minimise personal data** sent to the provider: send only what the
    task needs; redact phone/email where not required; never send
    wallet keys or auth data.
8.  **Log every call** in `ai_jobs`: task, provider, model id, prompt
    version, input file hashes, output (or hash), validation result,
    latency, token/cost if available, user id. Do not log secrets.
9.  **Rate and cost limits** per user and per day; fail gracefully with a
    "enter manually" path.
10. **Photo comparison honesty.** The model may report
    "cannot determine" (lighting, angle, missing photo). Differences
    are phrased as "possible difference", never as proof of damage or
    fault.
11. **Language.** Output language follows the user's setting. Evaluate
    Bangla quality with fixtures; if poor, flag to owner rather than
    shipping unreliable translations.

## 4. Extraction schema (draft; refine against `05-DATABASE.md`)

```json
{
  "schema_version": "1.0",
  "language_detected": "bn|en|mixed",
  "fields": {
    "landlord_name": {"value": null, "confidence": 0, "source": null},
    "tenant_name": {},
    "property_address": {},
    "start_date": {},
    "duration_months": {},
    "monthly_rent": {},
    "security_deposit": {},
    "rent_due_day": {},
    "payment_method": {},
    "late_fee_per_day": {},
    "notice_period_days": {},
    "rent_increment": {"type": "never|fixed|percentage", "amount": null,
                       "repeat_months": null, "first_on": null, "cap": null},
    "utilities_included": [],
    "house_rules": {"pets": null, "subletting": null,
                    "overnight_visitors": null, "smoking": null},
    "conditions": [],
    "notes": null
  },
  "warnings": []
}
```

`source` = page number and short quoted snippet. Confidence threshold
for auto-highlighting is configurable (default proposal: highlight
below 0.8; highlight all `null`).

## 5. Evaluation

-   Build `ai/eval/` fixtures: at least 10 synthetic agreements (Bangla,
    English, mixed, scanned/low quality) with ground-truth JSON, and 10
    synthetic move-in/out photo pairs with known differences.
-   Report per-field extraction accuracy, false-fill rate (guessed
    values where truth was null — target 0), and photo-diff precision
    and recall.
-   Store results in `docs/ai-evaluation.md` (a proposal deliverable:
    "evaluation results").
-   Use only synthetic or owner-approved documents. Never commit real
    people's agreements or photos.
