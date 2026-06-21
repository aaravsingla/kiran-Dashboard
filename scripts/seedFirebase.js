// scripts/seedFirebase.js
// Populates Firebase with realistic mock data for testing the dashboard
// Run with: node scripts/seedFirebase.js

import { initializeApp } from "firebase/app";
import { getDatabase, ref, set } from "firebase/database";
import * as dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env from project root
dotenv.config({ path: join(__dirname, "..", ".env") });

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  databaseURL: process.env.VITE_FIREBASE_DATABASE_URL,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// ─── MOCK SESSION DATA ───────────────────────────────────────────────────────

function generateTimestamp(minutesAgo) {
  return new Date(Date.now() - minutesAgo * 60000).toISOString();
}

const SESSION_ID = "demo_session_001";

const mockSession = {
  meta: {
    sessionId: SESSION_ID,
    status: "ended", // Change to "active" to test live mode
    customerName: "Rahul Sharma",
    language: "hi",
    startTime: generateTimestamp(8),
    endTime: generateTimestamp(3),
    lastLatencyMs: 1240,
  },

  transcript: {
    t1: {
      id: "t1",
      role: "agent",
      text: "Namaste Rahul! Main aapki loan application mein madad karunga. Aap kis tarah ki loan chahte hain?",
      timestamp: generateTimestamp(8),
      language: "hi",
      sentiment: "positive",
    },
    t2: {
      id: "t2",
      role: "customer",
      text: "Haan, mujhe 5 lakh ka personal loan chahiye ghar renovation ke liye.",
      timestamp: generateTimestamp(7.5),
      language: "hi",
      sentiment: "positive",
    },
    t3: {
      id: "t3",
      role: "agent",
      text: "Bilkul, main aapki madad karunga. Pehle kuch basic details chahiye. Aapki monthly income kya hai?",
      timestamp: generateTimestamp(7),
      language: "hi",
      sentiment: "neutral",
    },
    t4: {
      id: "t4",
      role: "customer",
      text: "Around 85,000 per month from my salary.",
      timestamp: generateTimestamp(6.5),
      language: "en",
      sentiment: "neutral",
      sttConfidence: 0.91,
    },
    t5: {
      id: "t5",
      role: "agent",
      text: "Great! Do you have any existing loans or EMIs?",
      timestamp: generateTimestamp(6),
      language: "en",
      sentiment: "neutral",
    },
    t6: {
      id: "t6",
      role: "customer",
      text: "Yes, one car loan — about 12,000 per month.",
      timestamp: generateTimestamp(5.5),
      language: "en",
      sentiment: "neutral",
    },
    t7: {
      id: "t7",
      role: "agent",
      text: "Understood. What's the purpose of this loan?",
      timestamp: generateTimestamp(5),
      language: "en",
      sentiment: "neutral",
    },
    t8: {
      id: "t8",
      role: "customer",
      text: "Home renovation - kitchen and bathroom remodeling.",
      timestamp: generateTimestamp(4.5),
      language: "en",
      sentiment: "positive",
    },
    t9: {
      id: "t9",
      role: "agent",
      text: "Perfect. I'll need to access your bank statements through Account Aggregator. May I have your consent?",
      timestamp: generateTimestamp(4),
      language: "en",
      sentiment: "neutral",
    },
    t10: {
      id: "t10",
      role: "customer",
      text: "Haan, mujhe allow hai. You can proceed.",
      timestamp: generateTimestamp(3.5),
      language: "hi",
      sentiment: "positive",
    },
    t11: {
      id: "t11",
      role: "agent",
      text: "Thank you! I've analyzed your profile and I have good news. You're approved for ₹5,00,000 at 8.83% for 36 months.",
      timestamp: generateTimestamp(3.2),
      language: "en",
      sentiment: "positive",
    },
  },

  trustScore: {
    value: 742,
    tier: "B",
    history: [
      { t: "0:00", value: 580 },
      { t: "0:45", value: 612 },
      { t: "1:30", value: 655 },
      { t: "2:15", value: 688 },
      { t: "3:00", value: 720 },
      { t: "4:10", value: 742 },
    ],
    breakdown: [
      { factor: "Bureau Score", weight: 0.3, contribution: 210 },
      { factor: "Income Verified", weight: 0.15, contribution: 96 },
      { factor: "Voice Stress (VSI)", weight: 0.2, contribution: -38 },
      { factor: "AA Cashflow Stable", weight: 0.1, contribution: 64 },
      { factor: "Existing EMI Ratio", weight: 0.15, contribution: -42 },
      { factor: "Geo Match", weight: 0.1, contribution: 52 },
    ],
  },

  fraud: {
    geo: {
      score: 0.08,
      status: "ok",
      detail: "IP matches Pune city, consistent location",
    },
    voice: {
      vsi: 1.2,
      status: "ok",
      detail: "Normal stress levels, voice pattern stable",
    },
    face: {
      score: 0.15,
      status: "ok",
      detail: "Single person detected, face verified",
    },
    graph: {
      ringScore: 0.05,
      status: "ok",
      detail: "No linked fraud accounts in social graph",
    },
    combined: 0.12,
  },

  collectedFields: {
    fullName: {
      value: "Rahul Sharma",
      confidence: 0.97,
      capturedAtTurn: 1,
    },
    monthlyIncome: {
      value: "₹85,000",
      confidence: 0.91,
      capturedAtTurn: 4,
    },
    loanAmount: {
      value: "₹5,00,000",
      confidence: 0.95,
      capturedAtTurn: 2,
    },
    loanPurpose: {
      value: "Home Renovation",
      confidence: 0.93,
      capturedAtTurn: 8,
    },
    employmentType: {
      value: "Salaried",
      confidence: 0.88,
      capturedAtTurn: 4,
    },
    existingEMIs: {
      value: "₹12,000/mo",
      confidence: 0.9,
      capturedAtTurn: 6,
    },
    desiredTenure: {
      value: "36 months",
      confidence: 0.85,
      capturedAtTurn: 11,
    },
    panLast4: {
      value: "7821",
      confidence: 0.92,
      capturedAtTurn: 9,
    },
    city: {
      value: "Pune",
      confidence: 0.94,
      capturedAtTurn: 1,
    },
  },

  consent: {
    state: "granted",
    verbatim: "Haan, mujhe allow hai",
    transitions: [
      {
        from: "none",
        to: "disclosed",
        t: generateTimestamp(6.5),
        hash: "a91f3c",
      },
      {
        from: "disclosed",
        to: "requested",
        t: generateTimestamp(4.5),
        hash: "b84e1a",
      },
      {
        from: "requested",
        to: "granted",
        t: generateTimestamp(3.5),
        hash: "c72d9f",
      },
    ],
  },

  auditLog: {
    a1: {
      id: "a1",
      t: generateTimestamp(8),
      actor: "conversation",
      event: "Session started",
      detail: "Persona: salaried_good, Lang: hi",
      hash: "d1a4b2",
    },
    a2: {
      id: "a2",
      t: generateTimestamp(7.8),
      actor: "fraud",
      event: "Geo check passed",
      detail: "IP → Pune, score 0.08",
      hash: "e3c8f1",
    },
    a3: {
      id: "a3",
      t: generateTimestamp(6.5),
      actor: "risk",
      event: "Trust updated 612 → 688",
      detail: "Income confidence 0.91 applied",
      hash: "f7b3a9",
    },
    a4: {
      id: "a4",
      t: generateTimestamp(5.5),
      actor: "fraud",
      event: "Voice stress check passed",
      detail: "VSI 1.2σ - normal range",
      hash: "g2d5c3",
    },
    a5: {
      id: "a5",
      t: generateTimestamp(3.5),
      actor: "compliance",
      event: "Consent GRANTED",
      detail: "Verbatim captured, hash chain valid",
      hash: "h8e1f4",
    },
    a6: {
      id: "a6",
      t: generateTimestamp(3.8),
      actor: "policy",
      event: "EMI cap rule applied",
      detail: "Max EMI = 40% NMI = ₹34,000",
      hash: "i5a7b6",
    },
    a7: {
      id: "a7",
      t: generateTimestamp(3.2),
      actor: "risk",
      event: "Loan offer generated",
      detail: "Amount: ₹5,00,000 @ 8.83% for 36mo",
      hash: "j9c2e5",
    },
    a8: {
      id: "a8",
      t: generateTimestamp(3),
      actor: "compliance",
      event: "KFS generated",
      detail: "Document ready for customer acceptance",
      hash: "k3f8a1",
    },
  },

  offer: {
    approved: true,
    loanType: "Personal Loan",
    approvedAmount: 500000,
    interestRate: 8.83,
    tenureMonths: 36,
    emiAmount: 15900,
    reasoning:
      "Approved based on strong income verification (₹85k/mo), stable AA cashflow patterns, and bureau score of 742. Existing EMI ratio (14%) well within policy limits. CLV discount applied for relationship potential.",
    accepted: false, // Set to true to test cross-app moment
    kfsSentAt: null,
    derivation: {
      repoRate: 6.5,
      spread: 2.5,
      riskPremium: 0.88,
      clvDiscount: -1.05,
      nirfDiscount: 0,
      formula: "6.5 + 2.5 + 0.88 − 1.05 = 8.83%",
    },
  },
};

