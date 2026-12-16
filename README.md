# CLASH OF COMPANIES
**Build smarter. Grow greener. Win bigger.**
A competitive sustainable-business simulation game. Campaign concept for Hult International Business School × ISEP.

## Run it

```bash
npm install          # also generates the Prisma client
npm run setup        # creates the SQLite database (prisma/dev.db)
npm run dev          # http://localhost:3000
npm test             # engine test suite (vitest)
```

`.env` holds `DATABASE_URL="file:./dev.db"` (see `.env.example`). No paid APIs, no AI calls: every number is calculated by the deterministic engine.

## What's in the game

| Screen | What it does |
|---|---|
| Landing (`/`) | Animated psychedelic eco-city, Play / How to play / Leaderboard |
| Registration (`/play`) | Name, company, logo, university, industry (6), solo / create squad / join squad |
| Headquarters | Isometric company base: buildings level up with upgrades, cranes show construction, hedges and trees grow with ESG. Collectors fill with 🌿 Green Credits each quarter (tap to collect). Capital and credit storage bars, a build-crew counter and an AUDIT! button. Live quarter forecast |
| Audits | Instead of raiding, you audit. Browse targets (real players first, then labelled SIM companies) with **Next**, pick up to 3 audit teams (15 🌿 each, 2 audits a quarter), and watch the scan. Each area gives a ★ if you uncover a finding (bounty 30 or 15 🌿) or learn a best practice (target ≥ you + 10, giving +ESG next quarter). Also shows your audit log and a defense log of audits on you |
| 3D campus | Headquarters is a real-time 3D campus (three.js / react-three-fiber): a 24×24 map with sun and shadows, glass and metal materials, procedural grass, asphalt and rock textures, a reflective glacial lake, ridged snow-capped mountains, an instanced forest, clouds and fog. Drag to rotate, scroll to zoom, right-drag to pan. All assets are generated in code, so nothing is downloaded |
| Eco structures | **BUILD** mode: 10 plots (Community Park, Rainwater Harvesting, Reed-bed Wetland, EV Charging Hub, Solar Car-park Canopy, Compost Yard, Lean Process Lab, Credit Vault, Vertical Greenhouse, Eco Visitor Centre). Each is paid for with 🌿, upgrades to level 3 and plugs its effects into the deterministic engine |
| Practice Academy | Duolingo-style lesson path: 5 units, 10 lessons, 50 exercises (multiple choice, true/false, fill-the-blank, match pairs, put in order). 3 hearts per lesson, missed exercises come back at the end, stars, XP and a daily streak. Passing a lesson pays Green Credits (new progress only) |
| Finance | Income statement, cash and capex charts, cost breakdown, financial-score breakdown, balance sheet |
| Operations | Price, utilisation, energy contract, wages, community spend, suppliers, marketing, capital projects |
| Sustainability | ESG ring and radar, 8 indicators, "consequences lab" (engine-calculated fossil vs grid vs green vs solar), trends |
| Technology | 16 upgrades in 4 branches with cost, build time, financial and ESG benefits, dependencies |
| Challenges | 7 weekly challenges with progress, rewards and badges, plus 9 achievements |
| Leaderboard | Global podium, university and squad rankings, "why profit alone loses" comparison |
| ISEP Career Hub | Membership progress, downloadable and shareable credentials, demo mentors, career pathways |
| Green Ticket | After Q8, top 3 or a score of 65+ unlocks the pitch form (it can be auto-filled from game facts), then a trophy screen and a pitch download |

**Loop (8 quarters):** event → decisions and investments → end quarter → report (financials, impact, scores, rank) → next quarter.
**Base-building layer:** 2 build crews (at most 2 upgrades under construction at once). Green Credits come from the HQ collector (10 + ESG/5 per quarter) plus a collector per tech branch (6 × tier per active upgrade); storage is 300 + 50 per active upgrade. Credits pay for audits only, so the 50/50 scoring is unchanged.

**Score:** `FINAL = Financial × 0.5 + ESG × 0.5`, with both normalised from 0 to 100.

## The ISEP campaign

**Message (used everywhere):** "Every business is a sustainability business." **Promise:** "ISEP gets you ready for yours."

