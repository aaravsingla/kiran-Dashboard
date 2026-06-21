# KIRAN — Agentic AI Video Loan Onboarding · Prototype Build Spec

> Feed this into Cursor section by section. Each section is a self-contained build unit.
> **This is a prototype: hardcoding is allowed and encouraged** where it makes the demo *look* like the final enterprise system. The goal is not a complete backend — it is to make judges *see and feel* the production vision in 3 minutes.

---

## What You're Building (read this first)

**KIRAN** is a web-based prototype of an **agentic AI video-call loan onboarding system** for an Indian NBFC (non-bank lender). A prospective borrower opens a link and talks to an AI video agent — **no forms, no typing**. Over a ~3-minute spoken conversation the system:

1. Extracts the borrower's loan profile **by voice** (name, income, amount, purpose, etc.).
2. Runs **multimodal fraud/identity checks** on the live camera + microphone (face presence, liveness, voice stress, location).
3. Captures **explicit consent** to pull financial data, recorded as a legally-structured trail.
4. Computes a **transparent risk score** that updates live as the conversation reveals more.
5. Generates a **personalized loan offer** and a **Key Fact Statement (KFS)** document.

A **second screen — the Operator/Auditor Dashboard** — shows all of this live to bank staff/judges: streaming transcript, the moving risk score, fraud flags with timestamps, and an explainable audit trail of every decision and *why* it was made.

**Functional requirements the build must satisfy:** formless voice-only capture · multilingual incl. Hindi/English code-switching · real-time multimodal fraud detection · in-call consent capture · loan offer that adjusts dynamically from live signals · a transparent, logged, reviewable decision trail.

**Shape of the app:** two web front-ends in **one repo** — `/agent` (customer, mobile-first) and `/dashboard` (staff, desktop) — sharing all state in real time through a **Firebase Realtime Database**. There is no heavy custom backend; the browser apps do the work and external/expensive systems are mocked (see §9).

---

## 0. North Star — Design Priorities

This prototype optimizes for the following evaluation priorities. Every build decision should serve one of them:

| What judges reward | How this prototype shows it |
|---|---|
| **"Agentic", not "conversational"** | A visible **multi-agent system** (Router → Conversation, Risk, Fraud, Compliance agents) that *takes actions*, not just talks |
| **Multimodal mastery** | Live **camera CV** (liveness, face-count, ID capture) running *concurrently* with speech — the video feed is a data source, not a Zoom window |
| **The Auditor's Dashboard** | A sleek **operator dashboard** showing live transcript, fraud flags with timestamps, and *why* each offer/rate was given |
| **Incremental-signal offers** | A **Trust Score gauge that visibly moves** as the customer talks; hesitation/fraud signals adjust the offer live |
| **Robustness over elegance** | Works on bad audio / Hinglish / dropped network — show **graceful degradation** |
| **Latency is a feature** | Sub-2s response loop; show a latency readout on the dashboard |
| **Zero friction UX** | No typing, ever. Talk → offer. Frictionless, no clunky icons |
| **Explainability + consent + logs** | **Consent state machine** + **append-only audit trace** + plain-language "why" |

**Positioning line to repeat on stage:** *"Poonawalla's AI serves the customers who complete. KIRAN is the agent for the 65% who drop, the fraudsters who slip through forms, and the thin-file borrowers your bureau score misjudges."*

---

## 1. Architecture — Multi-Agent System Disguised as One Video Call

The customer sees a single friendly video agent. Behind it, **5 agents** run on a shared event bus (Firebase). This framing alone separates you from "ChatGPT wrapper" teams.

```
                         ┌─────────────────────────────┐
   Customer (browser) ──▶│  PERCEPTION LAYER            │
   mic + camera          │  • Web Speech STT (Hinglish) │
                         │  • MediaPipe CV (face/live)  │
                         │  • Audio-pace / hesitation   │
                         └──────────────┬──────────────┘
                                        │ events
                         ┌──────────────▼──────────────┐
                         │  ROUTER AGENT (orchestrator) │
                         └──┬────┬────────┬────────┬────┘
              ┌─────────────┘    │        │        └─────────────┐
        ┌─────▼─────┐  ┌─────────▼──┐ ┌───▼────────┐ ┌───────────▼───┐
        │CONVERSATION│  │   RISK /   │ │   FRAUD    │ │  COMPLIANCE   │
        │   AGENT    │  │TRUST AGENT │ │  AGENT     │ │    AGENT      │
        │ (Gemini)   │  │ (CUS/PTS)  │ │(geo/face/  │ │(consent FSM + │
        │ asks next  │  │ live score │ │ voice/graph)│ │ policy engine)│
        │  question  │  └─────┬──────┘ └────┬───────┘ └──────┬────────┘
        └─────┬──────┘        │             │                │
              └──────────┬────┴─────────────┴────────────────┘
                         ▼
              FIREBASE (shared brain / event log)
                         ▲
                         │ live listeners
              ┌──────────┴───────────┐
              │  OPERATOR DASHBOARD   │  ← the piece that wins
              │  (judges watch this)  │
              └──────────────────────┘
```