// ─── SEED FUNCTION ───────────────────────────────────────────────────────────

async function seedFirebase() {
  try {
    console.log("\n🌱 Seeding Firebase with mock session data...\n");

    await set(ref(db, `sessions/${SESSION_ID}`), mockSession);

    console.log("✅ Mock session created successfully!");
    console.log(`   Session ID: ${SESSION_ID}`);
    console.log(`   Status: ${mockSession.meta.status}`);
    console.log(`   Customer: ${mockSession.meta.customerName}`);
    console.log(`   Trust Score: ${mockSession.trustScore.value}`);
    console.log(`   Fraud Score: ${(mockSession.fraud.combined * 100).toFixed(0)}%`);
    console.log(`   Offer: ₹${mockSession.offer.approvedAmount.toLocaleString()} @ ${mockSession.offer.interestRate}%`);
    console.log("\n🎯 Open your dashboard at:");
    console.log(`   http://localhost:5173?session=${SESSION_ID}`);
    console.log("\n💡 Tips:");
    console.log("   - Change meta.status to 'active' to test live mode");
    console.log("   - Change offer.accepted to true to test auto-email");
    console.log("   - Modify fraud.face.status to 'hard' to test fraud alerts");
    console.log("\n");

    // Give Firebase a moment to flush, then exit
    setTimeout(() => process.exit(0), 1000);
  } catch (error) {
    console.error("❌ Error seeding Firebase:", error);
    process.exit(1);
  }
}

seedFirebase();
