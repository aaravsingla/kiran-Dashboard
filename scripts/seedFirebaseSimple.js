// scripts/seedFirebaseSimple.js
// Simpler version using Firebase REST API
// Run with: node scripts/seedFirebaseSimple.js

import * as dotenv from "dotenv";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, "..", ".env") });

const DATABASE_URL = process.env.VITE_FIREBASE_DATABASE_URL;

if (!DATABASE_URL) {
  console.error("❌ VITE_FIREBASE_DATABASE_URL not found in .env");
  process.exit(1);
}

async function seedFirebase() {
  try {
    console.log("\n🌱 Seeding Firebase with mock session data...\n");

    // Read the mock data
    const mockData = JSON.parse(
      readFileSync(join(__dirname, "mockData.json"), "utf-8")
    );

    // Use Firebase REST API to write data
    const url = `${DATABASE_URL}/sessions/demo_session_001.json`;
    
    const response = await fetch(url, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(mockData.sessions.demo_session_001),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    console.log("✅ Mock session created successfully!");
    console.log(`   Session ID: demo_session_001`);
    console.log(`   Status: ${mockData.sessions.demo_session_001.meta.status}`);
    console.log(`   Customer: ${mockData.sessions.demo_session_001.meta.customerName}`);
    console.log(`   Trust Score: ${mockData.sessions.demo_session_001.trustScore.value}`);
    console.log(`   Fraud Score: ${(mockData.sessions.demo_session_001.fraud.combined * 100).toFixed(0)}%`);
    console.log(`   Offer: ₹${mockData.sessions.demo_session_001.offer.approvedAmount.toLocaleString()} @ ${mockData.sessions.demo_session_001.offer.interestRate}%`);
    console.log("\n🎯 Open your dashboard at:");
    console.log(`   http://localhost:5173?session=demo_session_001`);
    console.log("\n💡 Tips:");
    console.log("   - Edit scripts/mockData.json and re-run to update data");
    console.log("   - Change meta.status to 'active' to test live mode");
    console.log("   - Change offer.accepted to true to test auto-email");
    console.log("   - Modify fraud.face.status to 'hard' to test fraud alerts");
    console.log("\n");
  } catch (error) {
    console.error("❌ Error seeding Firebase:", error.message);
    process.exit(1);
  }
}

seedFirebase();