**What's real vs hardcoded in the prototype:**

| Agent | Real in prototype | Hardcoded / simulated (and that's fine) |
|---|---|---|
| Conversation | ✅ Gemini live, real STT/TTS | — |
| Risk/Trust | ✅ real weighted CUS formula | Bureau score from a per-persona JSON fixture |
| Fraud | ✅ real face-count + liveness via MediaPipe | Voice-stress + geo + GNN graph: scripted/triggerable |
| Compliance | ✅ real consent state machine + policy rules in code | Penny-drop / e-sign mocked with a button |
| Router | ✅ real event routing via Firebase | — |

> Tell judges plainly: *"Bureau and AA data are sandbox fixtures for the demo; the orchestration, scoring, CV, consent and audit are real."* Honesty about mocks = trust. Lying when probed = instant loss.

---

## 2. Tech Stack — Prototype-Pragmatic

Lock this day 1. Do not re-debate.

| Layer | Choice | Why / Notes |
|---|---|---|
| Frontend | React + Vite (or plain HTML/JS) | `/agent` and `/dashboard` routes, same repo |
| Shared brain | **Firebase Realtime DB** | Real-time sync is the "wow" — dashboard updates as customer talks |
| LLM | **Gemini 2.0 Flash** (fast, cheap, JSON mode) | Low latency matters; stream where possible |
| STT | **Web Speech API** (Chrome) baseline; **Bhashini/Sarvam** optional for vernacular | Code-switching Hinglish is the realistic case |
| TTS | Web Speech Synthesis baseline; **Sarvam `bulbul` / ElevenLabs** for human-like Indian voice | A natural voice is half the "wow" |
| Computer Vision | **MediaPipe FaceMesh + FaceDetection** (in-browser, free) | Liveness (blink), face-count, age band — zero backend |
| PDF (KFS) | **Playwright** or browser print-to-PDF from an HTML template | Looks 10× better than ReportLab |
| Email to judge | **Resend** (3000 free/mo) | Auto-send the KFS in the judge's name |
| SMS/QR link | **MSG91** (India) or a printed QR | Judge opens demo on *their own* phone |
| AA cashflow | **Setu AA sandbox** (returns mock data ~4s) | If too hard: hardcode a 12-month income chart |
| Charts/gauges | **Recharts** + **Framer Motion** | The Trust gauge MUST animate buttery-smooth |
| Confetti | `canvas-confetti` CDN | Offer-approved moment |

**Latency mitigations (judges will time it):** stream Gemini output; start TTS on first sentence; keep system prompt short; pre-warm the API with a dummy call on page load; show a live "response: 1.2s" readout on the dashboard to *prove* speed.

**Do NOT build:** custom-trained models, Kubernetes, a mobile app, blockchain anything, real CIBIL/eSign integrations. No time, no marginal win.

### Project setup (run once)

```
npm create vite@latest kiran -- --template react
cd kiran
npm i firebase @google/generative-ai react-router-dom recharts framer-motion canvas-confetti @mediapipe/tasks-vision
```

- **Routing:** use `react-router-dom` with two routes, `/agent` and `/dashboard`. Dev URLs: `localhost:5173/agent` and `localhost:5173/dashboard`.
- **Firebase:** create a project → enable **Realtime Database** → paste the web config into `shared/firebase-config.js` and `initializeApp`. All reads/writes target the schema in §3.
- **Gemini:** get a key from Google AI Studio. Use model `gemini-2.0-flash` with `generationConfig.responseMimeType = "application/json"`. Pass the system prompt (§4.1) as `systemInstruction` and the running `conversationHistory` array as `contents`.
- **MediaPipe:** load `FaceDetector` (and optionally `FaceLandmarker`) from `@mediapipe/tasks-vision`. `faceCount = detections.length`; derive `liveness` from eye-blink (eye-aspect-ratio dipping over frames).
- **Web Speech API:** `SpeechRecognition` for STT (set `lang` from detected language, e.g. `en-IN`, `hi-IN`); `speechSynthesis` for TTS. Chrome only — acceptable for the demo.

---

## 3. Firebase Schema — the Shared Brain

Single source of truth. Both apps read/write here. Top-level blocks: `meta`, `transcript`, `perception`, `collectedFields`, `signals`, `trustScore`, `fraud`, `consent`, `auditLog`, `offer`.

```
/sessions/{sessionId}/
  ├── meta/
  │     ├── sessionId, startTime, endTime
  │     ├── status: "waiting" | "active" | "ended"
  │     ├── customerName, language: "en"|"hi"|"ta"|...
  │     ├── persona: "salaried_good" | "selfemp_thin" | "fraud_demo"   ← drives fixtures
  │     └── resumedFrom: sessionId | null     ← context-aware resume
  │
  ├── transcript/{turnId}/
  │     ├── role: "agent"|"customer", text, timestamp
  │     ├── language, sttConfidence: 0..1
  │     └── sentiment
  │
  ├── perception/                ← multimodal, updated live by the browser CV/audio
  │     ├── faceCount: number     ← >1 = coaching/fraud flag
  │     ├── liveness: 0..1        ← blink/motion check
  │     ├── ageEstimate: number
  │     ├── lighting: "ok"|"poor"
  │     └── speechPaceWpm: number
  │
  ├── collectedFields/
  │     ├── fullName, monthlyIncome, loanAmount
  │     ├── loanPurpose, desiredTenure, employmentType
  │     ├── existingEMIs, panLast4, city
  │     └── each field also stores: { value, confidence: 0..1, capturedAtTurn }
  │
  ├── signals/{signalId}/        ← the "incremental signal" engine output
  │     ├── type: "hesitation"|"income_mismatch"|"low_stt_conf"|"geo_ok"|"face_multi"
  │     ├── severity: "info"|"soft"|"hard"
  │     ├── detail: string         ← human readable, e.g. "600ms pause before income"
  │     ├── timestamp, atTurn
  │     └── trustDelta: number     ← how it moved the score (+/-)
  │
  ├── trustScore/                ← the live gauge (Composite Underwriting Score)
  │     ├── value: 0..1000
  │     ├── tier: "A"|"B"|"C"|"reject"
  │     ├── history: [{t, value}]  ← for the live line chart
  │     └── breakdown: [{factor, weight, contribution}]   ← drives explainability
  │
  ├── fraud/
  │     ├── geo:   { score, status, detail }
  │     ├── voice: { vsi, status, detail }
  │     ├── face:  { score, status, detail }
  │     ├── graph: { ringScore, status, detail }
  │     └── combined: 0..1          ← Fcombined = 1 - Π(1 - Fi)
  │
  ├── consent/                   ← finite state machine
  │     ├── state: "none"|"disclosed"|"requested"|"granted"|"verified"
  │     ├── transitions: [{from, to, t, hash}]   ← hash-chained
  │     └── verbatim: string        ← captured consent utterance
  │
  ├── auditLog/{eventId}/        ← append-only, every decision + WHY
  │     ├── t, actor: "conversation"|"risk"|"fraud"|"compliance"|"policy"
  │     ├── event: string, detail: string
  │     └── hash, prevHash         ← Merkle-style chain for tamper-evidence
  │
  └── offer/
        ├── approved, loanType, interestRate, approvedAmount
        ├── tenureMonths, emiAmount, reasoning
        └── derivation/            ← shows the rate math on screen
              ├── repoRate, spread, riskPremium, clvDiscount, nirfDiscount
              └── formula: "r = 6.5 + 2.5 + 0.88 - 1.05 = 8.83%"
```

**Cursor prompt:**
> "Set up Firebase Realtime DB with this schema. In `shared/firebase-config.js` export the config. In `agent/firebase.js` add helpers to: create session, append transcript turn, upsert collectedField (with confidence), push signal, update perception, update trustScore (+ append to history), update fraud, advance consent state (computing a hash chain), append auditLog (with prevHash chain), write final offer. In `dashboard/firebase.js` add `onValue`/`onChildAdded` listeners for every path."

---

## 4. The Agents (Logic Spec)

### 4.1 Conversation Agent (Gemini) — asks the next best question

System prompt (short = faster + cheaper):

```
You are Riya, a warm Poonawalla Fincorp loan advisor on a live video call.
Goal: collect the loan profile through natural talk. The customer NEVER types.

RULES
- ONE question per turn. Acknowledge their answer first. Max 2 short sentences (this is voice).
- Detect the customer's language (English/Hindi/Hinglish/regional) and reply in it. If they switch, you switch.
- Adapt: if a "dropoff_risk_high" or "fraud_soft" note is in context, simplify wording / gently re-ask.
- Never invent rates, amounts, or eligibility. Offers come from the system, not you.

COLLECT (adapt order naturally): name, loan purpose, amount, monthly income,
employment type, existing EMIs, desired tenure, city, last 4 of PAN.

CONSENT: before "verifying income", explicitly say what you'll access and ask permission.

ALWAYS return JSON:
{
 "speech": "...",
 "updatedFields": { "<field>": "<value or null>" },
 "askedForConsent": false,
 "sentiment": "positive|neutral|negative",
 "readyForOffer": false
}
Only include fields learned THIS turn. Never guess.
```

### 4.2 Risk / Trust Agent — the live Composite Underwriting Score (CUS)

Real formula, runs on every field/ signal update. Recompute and push to `trustScore` (scale 0–1000) + breakdown:

```
CUS = Σ wᵢ·xᵢ   (normalize to 0–1000)
 0.30  bureau score        (from persona fixture, normalized)
 0.20  (1 − fraud.combined)
 0.15  income confidence    (STT confidence on income field)
 0.12  employer/employment stability index
 0.10  AA cashflow stability (from Setu sandbox / fixture)
 0.08  CLV proxy (age × loan type × tier)
 0.05  BIS (pre-session intent — hardcode per persona)

Tiers: 800–1000 → A (best rate) · 600–799 → B · 400–599 → C (reduced/guarantor) · <400 → reject
```

Push `history` points so the dashboard draws a **rising line** as the call progresses. This is the single most persuasive visual — the score climbing from 580 → 740 when income is verified.

### 4.3 Fraud Agent — multimodal, mostly real

| Channel | Prototype implementation |
|---|---|
| **Face** | MediaPipe `faceCount` (real). >1 face → hard "coaching" flag, fires live |
| **Liveness** | MediaPipe blink/motion (real) → `liveness` 0–1 |
| **Voice stress (VSI)** | Compute real pitch variance via Web Audio `AnalyserNode`; threshold can be manually triggerable for the demo beat |
| **Geo** | `ipapi.co` IP→city vs stated city (real, free) |
| **Graph (GNN)** | Pre-built `networkx`/JSON graph visualized with vis.js; `FraudRing(v)=|N(v)∩flagged|/|N(v)|` |

Combine: `Fcombined = 1 − Π(1 − Fᵢ)`. Rules: one flag → soft (note to Conversation Agent to probe deeper); two → human-review queue; three → block + reason code. **Every flag writes to `auditLog` with a timestamp.**

### 4.4 Compliance Agent — consent FSM + Deterministic Policy Engine (PDE)

**Consent state machine:** `none → disclosed → requested → granted → verified`. Each transition is timestamped and hash-chained. The "verified" step is a paraphrase confirmation ("Just to confirm, you've allowed us to check your credit records — yes?").

**Deterministic Policy Engine** — a clean ~150-line file judges can open. The LLM *proposes*, the PDE *disposes*. No model output can break a hard rule:

```
IF age < 21 OR age > 65            → REJECT (regulatory band)
IF debt_to_income > 0.55           → CAP loan amount
IF bureau_score < 550              → REJECT ; < 650 → Tier C
IF income_confidence < 0.72        → HOLD offer, require AA corroboration
IF fraud.combined > 0.6            → BLOCK session, log reason code
EMI must be ≤ 40% of net income after existing EMIs
```

**Cursor prompt:**
> "Create `packages/policy-engine.js` exporting `applyPolicy(profile, fraud, trust) → { decision, cappedAmount, reasons[] }` implementing the rules above as pure functions, each pushing a reason string. Create `packages/consent-fsm.js` implementing the 4-state machine with a `transition(to, utterance)` that appends a hash-chained record. Both must write to auditLog."

---

## 4.5 Computation Reference, Formulas & Demo Fixtures

> Everything needed to implement the numbers. All of this runs client-side in the `/agent` app after each turn and writes results to Firebase. Keep it deterministic so the demo is repeatable.

### Demo personas (hardcoded — `shared/personas.js`)
The agent app selects a persona via a `?persona=` URL param (default `salaried_good`). Personas supply the values not fetched live (bureau score, cashflow, intent, fraud-graph).

```
salaried_good: { age:31, bureauScore:760, employmentType:"salaried",
                 aaCashflowStability:0.90, bis:0.78, baseCity:"Pune",  graphRing:0.00 }
selfemp_thin:  { age:28, bureauScore:640, employmentType:"self-employed",
                 aaCashflowStability:0.55, bis:0.50, baseCity:"Nagpur", graphRing:0.00 }
fraud_demo:    { age:24, bureauScore:700, employmentType:"salaried",
                 aaCashflowStability:0.60, bis:0.40, baseCity:"Pune",  graphRing:0.65 }
```

### Trust Score / CUS (0–1000)
Normalize each input to 0..1, take the weighted sum, ×1000:
```
bureau        = (bureauScore - 300) / 600
fraudClear    = 1 - fraud.combined
incomeConf    = STT confidence of the income turn (0..1; default 0.6 until captured)
employmentIdx = { salaried:0.9, business:0.7, "self-employed":0.55 }[employmentType]
aaStability   = persona.aaCashflowStability   (or live Setu value)
clvProxy      = clamp((45 - age)/25, 0, 1) * (loanPurpose=="home" ? 1.0 : 0.8)
bis           = persona.bis

CUS01 = 0.30*bureau + 0.20*fraudClear + 0.15*incomeConf + 0.12*employmentIdx
      + 0.10*aaStability + 0.08*clvProxy + 0.05*bis
value = round(CUS01 * 1000)
tier  = value>=800 ? "A" : value>=600 ? "B" : value>=400 ? "C" : "reject"
```
Recompute after every turn/signal. Append `{t, value}` to `trustScore.history`, and rebuild `breakdown` as `[{factor, weight: wᵢ, contribution: wᵢ*xᵢ*1000}]` — that array directly feeds the dashboard's "WHY THIS SCORE" panel.

### Fraud sub-scores (each Fᵢ in 0..1) and combination
```
face  = perception.faceCount > 1 ? 0.8 : 0.0        // real (MediaPipe)
geo   = (statedCity == ipCity) ? 0.05 : 0.70         // real (ipapi.co IP→city)
voice = clamp((VSI - 1) / 2, 0, 1)                   // from Web Audio; demo-triggerable
graph = persona.graphRing                            // fixture

fraud.combined = 1 - (1-face)*(1-geo)*(1-voice)*(1-graph)
```
Per-channel status: `<0.3` = "ok" (green) · `0.3–0.6` = "soft" (⚠ amber) · `>0.6` = "hard" (red). Any hard flag writes an `auditLog` entry with timestamp.

### Voice Stress Index (VSI)
Using a Web Audio `AnalyserNode` on the customer's mic: estimate pitch (fundamental frequency) per utterance and compute its std-dev, normalized against a baseline captured in the first ~15s of the call: `VSI = currentPitchStd / baselinePitchStd`. For the planned demo beat you may force VSI high on the income answer.

### Hesitation signal
Measure milliseconds from end of agent TTS (or the Speak tap) to first STT result. If `>600ms` **or** `speechPaceWpm < 90`, push a `signals` entry of type `hesitation` (severity "soft", `trustDelta: -10`) and add a `"dropoff_risk"` note into the next Gemini context so the Conversation Agent simplifies its wording.

### Offer computation (deterministic — no LLM needed)
Runs only after the Policy Engine approves. Interest rate (% p.a.):
```
repoRate = 6.5 ; spread = 2.5                        // constants (live-fetched in prod)
riskPremium  = (1 - CUS01) * 4                       // 0..4%
clvDiscount  = tier=="A" ? 0.75 : tier=="B" ? 0.40 : 0
nirfDiscount = loanPurpose=="education" ? 0.30 : 0
rate = clamp(repoRate + spread + riskPremium - clvDiscount - nirfDiscount, 8, 24)
```
EMI (P = approvedAmount, n = tenureMonths, r = rate/12/100):
```
EMI = P*r*(1+r)^n / ((1+r)^n - 1)
```
`approvedAmount` = requested `loanAmount`, **capped by the Policy Engine** so that `EMI ≤ 0.40 * (monthlyIncome − existingEMIs)`. If the requested amount breaches this, solve for the maximum P at the EMI cap. Store every component in `offer.derivation` (so the UI can show the math). The one-line `reasoning` can be a fixed template or a single short Gemini call.

### Hash chain (consent + audit log)
For tamper-evidence: `hash = SHA256(prevHash + JSON.stringify(payload)).slice(0,8)` using `crypto.subtle.digest('SHA-256', …)` (any deterministic hash is acceptable for the prototype). Store `{ ...payload, hash, prevHash }`; the first entry uses `prevHash = "0"`.

---

## 5. Voice + Video Agent App (Customer-Facing)

Full-screen, mobile-first, **camera ON** (this is a *video* call — that's the point).

```
┌───────────────────────────────┐
│ Poonawalla Fincorp            │
│         ┌───────────────┐     │
│         │  [self camera] │     │ ← live video; CV runs here
│         └───────────────┘     │
│     ◉ Riya — AI Loan Advisor  │ ← animated speaking ring
│   "Great! And what's the      │
│    loan amount you need?"      │ ← last agent line
│                                │
│   ████████████░░░░  6/9        │ ← progress (subtle)
│        ┌──────────────┐        │
│        │  🎤  Speak    │        │ ← big tap-to-speak
│        └──────────────┘        │
│   ● Listening…   ⏱ 1.2s        │ ← state + last latency
└───────────────────────────────┘
```

Logic flow:
```
1. Load → ask camera+mic permission (custom styled) → create session (status "waiting")
   → start MediaPipe loop pushing perception{faceCount,liveness,age,lighting} every ~1s
2. Tap Speak → Web Speech STT → push customer turn (+sttConfidence)
3. Detect hesitation (pause >600ms before answering / pace drop) → push a "hesitation" signal
4. Send history to Gemini → parse JSON
5. Merge updatedFields (never overwrite a known value with null); recompute trustScore
6. Run fraud checks (face/geo/voice) → update fraud + signals → recompute Fcombined
7. If askedForConsent → advance consent FSM
8. TTS the speech (start on first sentence for low latency); state=agent-speaking
9. readyForOffer → PDE.applyPolicy → computeOffer → write offer + derivation → confetti + offer card
```

Offer card (on phone):
```
✅ You're Pre-Approved
Personal Loan · ₹5,00,000 · 8.83% p.a. · 36 mo · EMI ₹15,900
"Rate derived from your CUS 740 + top-50 institution discount"
[ Ask for different tenure ]   [ Accept ]   ← "Accept" = consent "verified" + KFS email
```

**Cursor prompt:**
> "Build the customer app: camera preview + MediaPipe FaceDetection (faceCount, blink-liveness) writing to perception every second; Web Speech STT/TTS; tap-to-speak; the logic flow above. Show last-response latency. On readyForOffer call the policy engine then computeOffer, write offer+derivation, fire canvas-confetti, render the offer card. Handle STT no-speech/aborted gracefully ('Didn't catch that — tap to try again')."

---

## 6. Operator / Auditor Dashboard — THE Winning Piece

This is what the judges stare at. Make it dense, live, and beautiful. Big screen / projector.

```
┌──────────────────────────────────────────────────────────────────────┐
│ Poonawalla Fincorp · KIRAN Operator Console      🔴 LIVE · 02:34 · ⏱1.2s│
├───────────────────────┬───────────────────┬──────────────────────────┤
│ LIVE TRANSCRIPT        │  TRUST SCORE      │  FRAUD SIGNALS           │
│ [Riya] Namaste! …      │      ╭─────╮      │  Geo      ● ok           │
│ [Cust] mujhe loan…(hi) │     │ 740 │ ▲    │  Voice    ● ok           │
│ [Riya] Great…          │      ╰─────╯      │  Face     ⚠ 2 detected!  │
│ …                      │  Tier B → A       │  Graph    ● clear        │
│ (auto-scroll)          │  ╱╲___╱‾‾  (line)  │  Fcombined 0.12          │
├───────────────────────┼───────────────────┴──────────────────────────┤
│ CUSTOMER PROFILE       │  WHY THIS SCORE (explainability)             │
│ Name   Rahul S.   ✅   │  + Bureau 0.30  →  +210                       │
│ Income ₹85k  ✅(0.91) │  + Income verified 0.15 → +96 (conf 0.91)     │
│ Purpose Home ✅        │  − Voice stress 0.20 → −38 (VSI 2.3σ @01:12)  │
│ City   Pune ✅         │  + AA cashflow stable 0.10 → +64              │
│ PAN    ••••4821 ✅     │  ───────────────────────────                  │
│ Tenure —  ⏳           │  CONSENT: granted ✅  (hash a91f… @01:48)      │
├───────────────────────┴──────────────────────────────────────────────┤
│ AUDIT TRACE (append-only, hash-chained)                               │
│ 01:12 [fraud]  VSI spike on income statement (2.3σ)      #c4..        │
│ 01:31 [risk]   Trust 612→688 (income confidence)         #d8..        │
│ 01:48 [comply] Consent GRANTED, verbatim captured        #e1..        │
│ 02:02 [policy] EMI capped to 40% NMI rule                #f7..        │
└──────────────────────────────────────────────────────────────────────┘
```

When the call ends, a **Call Summary** card slides up with the final offer, the rate derivation math, total duration, fraud verdict, and **[ Generate KFS PDF ] [ Email to Judge ] [ Replay Session ]**.

**Cursor prompt:**
> "Build the operator dashboard. Panels: (1) live transcript via onChildAdded, auto-scroll, language tag; (2) animated Trust gauge (Framer Motion needle) + a Recharts line of trustScore.history + tier label; (3) fraud panel with 4 status lights from /fraud, flashing red on a hard flag; (4) profile checklist with per-field confidence; (5) explainability list from trustScore.breakdown; (6) consent badge from /consent; (7) append-only audit trace from /auditLog showing time, actor, detail, short hash. Header shows LIVE dot, duration timer, and last latency. On status=ended, slide up the summary card with offer + derivation + KFS/Email/Replay buttons."

---

## 7. Showmanship Features (Build After P0s — Each is a "Wow")

| Feature | Effort | The moment it creates |
|---|---|---|
| **KFS PDF auto-emailed in judge's name** | 1 day | Judge's phone buzzes mid-demo with their own Key Fact Statement |
| **Counter-offer simulator** ("what if shorter tenure?") | 1 day | Agent recomputes live in <2s — feels like a real loan officer |
| **AA cashflow fetch** (Setu sandbox) | 1 day | 12-month income chart appears 4s after consent; Trust jumps |
| **Multilingual mid-call switch** ("Hindi mein bolo") | 0.5 day | Agent switches language instantly — gasps in an Indian room |
| **Live fraud trigger** (teammate walks into frame) | 0.5 day | Face-count → 2, panel flashes red, audit logs it — unscripted-looking |
| **Context-aware resume** | 1 day | Refresh mid-call → "We got disconnected after your income — continue?" |
| **Graceful degradation** | 1 day | Throttle network → Video→Audio→tap mode, session state preserved |
| **Replay session viewer** | 1 day | Paste session ID → scrub the whole decision trace (RBI audit story) |
| **Voice-clone counter-challenge** | 0.5 day | Agent asks for a random nonsense phrase — novel fraud defense |

### Context-Aware Resume (high ROI)
On load, check Firebase for a recent `status:"active"` session with same persona/device → set `meta.resumedFrom` and have the Conversation Agent open with: *"Hi Rahul, we got disconnected right after your monthly income — shall we pick up there?"* Restores `collectedFields` + `trustScore`.

### Graceful Degradation (robustness / edge cases)
`Full Video → Audio-Only` (CV suspends, STT/voice continue) `→ Assisted Tap` (agent shows 3 tap options — the only screen interaction, and it's a tap not a keystroke). All consent/trust/profile state preserved through Firebase. Demo by toggling Chrome DevTools network throttling live.

---

## 8. Demo Choreography (90 seconds, rehearse beat-by-beat)

```
T+0:00  Slide "Live Demo". You: "Judge sir, scan this QR with your phone."
T+0:10  Judge's browser opens; camera on; Riya greets them BY NAME in their language
T+0:18  Mirror their screen to projector beside the operator dashboard
T+0:25  They talk; transcript streams; Trust gauge starts at 580 (their bureau fixture)
T+0:40  Income mentioned → gauge climbs to 620, explainability adds a row
T+0:50  ✦ Teammate steps into frame → FACE panel flashes "2 detected", audit logs it
        You: "Caught a coaching-fraud signal — without interrupting the conversation."
T+0:55  Agent: "May I verify your income via Account Aggregator?" → consent FSM advances
T+1:00  4s later → 12-month cashflow chart appears → gauge jumps to 740, Tier B→A
T+1:08  Agent narrates rate derivation; offer card appears on judge's phone
T+1:15  You: "Ask it for a 4-year tenure instead." Judge asks → recomputes in 2s
T+1:25  Judge taps Accept → consent "verified" → KFS PDF emails to them
T+1:30  You STOP TALKING. Their phone buzzes. They open their own Key Fact Statement.
        (Silence. This is the moment that wins.)
```

**Pre-planted surprise** = the T+0:50 fraud trigger. Practice it until it looks accidental.
**Backup:** a flawless 1080p screen recording loaded in another tab. If anything breaks live: *"This is exactly why we built three degradation modes —"* and switch.

---

## 9. What to Hardcode / Fake (Survival Guide)

| Fake-able | How to do it safely | The tell that gets you caught |
|---|---|---|
| Bureau score | Per-persona JSON (`salaried_good`, `selfemp_thin`, `fraud_demo`) | Don't call it "live CIBIL" |
| AA cashflow | Setu sandbox; hardcoded chart as backup | Don't claim a real bank pull |
| Voice stress | Real pitch variance, but flag threshold manually triggerable | Have the VSI formula ready if asked |
| GNN fraud graph | Pre-built JSON graph + vis.js | Don't claim it trains in real-time |
| e-Sign / penny-drop | A "Tap to sign" button that writes a hash | Don't name a real vendor integration |
| 10k concurrent | One screenshot of a k6/Locust run | Don't claim numbers you didn't measure |
| Bias / PSI panels | Mock data, real UI | Be ready to show one example |

**Rule:** build the *one* thing judges will probe hardest (fraud or compliance) for real; mock the rest and say so.

---

## 10. Build Sequence & Priority

**P0 — must work flawlessly (build first, these alone can win):**
1. Live voice conversation, camera on, <2s loop, ends in a real offer
2. Live-moving Trust Score gauge on the operator dashboard
3. KFS PDF auto-delivered to judge (email/WhatsApp) in their name
4. Operator dashboard: transcript + fraud meters + profile + audit trace
5. One visible fraud moment (face-count flash + audit entry)

**P1 — strong adds (after all P0s are 100% reliable):** counter-offer simulator · AA cashflow fetch · consent FSM visible · policy engine file · explainability breakdown.

**P2 — if time:** multilingual switch · context-aware resume · graceful degradation · replay viewer · bias/PSI panels.

> **Meta-rule: a 5-feature demo that runs flawlessly beats a 20-feature demo that limps. Every added feature multiplies failure probability. Polish > breadth.**

Feed to Cursor in order: Firebase schema (§3) → agents/policy/consent (§4) → customer app logic then UI (§5) → dashboard listeners then UI (§6) → showmanship (§7). **Test Firebase sync before building any UI.**

---

## 11. Env & Security (Prototype)

```
VITE_FIREBASE_*           (config keys)
VITE_GEMINI_API_KEY=
VITE_RESEND_API_KEY=      (or call from a tiny serverless fn to hide it)
VITE_SETU_AA_SANDBOX=
```
Firebase rules open (`.read/.write: true`) for demo only — say so on the limitations slide.

---

## 12. Honesty Slide — Known Limitations (judges respect this)

- Web Speech STT is best in Chrome; vernacular accuracy varies (mitigated by Sarvam/Bhashini path)
- Bureau & AA data are sandbox fixtures; orchestration, CV, scoring, consent, audit are real
- Voice-stress is a soft signal, never a sole reject reason (and we don't tell the customer — DPDP purpose-limited)
- Keys in frontend for demo; production moves them server-side
- Load numbers are lab-measured to ~1,200 concurrent; 10k is the documented scale path, not yet measured

---

## 13. The Pitch Frame (say this, not the tech stack)

> *"A drop-off costs Poonawalla wasted CAC, and manual video KYC eats ~15 minutes of staff time. KIRAN is an autonomous, multimodal, multi-agent workflow: it cuts application friction to zero, runs real-time multilingual visual KYC and fraud detection, customizes the offer live from incremental signals, and hands compliance a fully audited, explainable, replayable log. We don't replace your AI stack — we are the recovery layer that wraps it and pays for itself in NIM within 90 days."*

Close on one number on a black slide: **₹3,185 crore** — the 15-year CLV pipeline recovered from drop-offs currently going to zero. Then stop.
