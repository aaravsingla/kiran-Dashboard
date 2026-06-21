# KIRAN — Operator / Auditor Dashboard App · Build Spec

> Self-contained build spec. You can build the entire dashboard app from this file alone.
> This is a **prototype** for a flawless live demo. The dashboard is the piece judges stare at, so it must be **dense, live, and beautiful**.

---

## 1. What You're Building

A **desktop web dashboard** for bank staff (and hackathon judges) that visualizes a live loan-onboarding video call **in real time**. A separate **Customer app** (built by your teammate) runs an AI voice agent with a borrower and writes everything it does into a **Firebase Realtime Database**. **Your dashboard only reads from Firebase** and renders it beautifully as it streams in:

- Live conversation transcript
- A **Trust Score gauge that visibly moves** (0–1000) + a rising line chart
- **Fraud signal panel** (geo / voice / face / graph) that flashes red on a hard flag
- Customer profile checklist filling in field by field
- **"Why this score"** explainability breakdown
- Consent status + an append-only, hash-chained **audit trace**
- On call end: a **summary card** with the offer, the rate math, and buttons to **generate a KFS PDF**, **email it to the judge**, and **replay the session**

**You do not build the customer app or the AI logic.** You are a **read-only viewer** of the Firebase schema in §4 (plus two small writes: emailing the KFS and marking it sent). If your teammate writes the schema correctly, your dashboard lights up automatically.

**Tech:** React + Vite, Firebase Realtime DB (listeners), Recharts (charts), Framer Motion (gauge animation), Resend (email), browser print-to-PDF (KFS).

---

## 2. Setup

```
npm create vite@latest kiran-dashboard -- --template react
cd kiran-dashboard
npm i firebase recharts framer-motion
```

- Single-page app at the root route, runs at `localhost:5173` (run on a different port than the customer app if local: `npm run dev -- --port 5174`).
- Optional replay route via query param: `?session=session_123` loads a past session read-only.
- `.env`:
```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_DATABASE_URL=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
VITE_RESEND_API_KEY=          # optional, for KFS email
```
> **The Firebase config MUST point to the same Firebase project as the Customer app.** That shared project is the only connection between the two apps (see connector spec).

---

## 3. Active-Session Selection

The dashboard auto-follows the live call:
```
1. Listen to /sessions (last 5 by startTime, descending).
2. Auto-select the session whose meta.status == "active".
3. If none active, show the most recent "ended" session (or "Waiting for call…").
4. Provide a small dropdown to manually switch sessions.
5. When the selected session's status becomes "ended", freeze live timers and slide up the summary card.
```
A duration timer ticks every second while `status=="active"` (start from `meta.startTime`).

---

## 4. Firebase Schema — What You Read (THE CONTRACT)

This is the shared contract written by the Customer app. **You only read these** (except §6 KFS writes). Everything is under `/sessions/{sessionId}/`. Use `onChildAdded` for append lists (transcript, signals, auditLog) and `onValue` for the rest.

```
/sessions/{sessionId}/
  ├── meta/        sessionId, startTime, endTime, status:"waiting"|"active"|"ended",
  │                customerName, language, persona, resumedFrom
  ├── transcript/{turnId}/   role:"agent"|"customer", text, timestamp, language,
  │                          sttConfidence:0..1, sentiment
  ├── perception/  faceCount, liveness:0..1, ageEstimate, lighting:"ok"|"poor", speechPaceWpm
  ├── collectedFields/<name>/  { value, confidence:0..1, capturedAtTurn }
  │                fields: fullName, monthlyIncome, loanAmount, loanPurpose, desiredTenure,
  │                        employmentType, existingEMIs, panLast4, city
  ├── signals/{signalId}/    type, severity:"info"|"soft"|"hard", detail, timestamp, atTurn, trustDelta
  ├── trustScore/  value:0..1000, tier:"A"|"B"|"C"|"reject",
  │                history:[{t,value}], breakdown:[{factor,weight,contribution}]
  ├── fraud/       geo:{score,status,detail}, voice:{vsi,status,detail},
  │                face:{score,status,detail}, graph:{ringScore,status,detail}, combined:0..1
  ├── consent/     state:"none"|"disclosed"|"requested"|"granted"|"verified",
  │                transitions:[{from,to,t,hash}], verbatim
  ├── auditLog/{eventId}/  t, actor:"conversation"|"risk"|"fraud"|"compliance"|"policy",
  │                        event, detail, hash, prevHash
  └── offer/       approved, loanType, interestRate, approvedAmount, tenureMonths, emiAmount,
                   reasoning, accepted:bool, kfsSentAt:ISO|null (you write this),
                   derivation:{repoRate,spread,riskPremium,clvDiscount,nirfDiscount,formula}
```

