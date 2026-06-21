import { initializeApp } from "firebase/app";
import {
  getDatabase,
  ref,
  onValue,
  onChildAdded,
  query,
  orderByChild,
  limitToLast,
  update,
} from "firebase/database";

// --- Init ---
const firebaseConfig = {
  apiKey:      import.meta.env.VITE_FIREBASE_API_KEY,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId:   import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId:       import.meta.env.VITE_FIREBASE_APP_ID,
};

const missingEnv = Object.entries({
  VITE_FIREBASE_API_KEY: firebaseConfig.apiKey,
  VITE_FIREBASE_DATABASE_URL: firebaseConfig.databaseURL,
  VITE_FIREBASE_PROJECT_ID: firebaseConfig.projectId,
  VITE_FIREBASE_APP_ID: firebaseConfig.appId,
}).filter(([, value]) => !value).map(([key]) => key);

if (missingEnv.length > 0) {
  console.error(
    "[firebase] Missing env vars:",
    missingEnv.join(", "),
    "— restart dev server after editing .env"
  );
}

const app = initializeApp(firebaseConfig);
const db  = getDatabase(app);

// --- Sessions index (last 10 by ID/key) ---
export function listenSessionsIndex(cb) {
  console.log("[firebase] Listening for sessions...");
  const r = query(ref(db, "sessions"), limitToLast(10));
  
  const unsub = onValue(r, (snap) => {
    const sessions = [];
    if (snap.exists()) {
      snap.forEach((child) => {
        sessions.push({ id: child.key, ...child.val() });
      });
      // Sort by ID descending (most recent first)
      sessions.sort((a, b) => b.id.localeCompare(a.id));
      console.log(`[firebase] Found ${sessions.length} sessions. Latest: ${sessions[0]?.id}`);
    } else {
      console.warn("[firebase] No sessions found in /sessions node.");
    }
    cb(sessions);
  }, (error) => {
    console.error("[firebase] Error listing sessions:", error);
  });
  return unsub;
}

// --- Per-session listeners ---
// Each takes (sessionId, callback) and returns an unsubscribe fn.

export function onMeta(sessionId, cb) {
  const r = ref(db, `sessions/${sessionId}/meta`);
  return onValue(r, (snap) => cb(snap.val()));
}

export function onTranscript(sessionId, cb) {
  // onChildAdded fires once per existing child, then for each new one
  const r = ref(db, `sessions/${sessionId}/transcript`);
  return onChildAdded(r, (snap) => cb({ id: snap.key, ...snap.val() }));
}

export function onPerception(sessionId, cb) {
  const r = ref(db, `sessions/${sessionId}/perception`);
  return onValue(r, (snap) => cb(snap.val()));
}

export function onFields(sessionId, cb) {
  const r = ref(db, `sessions/${sessionId}/collectedFields`);
  return onValue(r, (snap) => cb(snap.val()));
}

export function onSignals(sessionId, cb) {
  const r = ref(db, `sessions/${sessionId}/signals`);
  return onChildAdded(r, (snap) => cb({ id: snap.key, ...snap.val() }));
}

export function onTrust(sessionId, cb) {
  const r = ref(db, `sessions/${sessionId}/trustScore`);
  return onValue(r, (snap) => cb(snap.val()));
}

export function onFraud(sessionId, cb) {
  const r = ref(db, `sessions/${sessionId}/fraud`);
  return onValue(r, (snap) => cb(snap.val()));
}

export function onConsent(sessionId, cb) {
  const r = ref(db, `sessions/${sessionId}/consent`);
  return onValue(r, (snap) => cb(snap.val()));
}

export function onAudit(sessionId, cb) {
  const r = ref(db, `sessions/${sessionId}/auditLog`);
  return onChildAdded(r, (snap) => cb({ id: snap.key, ...snap.val() }));
}

export function onOffer(sessionId, cb) {
  const r = ref(db, `sessions/${sessionId}/offer`);
  return onValue(r, (snap) => cb(snap.val()));
}

export function onApiUsage(sessionId, cb) {
  const r = ref(db, `sessions/${sessionId}/apiUsage`);
  return onValue(r, (snap) => cb(snap.val()));
}

// --- The ONE write the dashboard is allowed to make ---
export function markKfsSent(sessionId) {
  return update(ref(db, `sessions/${sessionId}/offer`), {
    kfsSentAt: new Date().toISOString(),
  });
}