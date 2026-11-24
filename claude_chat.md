aigula references file.. aigular moto same vabe amr providekora project details theke amon ekta complete zip file dibe.

Zip-ta khule dekhchi ki structure-e ache, tarpor tomar project details-er upor base kore same format-e baniye dibo.

Ekhono shudhu reference zip-ta-i ache, notun project-er zip ta ekhane aseni.

Ami reference-ta bujhe niyechi: 13-ta markdown file, English-e, coding agent-er jonno. Tar moddhe README, brief, requirements, architecture, data sources, database, workflows, notifications, deployment, security, agent execution plan (phase-wise exit criteria shoho), testing, ar environment variables ache.

Tomar notun project-er details zip ta pathao. Pathale ami same structure, same tone ar same "agent must not assume or invent" rules-e project-specific docs baniye ekta complete zip dibo.

Proposal, 5-ta screen mockup (Landing, Listings, Agreement, Profile, Community) ar design tokens pelam. Ekhon docs likhchi.

Rental Agreement and Deposit Tracker (Bhara) project-er jonno DSE zip-er moto ekta complete documentation pack baniye dilam. Zip-e README ar 01–14 numbered markdown file ache. Tomar proposal PDF ar 5-ta mockup (PNG ar HTML bundle) `reference/` folder-e rekhe diyechi. Ami docs-gulo agent chalaye test kori ni.

Reference zip-er same sequence follow korechi, shudhu data-source ar n8n-er jaygay ei project-er topic boshiyechi:

- **04-AI-SERVICES:** AI-r guardrails (structured JSON, invent korbe na, prompt-injection defence, evaluation fixtures).
- **05-DATABASE:** puro PostgreSQL schema.
- **06-API-AND-WORKFLOWS:** API endpoints ar background jobs.
- **07-SMART-CONTRACTS-BLOCKCHAIN:** 3-ta template, on-chain/off-chain split, hashing, wallet, signing.
- **09-UI-DESIGN-SPEC:** mockup theke colours, fonts (Fraunces ar Inter), layout.
- **12-AGENT-EXECUTION-PLAN:** Phase 0–8, exit criteria ar report format shoho.

**Proposal ar mockup-er je mismatch ami dhorechi, doc-e flag kora ache:**

1. Profile mockup-e "Pay now" button ar "Deposit held" likha ache, kintu proposal bole platform taka dhore na. Doc-e ei duita "Record payment" ar "Deposit status recorded" kore dite bolechi.
2. Community module mockup-e ache, proposal-e nei. Eta optional, last phase-e rekhechi.
3. "Verified" badge ar "Identity verified" condition-er method kothao defined nei.
4. Listing detail, condition log, move-out, deduction screen-er mockup nei. Agent ei screen-gulo same style-e baniye age tomake dekhabe.

12-AGENT-EXECUTION-PLAN-e 13-ta **Owner Decision** (D1–D13) list kora ache, prottekta-r default shoho: hosting, kon blockchain network, Gemini na OpenAI, email provider ityadi. Agent Phase 0-te egulo tomake jiggesh korbe. Doc-e ami kono legal rule, AI model name ba API detail banai ni, agent-ke verify korte bolechi.

Files are in the zip:

- bhara-rental-tracker-documentation.zip

ok now give me the md file like agent.md cloud.md like this all file for antigravity agent

Antigravity-er current rules/config file convention-ta age verify kore nei, tarpor file-gulo baniye dichhi.

Ekhon skills, workflows ar root README.

Antigravity agent-er jonno `AGENTS.md`, `GEMINI.md` ar `CLAUDE.md` (tumi "cloud.md" likhechile, ami eta `CLAUDE.md` dhorechi) shoho ekta ready repo skeleton baniye dilam. Agent diye kichu chalai ni.

Zip-er bhitore:

- **`AGENTS.md`** hocche main file. Tate hard rules ache (platform taka dhore na, on-chain-e personal data nei, shudhu test chain, AI contract code likhbe na, kichu invent korbe na), kokhon thamte hobe, ar phase report format.
- **`GEMINI.md`** ar **`CLAUDE.md`** chhoto entry file. Duto-i `AGENTS.md`-er dike point kore.
- **`.agents/rules/`**-e 6-ta rule file: guardrails, backend, contracts, frontend/UI (design tokens shoho), AI layer, testing.
- **`.agents/skills/`**-e 4-ta skill: `phase-report`, `source-verification`, `contract-template-review`, `rent-schedule-check`.
- **`.agents/workflows/`**-e 3-ta workflow: `start-phase`, `finish-phase`, `add-migration`.
- **`docs/`**-e age-er 14-ta spec doc ar reference mockup, `INDEX.md` shoho.

