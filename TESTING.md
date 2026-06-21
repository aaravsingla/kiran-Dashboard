# Testing the KIRAN Dashboard

## Quick Start - Testing with Mock Data

Your Firebase database now has a complete mock session with all features populated!

### 1. Start the Development Server

```bash
npm run dev
```

### 2. Open the Dashboard

Your dev server is running on: **http://localhost:5176**

Visit: `http://localhost:5176?session=demo_session_001`

You should see the complete dashboard with:
- ✅ Live transcript (11 turns)
- ✅ Trust score gauge (742 / Tier B)
- ✅ Trust score history chart
- ✅ Fraud signals panel (all green/ok status)
- ✅ Customer profile (9/9 fields filled)
- ✅ Explainability breakdown
- ✅ Consent tracking
- ✅ Audit log (8 entries)
- ✅ Summary card with loan offer
- ✅ KFS PDF generator button
- ✅ Email to Judge button

---

## Testing Different Scenarios

Edit `scripts/mockData.json` and re-run `npm run seed` to test different scenarios:

### Test Active/Live Mode
Change:
```json
"status": "ended"  →  "status": "active"
```
The header will show a blinking "LIVE" indicator and the timer will count up.

### Test Fraud Alert
Change any fraud signal to "hard":
```json
"face": {
  "status": "ok"  →  "status": "hard",
  "detail": "2 faces detected at 01:12"
}
```
You'll see red pulsing "HARD FRAUD FLAG" in the header and the fraud panel will shake.

### Test Auto-Email (Cross-App Moment)
1. Uncomment lines 363-367 in `src/components/SummaryCard.jsx`
2. Set a test email on line 351: `const [judgeEmail, setJudgeEmail] = useState("your@email.com");`
3. Add your Resend API key to `.env`
4. Change in `mockData.json`:
```json
"accepted": false  →  "accepted": true
```
The dashboard will auto-send the KFS email when it detects the offer was accepted.

---

## Seeding Commands

```bash
# Seed mock data to Firebase
npm run seed

# Edit the mock data first
nano scripts/mockData.json
npm run seed
```

---

## Features to Test

### 1. Summary Card (appears when call ends)
- **Stat chips**: Duration, turn count, sentiment, fraud verdict
- **Offer display**: Amount, rate, tenure, EMI
- **Rate derivation**: Shows the formula breakdown
- **Three action buttons**:
  - 📄 Generate KFS PDF (opens print dialog)
  - ✉ Email to Judge (shows input, sends via Resend)
  - ↩ Replay Session (opens in new tab)

### 2. Trust Score Gauge
- Needle animation from 0 to 742
- Tier badge (A/B/C colors)
- Line chart showing history over time
- Breakdown showing factor contributions (+/−)

### 3. Fraud Signals
- Four indicators: Geo, Voice, Face, Graph
- Status lights: ● green (ok), ⚠ yellow (soft), 🔴 red (hard)
- Shake animation on hard fraud
- Combined fraud score at bottom

### 4. Customer Profile
- Progress bar (9/9 fields)
- Confidence % for each field
- Turn number when captured
- Checkmarks for filled fields

### 5. Consent Tracking
- State badge with color coding
- Transition history with hash chain
- Verbatim quote capture

### 6. Audit Log
- Actor-colored events
- Timestamp, event, detail, hash
- Scrollable history
- Append-only ledger

---

## Creating Additional Mock Sessions

To add more sessions, copy the `demo_session_001` block in `mockData.json` and:

1. Change the key: `"demo_session_002"`
2. Update `meta.sessionId`: `"demo_session_002"`
3. Update customer name, amounts, dates, etc.
4. Run `npm run seed`
5. Visit: `http://localhost:5176?session=demo_session_002`

---

## Troubleshooting

### Dashboard shows "Loading session data…"
- Check Firebase console: https://console.firebase.google.com
- Navigate to Realtime Database → Data tab
- Verify `sessions/demo_session_001` exists

### "Failed to fetch" or network errors
- Check `.env` has correct `VITE_FIREBASE_DATABASE_URL`
- Restart dev server after editing `.env`: `npm run dev`

### Email button not working
- Add Resend API key to `.env`: `VITE_RESEND_API_KEY=re_xxxx`
- Get free key at: https://resend.com (3,000 emails/month)
- Restart dev server

---

## Manual Import (Alternative Method)

If the seed script fails, you can manually import via Firebase Console:

1. Go to: https://console.firebase.google.com
2. Select your project: `kiran-d0fac`
3. Click "Realtime Database" in left sidebar
4. Click the ⋮ menu → "Import JSON"
5. Upload: `scripts/mockData.json`
6. Confirm import

---

Happy testing! 🎉