**Status color convention** (used across panels): `ok` = green · `soft` = amber ⚠ · `hard` = red 🔴.

**Cursor prompt:**
> "Create `firebase.js`: init Firebase from env. Export `listenSessionsIndex(cb)` (last 5 by startTime), and per-session listeners `onMeta`, `onTranscript` (onChildAdded), `onPerception`, `onFields`, `onSignals` (onChildAdded), `onTrust`, `onFraud`, `onConsent`, `onAudit` (onChildAdded), `onOffer`. Also `markKfsSent(sessionId)` which writes `offer.kfsSentAt`. Each listener returns an unsubscribe fn so switching sessions detaches old ones."

---

## 5. UI Spec — Panels

Dense grid layout on a big screen / projector.

```
┌──────────────────────────────────────────────────────────────────────┐
│ Poonawalla Fincorp · KIRAN Operator Console      🔴 LIVE · 02:34 · ⏱1.2s│  ← header
├───────────────────────┬───────────────────┬──────────────────────────┤
│ LIVE TRANSCRIPT        │  TRUST SCORE      │  FRAUD SIGNALS           │
│ [Riya] Namaste! …      │      ╭─────╮      │  Geo      ● ok           │
│ [Cust] mujhe loan…(hi) │     │ 740 │ ▲    │  Voice    ● ok           │
│ [Riya] Great…          │      ╰─────╯      │  Face     🔴 2 detected! │
│ (auto-scroll)          │  Tier B → A       │  Graph    ● clear        │
│                        │  ╱╲___╱‾‾  (line) │  Fcombined 0.12          │
├───────────────────────┼───────────────────┴──────────────────────────┤
│ CUSTOMER PROFILE       │  WHY THIS SCORE (explainability)             │
│ Name   Rahul S.   ✅   │  + Bureau 0.30  →  +210                       │
│ Income ₹85k ✅(0.91)  │  + Income verified 0.15 → +96 (conf 0.91)     │
│ Purpose Home ✅        │  − Voice stress 0.20 → −38 (VSI 2.3σ @01:12)  │
│ City   Pune ✅         │  + AA cashflow stable 0.10 → +64              │
│ PAN    ••••4821 ✅     │  ────────────────────────────                 │
│ Tenure —  ⏳           │  CONSENT: granted ✅ (hash a91f… @01:48)       │
├───────────────────────┴──────────────────────────────────────────────┤
│ AUDIT TRACE (append-only, hash-chained)                               │
│ 01:12 [fraud]  VSI spike on income statement (2.3σ)      #c4..        │
│ 01:31 [risk]   Trust 612→688 (income confidence)         #d8..        │
│ 01:48 [comply] Consent GRANTED, verbatim captured        #e1..        │
│ 02:02 [policy] EMI capped to 40% NMI rule                #f7..        │
└──────────────────────────────────────────────────────────────────────┘
```

| Panel | Source path | Behavior |
|---|---|---|
| **Header** | `meta` | LIVE dot when active, duration timer, latency (from latest transcript turn gap or a `meta.lastLatencyMs` if provided) |
| **Transcript** | `transcript` (onChildAdded) | Color-coded bubbles (agent=blue, customer=gray), language tag, auto-scroll to newest |
| **Trust gauge** | `trustScore.value/tier` | **Framer Motion needle** animating to the value; tier label; show "B → A" when tier upgrades |
| **Trust line** | `trustScore.history` | Recharts line chart rising over time |
| **Fraud panel** | `fraud.*` | 4 status lights; **flash red + shake on any `hard`**; show `combined` |
| **Profile** | `collectedFields` | Checklist: ✅ when present (show confidence), ⏳ when null; progress % |
| **Explainability** | `trustScore.breakdown` | List each factor with its ± contribution; color by sign |
| **Consent badge** | `consent.state` + last transition | Badge + short hash + timestamp |
| **Audit trace** | `auditLog` (onChildAdded) | Append rows: time, actor (color-coded), detail, short hash |