- All campaign copy, the three pillars (Knowledge, Connection, Purpose), membership facts and prize rules live in `src/engine/campaign.ts`. Change the wording there, not in pages.
- `/join` is the benefits and call-to-action page: message, sectors, pillars (emotive + rational), feelings, competition rules, membership facts, a 4-step journey (Play → Learn → Compete → Join) and the final CTA.
- **Leaderboard competition:** the top 3 *real* players (SIM companies are skipped by `prizeZone()`) win 1 free month of ISEP student membership. It's a *proposed* reward, subject to ISEP's approval, and is labelled that way.
- The message and CTA also show on the landing page, How to play, the in-game sidebar, the Career Hub, the Green Ticket results and the leaderboard banner.
- Fees come from the brief. Check them at https://www.isepglobal.org/membership/student/.

- **Look:** the campus is a floating island (`scenery="island"`, the default in `Base3D.tsx`; `scenery="valley"` keeps the older realistic alpine valley). On the landing page the island starts in the hero and sinks to the bottom of the screen as you scroll (`useSinkingIsland` in `Landing.tsx`). Links like `/play?tab=practice` open a specific game tab.

## Architecture

```
src/engine/          Pure, deterministic TypeScript — no React, no I/O
  types.ts           Strongly-typed data model
  data.ts            Industries, economics, 16 upgrades, 13 events, mentors
  finance.ts         Quarter simulation: demand, production limits, costs, profit, ESG metrics
  esg.ts             ESG sub-scores and weights
  scoring.ts         Financial score, net worth, 50/50 overall score
  upgrades.ts        Dependencies, status, aggregated effects
  modifiers.ts       Temporary event effects
  events.ts          Seeded event schedule (carbon tax guaranteed in Q4), availability, effect chips
  challenges.ts      Challenge definitions and progress
  achievements.ts    Achievements and credentials
  competitors.ts     Simulated demo competitors (deterministic trajectories, labelled SIM)
  base.ts            Green Credits: collectors, capacity, storage, collect()
  structures.ts      Eco structures: plots, costs, levels, effects
  layout.ts          Campus map: core slots, roads, truck loop (overlap-tested)
  lessons.ts         Practice Academy content
  practice.ts        Lesson unlocks, stars, XP, streak, credit rewards
  audit.ts           Audit targets (real or SIM), evaluation, stars, bounty, best-practice boost
  game.ts            Validated actions: createGame, setDecisions, buyUpgrade, operate, resolveEvent, endQuarter, advance, submitPitch, leaderboard
  sim.ts             Headless strategy bots used for balance tests
src/lib/             Client store (localStorage plus DB sync), Prisma client, persistence, sound synth, glossary
src/app/api/game     GET / POST / DELETE a game (server-side validation, then upsert of all models)
src/app/api/leaderboard  Real player companies from SQLite (with ESG sub-scores for audits)
src/app/api/audits   GET ?target=<companyId>: defense log of audits received
src/components/      UI (IsoBase isometric base, landing City SVG, tabs, modals, leaderboard)
prisma/schema.prisma User, Company, CompanyResources, GameRound, Upgrade, Achievement, Challenge, Audit
```

Every action goes through the engine and returns `{ ok, state } | { ok: false, error }`. You can't overspend, buy locked tech, drop below the minimum workforce, or push a score outside 0–100. If cash runs out after a loss, an emergency bridge loan (with interest) keeps values valid.

Balance (seeded bot runs across all industries): status quo ≈ 53, profit maximiser ≈ 32, balanced ≈ 78–89, green idealist ≈ 73–84.

## Demo vs. production

These parts are local demonstrations, and the UI labels them as such:
- **Competitors** are simulated (badge `SIM`). Real players who play on the same server appear on the leaderboard from the database.
- **Squads** that already exist are demo squads. Creating a squad is stored with the player.
- **Mentors** are demonstration profiles. The shortlist is kept on the device.
- **ISEP membership** shows *eligibility* only. No membership is issued.
- **Credentials** are game achievements, not accredited qualifications.

For production you would need:
1. Real authentication (e.g. university SSO) to replace demo registration.
2. A server-authoritative engine: run `endQuarter` on the server (the engine is already pure and portable) rather than trusting the client save.
3. A hosted database (Postgres): change the Prisma `provider` and `DATABASE_URL`.
4. An ISEP partner integration for membership, mentor matching and opt-in intro requests.
5. Moderation and storage for Green Ticket pitch submissions, plus an admin view.

## Online version (GitHub Pages)

Every push to `main` builds a static copy of the game and publishes it with GitHub Pages
(`.github/workflows/pages.yml`). Pages has no server, so that version saves progress in the
player's browser and the shared database leaderboard is off: the leaderboard shows the
simulated competitors plus the player. Run it locally with `npm run dev` for the database.