Official-ish source theke verify kora: Antigravity ekhon `AGENTS.md` ar `GEMINI.md` duto-i rules hishebe pore. Rules `.agents/rules/`-e, skills `.agents/skills/<name>/SKILL.md`-te thake. Prottek rules file 12,000 character-er niche, amar file-gulo sob-i tar cheye onek chhoto.

**Tomar check korte hobe duita jinis:**

1. Workflow-er folder path ami kono source-e confirm korte pari ni. Antigravity-te workflows file auto na dhorle Workflows pane theke "+Workspace" diye add koro.
2. Kon rule kon folder-e active hobe (always on na glob) ta Antigravity-er customization panel-e set hoy. Suggested setting `README.md`-te dewa ache.

Shuru korar jonno agent-ke eta bolo: _"Read AGENTS.md, then docs/INDEX.md and docs/12-AGENT-EXECUTION-PLAN.md. Start Phase 0 and ask me D1–D13 before coding."_

Sources:

- [Google Antigravity AGENTS.md rules guide](https://thepromptshelf.dev/blog/google-antigravity-agents-md-rules-guide-2026)
- [Authoring Google Antigravity Skills (Google codelab)](https://codelabs.developers.google.com/getting-started-with-antigravity-skills?hl=en)
- [Build Better AI Agents with Google Antigravity Skills and Workflows (KDnuggets)](https://www.kdnuggets.com/build-better-ai-agents-with-google-antigravity-skills-and-workflows)

suggest a prefect name for this project

Your mockups already use **Bhara **, and I think it's a good name. It means "rent", so people get it instantly. It's short, easy to type in Bangla or English, and it works for tenants and landlords alike. The weakness is that it's a very common word, so it's hard to trademark and may be hard to get as a domain.

If you want something more distinctive, here are the options I'd consider:

| Name                         | Meaning              | Why it fits                                                                                                                                               |
| ---------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Shakkhi (সাক্ষী)**         | Witness              | Matches your core idea, since the blockchain acts as an independent witness to the tenancy. It also signals trust and evidence rather than just listings. |
| **Proman (প্রমাণ)**          | Proof / evidence     | Speaks directly to the deposit dispute problem: "settle it with evidence, not arguments."                                                                 |
| **Thikana (ঠিকানা)**         | Address / home       | Warm and home-related, and it covers listings as well as records. It's less specific to rent.                                                             |
| **Bhara Khata (ভাড়া খাতা)** | Rent ledger          | Familiar to everyone from paper rent books, so it explains the product at once. It's a bit longer and less modern.                                        |
| **Chukti (চুক্তি)**          | Agreement / contract | Fits the agreement and smart contract focus, but sounds more legal than friendly.                                                                         |

**My recommendation:**

- **Keep Bhara as the brand.** The mockups, landing copy and design tokens are already built around it, and the Fraunces logo with "ভাড়া" looks good.
- **Add a tagline for the trust angle**, for example _"Bhara — rental records you can prove."_ That gives you the witness/proof idea without renaming.
- **If trademark or domain is a problem**, switch to **Shakkhi**. It is the most distinctive and best matches what makes the product different.

I haven't checked domain, trademark or social handle availability for any of these. Check that before you commit. If you rename, tell me which name you pick and I'll update `AGENTS.md`, the docs and the design spec.

basa rental er sathe related amon nam dao

"Basa" (বাসা) mane bari/thakar jaygा, ar "basa bhara" mane house rent. Ei duto shobdo niye nam:

| Nam                          | Mane           | Keno bhalo                                                                       |
| ---------------------------- | -------------- | -------------------------------------------------------------------------------- |
| **BasaBhara (বাসাভাড়া)**    | House rent     | Shobar sheta bhalo kore chena shobdo, search-e easily paoa jabe. Ektu common.    |
| **BasaProman (বাসাপ্রমাণ)**  | Home proof     | Basa-r shathe "proman" (evidence) jug kore tomar deposit-evidence idea-ta dhore. |
| **BasaShakkhi (বাসাসাক্ষী)** | Home witness   | Blockchain "witness"-er concept-er shathe mile. Unique, mone thake.              |
| **BasaKhata (বাসাখাতা)**     | Home ledger    | Kagoje rent khata-r moto, shobai bojhe. Record-keeping feel dey.                 |
| **BasaBondhu (বাসাবন্ধু)**   | Home friend    | Warm, friendly. Tenant ar landlord duijoner jonno ektu soft.                     |
| **Basa360**                  | Whole tenancy  | Pura tenancy-r shob kichu ek jaygay, modern lage.                                |
| **BasaSathi (বাসাসাথী)**     | Home companion | Friendly, shohoj uccharon.                                                       |

**Amar pick: BasaProman.** Mone rakhar moto, tomar product-er main selling point (evidence diye deposit dispute mitano) shorashori bole, ar Bangla ar English duitotei bhalo shonay. Pashe tagline dite paro: _"Basa bhara, proman shoho."_

Safe ar shohoj chaile **BasaBhara**. Friendly brand chaile **BasaBondhu**.

Ekta kotha: ami domain, trademark ba social handle check kori ni. Final korar age check kore nio. Nam thik hole bolo, ami AGENTS.md, docs ar design spec-e update kore dibo.

unique and perfect

Amar final pick holo **BasaProman (বাসাপ্রমাণ)**.

- **Unique:** "BasaProman" ar "BasaShakkhi" duitor kono exact match amar search-e pai ni. Bangladesh-e already ache Basha Bazar, Rents, The Tolet ar GhorApp. Tader kono-tar nam "proman" ba "shakkhi" shoho nei, tai BasaProman shei vir theke alada.
- **Perfect fit:** "Basa" mane bari, "Proman" mane proof. Tomar product-er main kaj holo basa-r deposit, condition ar payment-er proof rakha, ta nam-ei bole dey.
- **Uccharon:** Bangla ar English duitotei shohoj. Chhoto ar mone thaka shohoj.

Branding-er jonno:

- **Nam:** BasaProman, Bangla-te বাসাপ্রমাণ.
- **Tagline:** _"Basa bhara, proman shoho."_ (Rent with proof.)
- **Spelling:** "Basa" (Basha noy) likhle Basha Bazar theke alada thakbe. Tobe dui nam kache, tai Google-e ektu confuse hote pare.

Eta shudhu duita quick web search, official trademark check noy. Final korar age Bangladesh trademark registry, domain (`basaproman.com` ba `.com.bd`) ar Facebook/social handle check koro.

Tumi "ha" bolle ami AGENTS.md, docs, design spec ar mockup-er brand text-e "Bhara" bodle BasaProman kore updated zip dibo.

Sources:

- [The Business Standard: Rents prop-tech startup](https://www.tbsnews.net/features/panorama/rents-prop-tech-startup-makes-renting-simple-271885)
- [Basha Bazar on Product Hunt](https://www.producthunt.com/products/basha-bazar/launches)
- [THE TOLET: Rent houses in Bangladesh](https://www.thetolet.com/in/about-us)
- [Dhaka Tribune: The problem with finding a home online in Dhaka](https://www.dhakatribune.com/bangladesh/dhaka/422978/the-problem-with-finding-a-home-online-in-dhaka)

Project name and some details change hoise, so aita anugay ager socument gula update koro ager zip ta dao "Bhara agent setup"

Notun zip-e name hoyeche **Rent_A_Basa**, nav change hoyeche ar Community ekhon 5-ta screen-er ekta. Ekhon shob doc-e name bodlachi ar nav/scope update korchi.

Update shesh, ekhon zip-ta tomake pathachchi.

Notun design zip onujayi puro agent setup update kore dilam. Zip-er naam `rent-a-basa-agent-setup.zip`. Agent diye kichu chalai ni, ar docs-e "Bhara" ar nei.

**Ki ki bodlalam:**

- **Nam:** shob jaygay "Bhara" bodle **Rent_A_Basa ** hoyeche, mane `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, shob rules, skills, workflows ar `docs/`-e. Code-er jonno slug `rent-a-basa` ar database name `rent_a_basa` dhorechi. Tomar bola "BasaProman" ar notun zip-er nam alada, tai notun zip-er nam, Rent_A_Basa, nilam.
- **Project context:** `AGENTS.md` ar brief-e SDP-4 ar design repo `Rent_A_Basa_WebDesign` likhe diyechi.
- **Mockup:** `docs/reference/design-mockups/`-e notun HTML screen, `index.html` portal ar `start_server.bat` boshiyechi. Proposal PDF ar PNG age-ertai chhilo, kono change nei.
- **Nav:** `docs/09-UI-DESIGN-SPEC.md` ar frontend rule-e notun unified nav likhe diyechi. Landing, Listings, Agreement, Community ar Profile, shob page-e ekoi nav.
- **Community:** age optional chhilo, ekhon scope-e, Phase 8-e last-e banabe. README-te 5-ta screen module-er moddhe ekta, tai eta kora holo.

**Tomar jana dorkar:**

1. Notun HTML-e naam ar nav bodleche, kintu `@2x.png` screenshot gulo purono thakay ekhono "Bhara" ar purono nav dekhay. Docs-e likhe diyechi je agent PNG shudhu layout-er jonno dekhbe, brand ba nav-er jonno `.dc.html` follow korbe. Chaile Landing, Listings ar baki page-er notun screenshot export kore pathao, ami PNG-o bodle dibo.
2. Duita notun decision jiggesh korte hobe, `docs/12-AGENT-EXECUTION-PLAN.md`-e add kora:
    - **D14:** design portal-e Community-r jonno "dispute mediation resources" ar "landlord peer reviews" lekha, kintu kono screen nei. Peer review-te moderation ar manhani-r jhunki ache, tai default-e build hobe na, shudhu chat ar notice hobe.
    - **D15:** Nav theke "List a property" soriye deoa hoyeche, tai landlord kothay theke listing banabe ta thik kora lagbe. Signed-out user Agreement/Community/Profile-e ki dekhbe, ta-o kothao nei. Default hishebe sign-in-e redirect ar Listings page-e button dhorechi.

ok, akhon developer rules r change log add korte chai.. akhon document ta update kore dao

Developer rules doc ar change log duto-i add korchi, tarpor agent-er rule/workflow-e link kore zip update korbo.

Ekhon existing file-gulo-te link, D16/D17 ar changelog check add korchi.

Developer rules ar change log duto-i add kore zip update kore dilam. Ami "developer rules r change log add" bolte duto alada jinis bujhechi. Jodi onno kichu bujhiye thako, bolo.

**Notun file:**

- **`docs/15-DEVELOPER-RULES.md`**-e ache language ar tooling, git workflow, Conventional Commits, PR checklist, code/API/frontend/database rules, ar definition of done. Sathe ache "human review lagbe" talika (auth, wallet/signing, contract, hashing, risky migration, deduction logic, agent config).
- **`CHANGELOG.md`** Keep a Changelog format-e. Ami ekhon porjonto kora kaj-gulo history hishebe likhe diyechi: `0.1.0` initial docs, `0.1.1` agent config, `0.2.0` rename ar Community. Notun kaj `[Unreleased]`-e ache. Categories-e duto extra: **Integrity** (hashing/contract change) ar **Decisions**.
- **`docs/decisions.md`**-e D1–D17 table. D7 chhara baki shob open.
- **`.agents/rules/60-changelog.md`** (always on), **`changelog-entry`** skill ar **`update-changelog`** workflow.

**Aager file-e ja bodlalam:** `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `INDEX.md`, `README.md`, plan, `finish-phase` ar `start-phase` workflow, `phase-report` skill ar `13-TESTING.md`-e notun file-er link ar changelog check boshiyechi. Ekhon theke agent prottek change-er shathe `[Unreleased]`-e line likhbe, ar shesh korar age changelog check korbe.

Duita notun decision tomar answer chai:

- **D16:** TypeScript. Proposal-e shudhu Node.js ar React likha, tai default TypeScript dhorechi, tumi onno kichu chaile bolo.
- **D17:** Branch protection ar required reviewer. Default hishebe `main` protected, ar "human review lagbe" talikar jinis tumi review korbe.