**Cursor prompt:**
> "Build the dashboard grid per the spec. Transcript via onChildAdded with auto-scroll. Trust gauge as a Framer Motion animated needle + Recharts line of history. Fraud panel with 4 lights using the ok/soft/hard color convention, flashing red on hard. Profile checklist with per-field confidence and a progress bar. Explainability list from breakdown (green for +, red for −). Consent badge from consent.state. Append-only audit trace from auditLog. Header with LIVE dot + duration timer."

---

## 6. Call-End Summary, KFS PDF, Email & Replay

When `meta.status` becomes `"ended"` (or `offer.accepted` becomes true), slide up a full-width **Summary Card**:

```
📊 CALL SUMMARY   ·  Duration 4m12s · Turns 11 · Sentiment Positive · Fraud: CLEARED
┌──────────────────────────────────────────────────────────────┐
│ 🏦 LOAN OFFER                                                 │
│ Personal Loan · ₹5,00,000 · 8.83% p.a. · 36 mo · EMI ₹15,900  │
│ Rate: 6.5 + 2.5 + 0.88 − 1.05 = 8.83%   (from offer.derivation)│
│ "Approved on strong income and verified cashflow."            │
└──────────────────────────────────────────────────────────────┘
[ Generate KFS PDF ]   [ Email to Judge ]   [ Replay Session ]
```

- **Generate KFS PDF:** render an HTML "Key Fact Statement" template (lender name, borrower name from `meta.customerName`, all offer fields + derivation, date, a mock signature/hash line) and trigger `window.print()` to a PDF, or open it in a print-ready view.
- **Email to Judge:** POST the rendered KFS to **Resend** (`onboarding@resend.dev` sender for the demo) to a configured judge address; on success call `markKfsSent(sessionId)` (writes `offer.kfsSentAt`).
  - This is the **cross-app moment**: when the judge taps **Accept** on the Customer app, `offer.accepted` flips true → your dashboard can auto-fire the email so the judge's phone buzzes with their own KFS. (Auto-fire is optional; a manual button is the safe fallback.)
- **Replay Session:** load `?session={id}` read-only and re-render every panel from stored data, scrubbing the audit trace in order — the "RBI audit replay" story.

**Cursor prompt:**
> "Add a Summary Card shown on status=ended: render offer + derivation.formula + reasoning. Button 'Generate KFS PDF' renders an HTML KFS template and calls window.print(). Button 'Email to Judge' POSTs to Resend and then calls markKfsSent(). Optionally auto-email when offer.accepted becomes true. Add a replay mode that reads ?session=ID and renders all panels read-only."

---

## 7. Polish

- Blinking red **LIVE** badge while active; gray when ended.
- Transcript timestamps on hover; sentiment emoji per turn.
- Field checklist: smooth ✅/⏳ transitions; animate the progress bar.
- Duration timer freezes on end.
- Show a skeleton/"Waiting for call…" state, not a blank page, before a session is active.
- Responsive down to a laptop screen; optimized for projector contrast (dark theme, one accent color).

---

## 8. Build Order & Acceptance

**P0 (must be flawless):**
1. Auto-detect the active session and stream the transcript live.
2. Trust gauge + line moving as `trustScore` updates.
3. Fraud panel flashing red on a hard flag.
4. Profile checklist + audit trace filling in.

**Acceptance test (with a mock):** if the customer app isn't ready yet, **manually create a session in the Firebase console** matching §4 and edit values — your panels must update live. This proves the contract works independent of your teammate's timing.

**P1:** explainability breakdown · consent badge · summary card + KFS PDF.
**P2:** email-to-judge + auto-fire on accept · replay mode.

> **Meta-rule: a flawless live console beats extra panels that lag. Polish > breadth.**

---

## 9. Known Limitations (own them)
- Read-only mirror; all intelligence lives in the customer app.
- Firebase rules are open for the demo (lock down in production).
- Email needs a Resend key; KFS PDF works offline via print.
- Latency shown is approximate unless the customer app writes `meta.lastLatencyMs`.
