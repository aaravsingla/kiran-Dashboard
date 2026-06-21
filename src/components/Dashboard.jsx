// src/components/Dashboard.jsx
// Step 4 — All UI Panels
// Drop this file into your kiran-dashboard/src/components/ folder.
// It expects the state props passed down from App.jsx (see step 3).
// For now it uses MOCK data so you can see it render immediately.
// Replace the mockData object with real Firebase state when ready.

import { useState, useEffect, useRef } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import {
  onMeta,
  onTranscript,
  onTrust,
  onFraud,
  onFields,
  onConsent,
  onAudit,
  onOffer,
  onPerception,
  onSignals,
  onApiUsage,
} from "../firebase";
import SummaryCard from "./SummaryCard";

// ─── MOCK DATA (delete this block and use real Firebase state in production) ───
const mockData = {
  meta: {
    sessionId: "session_001",
    status: "active",
    customerName: "Rahul Sharma",
    language: "hi",
    startTime: new Date(Date.now() - 154000).toISOString(),
    lastLatencyMs: 1240,
  },
  transcript: [
    { id: "t1", role: "agent",    text: "Namaste Rahul! Main aapki loan application mein madad karunga.", timestamp: new Date(Date.now()-150000).toISOString(), language: "hi", sentiment: "positive" },
    { id: "t2", role: "customer", text: "Haan, mujhe 5 lakh ka personal loan chahiye ghar renovation ke liye.", timestamp: new Date(Date.now()-145000).toISOString(), language: "hi", sentiment: "positive" },
    { id: "t3", role: "agent",    text: "Great! Can you tell me your monthly income?", timestamp: new Date(Date.now()-130000).toISOString(), language: "en", sentiment: "neutral" },
    { id: "t4", role: "customer", text: "Around 85,000 per month.", timestamp: new Date(Date.now()-120000).toISOString(), language: "en", sentiment: "neutral", sttConfidence: 0.91 },
    { id: "t5", role: "agent",    text: "Thank you. Do you have any existing EMIs?", timestamp: new Date(Date.now()-100000).toISOString(), language: "en", sentiment: "neutral" },
    { id: "t6", role: "customer", text: "Yes, one car loan — about 12,000 per month.", timestamp: new Date(Date.now()-90000).toISOString(), language: "en", sentiment: "neutral" },
  ],
  trust: {
    value: 742,
    tier: "B",
    history: [
      { t: "0:00", value: 580 },
      { t: "0:30", value: 612 },
      { t: "1:00", value: 655 },
      { t: "1:20", value: 688 },
      { t: "1:48", value: 720 },
      { t: "2:10", value: 742 },
    ],
    breakdown: [
      { factor: "Bureau Score",        weight: 0.30, contribution:  210 },
      { factor: "Income Verified",     weight: 0.15, contribution:   96 },
      { factor: "Voice Stress (VSI)",  weight: 0.20, contribution:  -38 },
      { factor: "AA Cashflow Stable",  weight: 0.10, contribution:   64 },
      { factor: "Existing EMI Ratio",  weight: 0.15, contribution:  -42 },
      { factor: "Geo Match",           weight: 0.10, contribution:   52 },
    ],
  },
  fraud: {
    geo:   { score: 0.08, status: "ok",   detail: "IP matches Pune city" },
    voice: { vsi: 1.2,    status: "ok",   detail: "Normal stress levels" },
    face:  { score: 0.85, status: "hard", detail: "2 faces detected at 01:12" },
    graph: { ringScore: 0.05, status: "ok", detail: "No linked fraud accounts" },
    combined: 0.18,
  },
  fields: {
    fullName:       { value: "Rahul Sharma",  confidence: 0.97, capturedAtTurn: 1 },
    monthlyIncome:  { value: "₹85,000",       confidence: 0.91, capturedAtTurn: 4 },
    loanAmount:     { value: "₹5,00,000",     confidence: 0.95, capturedAtTurn: 2 },
    loanPurpose:    { value: "Home Renovation",confidence: 0.93, capturedAtTurn: 2 },
    employmentType: { value: "Salaried",      confidence: 0.88, capturedAtTurn: 1 },
    existingEMIs:   { value: "₹12,000/mo",   confidence: 0.90, capturedAtTurn: 6 },
    desiredTenure:  null,
    panLast4:       null,
    city:           null,
  },
  consent: {
    state: "granted",
    verbatim: "Haan, mujhe allow hai",
    transitions: [
      { from: "none",       to: "disclosed",  t: new Date(Date.now()-140000).toISOString(), hash: "a91f3c" },
      { from: "disclosed",  to: "requested",  t: new Date(Date.now()-110000).toISOString(), hash: "b84e1a" },
      { from: "requested",  to: "granted",    t: new Date(Date.now()-88000).toISOString(),  hash: "c72d9f" },
    ],
  },
  audit: [
    { id: "a1", t: new Date(Date.now()-148000).toISOString(), actor: "conversation", event: "Session started",               detail: "Persona: salaried_good, Lang: hi",      hash: "d1a4b2" },
    { id: "a2", t: new Date(Date.now()-138000).toISOString(), actor: "fraud",        event: "Geo check passed",               detail: "IP → Pune, score 0.08",               hash: "e3c8f1" },
    { id: "a3", t: new Date(Date.now()-120000).toISOString(), actor: "risk",         event: "Trust updated 612 → 688",        detail: "Income confidence 0.91 applied",       hash: "f7b3a9" },
    { id: "a4", t: new Date(Date.now()-108000).toISOString(), actor: "fraud",        event: "Face anomaly: 2 faces detected", detail: "VSI spike 2.3σ at turn 4",            hash: "g2d5c3" },
    { id: "a5", t: new Date(Date.now()-88000).toISOString(),  actor: "compliance",   event: "Consent GRANTED",                detail: "Verbatim captured, hash chain valid",  hash: "h8e1f4" },
    { id: "a6", t: new Date(Date.now()-60000).toISOString(),  actor: "policy",       event: "EMI cap rule applied",           detail: "Max EMI = 40% NMI = ₹34,000",        hash: "i5a7b6" },
  ],
};
// ─── END MOCK DATA ───────────────────────────────────────────────────────────

const EMPTY_META = {
  sessionId: "",
  status: "ended",
  customerName: "—",
  language: "—",
  startTime: new Date().toISOString(),
  lastLatencyMs: null,
};

const EMPTY_TRUST = {
  value: 0,
  tier: "C",
  history: [],
  breakdown: [],
};

const EMPTY_FRAUD = {
  geo: { score: 0, status: "ok", detail: "Awaiting signal" },
  voice: { vsi: 0, status: "ok", detail: "Awaiting signal" },
  face: { score: 0, status: "ok", detail: "Awaiting signal" },
  graph: { ringScore: 0, status: "ok", detail: "Awaiting signal" },
  combined: 0,
};

const EMPTY_CONSENT = {
  state: "none",
  verbatim: null,
  transitions: [],
};

function mergeFraud(data) {
  if (!data) return EMPTY_FRAUD;
  return {
    geo: { ...EMPTY_FRAUD.geo, ...data.geo },
    voice: { ...EMPTY_FRAUD.voice, ...data.voice },
    face: { ...EMPTY_FRAUD.face, ...data.face },
    graph: { ...EMPTY_FRAUD.graph, ...data.graph },
    combined: data.combined ?? EMPTY_FRAUD.combined,
  };
}

function mergeTrust(data) {
  if (!data) return EMPTY_TRUST;
  return {
    value: data.value ?? EMPTY_TRUST.value,
    tier: data.tier ?? EMPTY_TRUST.tier,
    history: Array.isArray(data.history) ? data.history : EMPTY_TRUST.history,
    breakdown: Array.isArray(data.breakdown) ? data.breakdown : EMPTY_TRUST.breakdown,
  };
}

const FIELD_LABELS = {
  fullName:       "Full Name",
  monthlyIncome:  "Monthly Income",
  loanAmount:     "Loan Amount",
  loanPurpose:    "Loan Purpose",
  desiredTenure:  "Tenure",
  employmentType: "Employment",
  existingEMIs:   "Existing EMIs",
  panLast4:       "PAN (last 4)",
  city:           "City",
};

const ACTOR_COLORS = {
  conversation: "#60a5fa",
  risk:         "#a78bfa",
  fraud:        "#f87171",
  compliance:   "#34d399",
  policy:       "#fbbf24",
};

const SENTIMENT_EMOJI = { positive: "😊", neutral: "😐", negative: "😟" };

function formatTime(isoString) {
  const d = new Date(isoString);
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function formatElapsed(startISO, endISO) {
  const start = new Date(startISO).getTime();
  const end   = endISO ? new Date(endISO).getTime() : Date.now();
  const secs  = Math.floor((end - start) / 1000);
  const m = String(Math.floor(secs / 60)).padStart(2, "0");
  const s = String(secs % 60).padStart(2, "0");
  return `${m}:${s}`;
}

// ─── LIVE BIOMETRICS PANEL ───────────────────────────────────────────────────
function BiometricsPanel({ perception }) {
  if (!perception) {
    return <div style={{ color: "#334155", fontSize: 12 }}>Awaiting biometric data…</div>;
  }
  const { faceCount = 0, liveness = false, speechPaceWpm = 0 } = perception;
  const faceColor  = faceCount === 1 ? "#34d399" : faceCount === 0 ? "#475569" : "#f87171";
  const paceColor  = speechPaceWpm > 200 ? "#fbbf24" : speechPaceWpm > 0 ? "#60a5fa" : "#475569";

  const rows = [
    {
      label: "Face Count",
      value: faceCount === 0 ? "—" : faceCount === 1 ? `${faceCount}  ✓` : `${faceCount}  ⚠`,
      color: faceColor,
    },
    {
      label: "Liveness",
      value: liveness ? "LIVE" : "SPOOF?",
      color: liveness ? "#34d399" : "#f87171",
    },
    {
      label: "Speech Pace",
      value: speechPaceWpm > 0 ? `${speechPaceWpm} WPM` : "—",
      color: paceColor,
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {rows.map(({ label, value, color }) => (
        <div key={label} style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "5px 8px", borderRadius: 6,
          background: "#0f172a", border: "1px solid #1e293b",
        }}>
          <span style={{ color: "#94a3b8", fontSize: 11 }}>{label}</span>
          <span style={{ color, fontWeight: 700, fontSize: 12, fontFamily: "'IBM Plex Mono', monospace" }}>
            {value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── BEHAVIORAL SIGNALS TICKER ────────────────────────────────────────────────
const SIGNAL_STYLES = {
  hesitation: { color: "#fbbf24", bg: "#451a0344", label: "HESITATION" },
  face_multi:  { color: "#f87171", bg: "#450a0a44", label: "MULTI-FACE"  },
  low_conf:    { color: "#fbbf24", bg: "#451a0344", label: "LOW CONF"    },
  silence:     { color: "#a78bfa", bg: "#2e1065aa", label: "SILENCE"     },
};

function SignalsTicker({ signals }) {
  const tickerRef = useRef(null);
  useEffect(() => {
    tickerRef.current?.scrollTo({ top: tickerRef.current.scrollHeight, behavior: "smooth" });
  }, [signals.length]);

  if (signals.length === 0) {
    return <div style={{ color: "#334155", fontSize: 12 }}>No behavioral signals detected.</div>;
  }

  return (
    <div ref={tickerRef} style={{ maxHeight: 110, overflowY: "auto" }}>
      {signals.map((sig) => {
        const s = SIGNAL_STYLES[sig.type] ?? { color: "#94a3b8", bg: "#1e293b44", label: (sig.type ?? "SIGNAL").toUpperCase() };
        return (
          <div key={sig.id} style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "4px 8px", borderRadius: 6, marginBottom: 3,
            background: s.bg, border: `1px solid ${s.color}33`,
          }}>
            <span style={{
              padding: "1px 6px", borderRadius: 3, fontSize: 9, fontWeight: 700,
              color: s.color, background: s.color + "22", letterSpacing: 1,
              whiteSpace: "nowrap",
            }}>
              {s.label}
            </span>
            <span style={{ color: "#94a3b8", fontSize: 11, flex: 1 }}>
              {sig.detail ?? sig.type}
            </span>
            {sig.timestamp && (
              <span style={{ color: "#475569", fontSize: 10, whiteSpace: "nowrap" }}>
                {formatTime(sig.timestamp)}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── TRUST GAUGE ─────────────────────────────────────────────────────────────
function TrustGauge({ value = 0, tier }) {
  const MAX = 1000;
  const angle = -135 + (value / MAX) * 270; // -135° to +135°
  const tierColor = { A: "#34d399", B: "#60a5fa", C: "#fbbf24", reject: "#f87171" };
  const color = tierColor[tier] || "#60a5fa";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <svg viewBox="0 0 200 120" width="200" height="120">
        {/* Track arc */}
        <path d="M 20 110 A 80 80 0 1 1 180 110" fill="none" stroke="#1e293b" strokeWidth="16" strokeLinecap="round" />
        {/* Value arc — approximate as colored overlay */}
        <path d="M 20 110 A 80 80 0 1 1 180 110" fill="none" stroke={color} strokeWidth="16"
              strokeLinecap="round" strokeDasharray={`${(value / MAX) * 251.3} 251.3`} opacity="0.85" />
        {/* Tick marks */}
        {[0, 200, 400, 600, 800, 1000].map((v, i) => {
          const a = (-135 + (v / MAX) * 270) * Math.PI / 180;
          const x1 = 100 + 68 * Math.cos(a);
          const y1 = 110 + 68 * Math.sin(a);
          const x2 = 100 + 76 * Math.cos(a);
          const y2 = 110 + 76 * Math.sin(a);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#334155" strokeWidth="2" />;
        })}
        {/* Needle */}
        <g transform={`rotate(${angle}, 100, 110)`}>
          <line x1="100" y1="110" x2="100" y2="42" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <circle cx="100" cy="110" r="6" fill={color} />
        </g>
        {/* Value text */}
        <text x="100" y="102" textAnchor="middle" fill="white" fontSize="22" fontWeight="bold"
              fontFamily="'IBM Plex Mono', monospace">{value}</text>
        {/* Min/Max labels */}
        <text x="18"  y="118" fill="#64748b" fontSize="9" fontFamily="monospace">0</text>
        <text x="175" y="118" fill="#64748b" fontSize="9" fontFamily="monospace">1k</text>
      </svg>
      <div style={{
        padding: "3px 14px", borderRadius: 999,
        background: color + "22", border: `1px solid ${color}`,
        color, fontSize: 13, fontWeight: 700, letterSpacing: 2,
        fontFamily: "'IBM Plex Mono', monospace"
      }}>
        TIER {tier}
      </div>
    </div>
  );
}

// ─── FRAUD PANEL ─────────────────────────────────────────────────────────────
function FraudLight({ label, status, detail, extra }) {
  const colors = { ok: "#34d399", soft: "#fbbf24", hard: "#f87171" };
  const icons  = { ok: "●", soft: "⚠", hard: "🔴" };
  const isHard = status === "hard";

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10,
      padding: "8px 12px", borderRadius: 8,
      background: isHard ? "#f8717122" : "#0f172a",
      border: `1px solid ${isHard ? "#f87171" : "#1e293b"}`,
      animation: isHard ? "shake 0.4s ease" : "none",
      transition: "all 0.3s",
    }}>
      <span style={{ color: colors[status] || "#64748b", fontSize: 16 }}>
        {icons[status] || "○"}
      </span>
      <div style={{ flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#e2e8f0", fontSize: 12, fontWeight: 600 }}>{label}</span>
          {extra && <span style={{ color: "#64748b", fontSize: 11, fontFamily: "monospace" }}>{extra}</span>}
        </div>
        <div style={{ color: "#64748b", fontSize: 11, marginTop: 2 }}>{detail}</div>
      </div>
    </div>
  );
}

// ─── MAIN DASHBOARD ──────────────────────────────────────────────────────────
export function KIRANDashboard({
  meta = mockData.meta,
  transcript = mockData.transcript,
  trust = mockData.trust,
  fraud = mockData.fraud,
  fields = mockData.fields,
  consent = mockData.consent,
  audit = mockData.audit,
  perception = null,
  signals = [],
  apiUsage = null,
}) {
  const [elapsed, setElapsed] = useState("00:00");
  const transcriptEndRef = useRef(null);
  const isLive = meta?.status === "active";
  const safeFields = fields ?? {};
  const safeConsent = consent ?? EMPTY_CONSENT;
  const safeFraud = mergeFraud(fraud);
  const safeTrust = mergeTrust(trust);
  const safeTranscript = Array.isArray(transcript) ? transcript : [];
  const safeAudit = Array.isArray(audit) ? audit : [];

  // Timer
  useEffect(() => {
    if (!isLive || !meta?.startTime) return;
    const iv = setInterval(() => setElapsed(formatElapsed(meta.startTime)), 1000);
    return () => clearInterval(iv);
  }, [isLive, meta?.startTime]);

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [safeTranscript.length]);

  const filledCount = Object.values(safeFields).filter(Boolean).length;
  const lastConsent = safeConsent.transitions?.[safeConsent.transitions.length - 1];
  const hasHardFraud = ["geo", "voice", "face", "graph"].some(
    (key) => safeFraud[key]?.status === "hard"
  );

  // API health: red if most recent entry was a failure
  const apiEntries = apiUsage ? Object.values(apiUsage) : [];
  const lastApi = apiEntries.sort((a, b) => new Date(b.timestamp ?? 0) - new Date(a.timestamp ?? 0))[0];
  const apiHealthy = !lastApi || lastApi.success !== false;

  // Latency color thresholds
  const latMs = meta?.lastLatencyMs ?? 0;
  const latColor  = latMs < 1000 ? "#4ade80"  : latMs < 2000 ? "#fbbf24"  : "#f87171";
  const latBg     = latMs < 1000 ? "#0f2d1a"  : latMs < 2000 ? "#451a03"  : "#450a0a";
  const latBorder = latMs < 1000 ? "#166534"  : latMs < 2000 ? "#78350f"  : "#7f1d1d";

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&family=Syne:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #020817; }

        @keyframes shake {
          0%,100% { transform: translateX(0); }
          20%      { transform: translateX(-6px); }
          40%      { transform: translateX(6px); }
          60%      { transform: translateX(-4px); }
          80%      { transform: translateX(4px); }
        }
        @keyframes pulse-red {
          0%,100% { opacity: 1; }
          50%      { opacity: 0.3; }
        }
        @keyframes blink {
          0%,100% { opacity: 1; }
          50%      { opacity: 0; }
        }
        .live-dot {
          width: 8px; height: 8px; border-radius: 50%;
          background: #f87171;
          animation: blink 1s ease infinite;
          display: inline-block;
        }
        .panel {
          background: #0b1628;
          border: 1px solid #1e293b;
          border-radius: 12px;
          padding: 16px;
          overflow: hidden;
        }
        .panel-title {
          font-family: 'Syne', sans-serif;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 2.5px;
          text-transform: uppercase;
          color: #475569;
          margin-bottom: 12px;
        }
        .transcript-bubble {
          padding: 8px 12px;
          border-radius: 10px;
          margin-bottom: 6px;
          font-size: 13px;
          line-height: 1.5;
          max-width: 90%;
        }
        .agent-bubble {
          background: #1e3a5f;
          color: #93c5fd;
          align-self: flex-start;
        }
        .customer-bubble {
          background: #1e293b;
          color: #e2e8f0;
          align-self: flex-end;
          margin-left: auto;
        }
        .field-row {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 6px 0;
          border-bottom: 1px solid #0f172a;
          font-size: 12px;
        }
        .audit-row {
          display: flex;
          gap: 10px;
          padding: 7px 0;
          border-bottom: 1px solid #0f172a;
          font-size: 11px;
          font-family: 'IBM Plex Mono', monospace;
        }
        .breakdown-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 5px 0;
          font-size: 12px;
          border-bottom: 1px solid #0f172a;
        }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 4px; }
      `}</style>

      <div style={{
        minHeight: "100vh",
        background: "#020817",
        fontFamily: "'IBM Plex Mono', monospace",
        color: "#e2e8f0",
        display: "flex",
        flexDirection: "column",
      }}>

        {/* ── HEADER ── */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "12px 24px",
          background: "#0b1628",
          borderBottom: "1px solid #1e293b",
          gap: 16,
        }}>
          <div>
            <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 15, color: "#f1f5f9", letterSpacing: 0.5 }}>
              Poonawalla Fincorp · KIRAN
            </div>
            <div style={{ fontSize: 10, color: "#475569", letterSpacing: 2, textTransform: "uppercase" }}>
              Operator Console
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {isLive
              ? <span style={{ display: "flex", alignItems: "center", gap: 6, color: "#f87171", fontSize: 12, fontWeight: 700 }}>
                  <span className="live-dot" /> LIVE
                </span>
              : <span style={{ color: "#475569", fontSize: 12 }}>⬛ ENDED</span>
            }
            <span style={{ color: "#94a3b8", fontSize: 13 }}>⏱ {elapsed || formatElapsed(meta.startTime)}</span>

            {/* Color-coded latency badge */}
            {latMs > 0 && (
              <span style={{
                padding: "2px 8px", borderRadius: 6,
                background: latBg, border: `1px solid ${latBorder}`,
                color: latColor, fontSize: 11, fontFamily: "'IBM Plex Mono', monospace",
              }} title="Round-trip latency (last turn)">
                ⚡ {latMs}ms
              </span>
            )}

            {/* AI API health dot */}
            <span title={apiHealthy ? "AI API: Healthy" : "AI API: Error"} style={{
              display: "inline-flex", alignItems: "center", gap: 4,
              fontSize: 10, color: apiHealthy ? "#34d399" : "#f87171",
            }}>
              <span style={{
                width: 6, height: 6, borderRadius: "50%", display: "inline-block",
                background: apiHealthy ? "#34d399" : "#f87171",
                boxShadow: `0 0 5px ${apiHealthy ? "#34d399" : "#f87171"}`,
              }} />
              AI
            </span>

            <span style={{ color: "#64748b", fontSize: 12 }}>
              {meta.customerName} · {meta.language?.toUpperCase()}
            </span>
          </div>

          {hasHardFraud && (
            <div style={{
              padding: "4px 14px", borderRadius: 8,
              background: "#450a0a", border: "1px solid #f87171",
              color: "#fca5a5", fontSize: 12, fontWeight: 700,
              animation: "pulse-red 1.2s ease infinite",
            }}>
              🔴 HARD FRAUD FLAG
            </div>
          )}
        </div>

        {/* ── MAIN GRID ── */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 340px 280px",
          gridTemplateRows: "auto auto auto",
          gap: 12,
          padding: 16,
          flex: 1,
        }}>

          {/* TRANSCRIPT */}
          <div className="panel" style={{ gridRow: "1 / 3", display: "flex", flexDirection: "column" }}>
            <div className="panel-title">Live Transcript</div>
            <div style={{
              flex: 1, overflowY: "auto", maxHeight: 380,
              display: "flex", flexDirection: "column", gap: 2,
            }}>
              {safeTranscript.map(turn => (
                <div key={turn.id} title={formatTime(turn.timestamp)}>
                  <div style={{ fontSize: 10, color: "#475569", marginBottom: 2, textAlign: turn.role === "customer" ? "right" : "left" }}>
                    {turn.role === "agent" ? "🤖 Riya" : "👤 Customer"}
                    {" "}· {formatTime(turn.timestamp)}
                    {" "}{SENTIMENT_EMOJI[turn.sentiment] || ""}
                    {turn.language && <span style={{ marginLeft: 4, opacity: 0.6 }}>[{turn.language}]</span>}
                  </div>
                  <div className={`transcript-bubble ${turn.role === "agent" ? "agent-bubble" : "customer-bubble"}`}>
                    {turn.text}
                    {turn.sttConfidence && (
                      <span style={{ fontSize: 10, opacity: 0.5, marginLeft: 6 }}>
                        {(turn.sttConfidence * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>
                </div>
              ))}
              <div ref={transcriptEndRef} />
            </div>
          </div>

          {/* TRUST SCORE */}
          <div className="panel" style={{ gridColumn: 2, gridRow: 1 }}>
            <div className="panel-title">Trust Score</div>
            <TrustGauge value={safeTrust.value} tier={safeTrust.tier} />
            <div style={{ marginTop: 12, height: 80 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={safeTrust.history}>
                  <XAxis dataKey="t" tick={{ fill: "#475569", fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[500, 1000]} hide />
                  <Tooltip
                    contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: 6, fontSize: 11 }}
                    labelStyle={{ color: "#94a3b8" }}
                    itemStyle={{ color: "#60a5fa" }}
                  />
                  <Line type="monotone" dataKey="value" stroke="#60a5fa" strokeWidth={2}
                        dot={{ fill: "#60a5fa", r: 3 }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* FRAUD PANEL */}
          <div className="panel" style={{ gridColumn: 3, gridRow: 1 }}>
            <div className="panel-title">Fraud Signals</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <FraudLight label="Geo"   status={safeFraud.geo.status}   detail={safeFraud.geo.detail}   extra={`${((safeFraud.geo.score ?? 0) * 100).toFixed(0)}%`} />
              <FraudLight label="Voice" status={safeFraud.voice.status} detail={safeFraud.voice.detail} extra={`VSI ${safeFraud.voice.vsi ?? 0}σ`} />
              <FraudLight label="Face"  status={safeFraud.face.status}  detail={safeFraud.face.detail}  extra={`${((safeFraud.face.score ?? 0) * 100).toFixed(0)}%`} />
              <FraudLight label="Graph" status={safeFraud.graph.status} detail={safeFraud.graph.detail} extra={`ring ${safeFraud.graph.ringScore ?? 0}`} />
            </div>
            <div style={{
              marginTop: 10, padding: "6px 10px", borderRadius: 8,
              background: "#0f172a", border: "1px solid #1e293b",
              display: "flex", justifyContent: "space-between", alignItems: "center",
            }}>
              <span style={{ fontSize: 11, color: "#64748b" }}>Combined</span>
              <span style={{
                fontFamily: "monospace", fontWeight: 700, fontSize: 13,
                color: (safeFraud.combined ?? 0) > 0.5 ? "#f87171" : (safeFraud.combined ?? 0) > 0.25 ? "#fbbf24" : "#34d399"
              }}>
                {((safeFraud.combined ?? 0) * 100).toFixed(0)}%
              </span>
            </div>
          </div>

          {/* CUSTOMER PROFILE */}
          <div className="panel" style={{ gridColumn: 2, gridRow: 2 }}>
            <div className="panel-title" style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Customer Profile</span>
              <span style={{ color: "#60a5fa" }}>{filledCount}/9</span>
            </div>

            {/* Progress bar */}
            <div style={{ height: 4, background: "#1e293b", borderRadius: 2, marginBottom: 10 }}>
              <div style={{
                height: "100%", borderRadius: 2,
                width: `${(filledCount / 9) * 100}%`,
                background: "linear-gradient(90deg, #3b82f6, #60a5fa)",
                transition: "width 0.5s ease",
              }} />
            </div>

            {Object.entries(FIELD_LABELS).map(([key, label]) => {
              const f = safeFields[key];
              return (
                <div key={key} className="field-row">
                  <span style={{ fontSize: 14 }}>{f ? "✅" : "⏳"}</span>
                  <span style={{ color: "#94a3b8", flex: 1, fontSize: 11 }}>{label}</span>
                  {f
                    ? <>
                        <span style={{ color: "#e2e8f0", fontSize: 12 }}>{f.value}</span>
                        <span style={{ color: "#475569", fontSize: 10, marginLeft: 4 }}>
                          {(f.confidence * 100).toFixed(0)}%
                        </span>
                      </>
                    : <span style={{ color: "#334155", fontSize: 11 }}>—</span>
                  }
                </div>
              );
            })}
          </div>

          {/* WHY THIS SCORE + CONSENT */}
          <div className="panel" style={{ gridColumn: 3, gridRow: 2 }}>
            <div className="panel-title">Explainability</div>
            {safeTrust.breakdown.map((b, i) => (
              <div key={i} className="breakdown-row">
                <span style={{ color: "#94a3b8", fontSize: 11, flex: 1 }}>{b.factor}</span>
                <span style={{
                  fontFamily: "monospace", fontWeight: 700, fontSize: 12,
                  color: b.contribution >= 0 ? "#34d399" : "#f87171"
                }}>
                  {b.contribution >= 0 ? "+" : ""}{b.contribution}
                </span>
              </div>
            ))}

            <div style={{ marginTop: 14 }}>
              <div className="panel-title">Consent</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{
                  padding: "3px 10px", borderRadius: 999,
                  background: safeConsent.state === "granted" || safeConsent.state === "verified"
                    ? "#064e3b" : "#1c1917",
                  border: `1px solid ${safeConsent.state === "granted" ? "#34d399" : "#44403c"}`,
                  color: safeConsent.state === "granted" ? "#34d399" : "#94a3b8",
                  fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1,
                }}>
                  {safeConsent.state} ✅
                </span>
                {lastConsent && (
                  <span style={{ fontSize: 10, color: "#475569" }}>
                    #{lastConsent.hash}
                  </span>
                )}
              </div>
              {safeConsent.verbatim && (
                <div style={{ marginTop: 6, fontSize: 11, color: "#64748b", fontStyle: "italic" }}>
                  "{safeConsent.verbatim}"
                </div>
              )}
            </div>
          </div>

          {/* ── PRO SIGNALS ROW ── */}
          {/* Live Biometrics */}
          <div className="panel" style={{ gridColumn: 1, gridRow: 3 }}>
            <div className="panel-title">Live Biometrics</div>
            <BiometricsPanel perception={perception} />
          </div>

          {/* Behavioral Signals Ticker */}
          <div className="panel" style={{ gridColumn: "2 / -1", gridRow: 3 }}>
            <div className="panel-title" style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Behavioral Signals</span>
              {signals.length > 0 && (
                <span style={{ color: "#f87171", fontWeight: 700 }}>{signals.length}</span>
              )}
            </div>
            <SignalsTicker signals={signals} />
          </div>

          {/* AUDIT TRACE */}
          <div className="panel" style={{ gridColumn: "1 / -1", gridRow: 4 }}>
            <div className="panel-title">Audit Trace — Append-Only · Hash-Chained</div>
            <div style={{ maxHeight: 160, overflowY: "auto" }}>
              {safeAudit.map(entry => (
                <div key={entry.id} className="audit-row">
                  <span style={{ color: "#475569", minWidth: 70 }}>
                    {formatTime(entry.t)}
                  </span>
                  <span style={{
                    minWidth: 90, fontWeight: 700,
                    color: ACTOR_COLORS[entry.actor] || "#94a3b8"
                  }}>
                    [{entry.actor}]
                  </span>
                  <span style={{ color: "#e2e8f0", flex: 1 }}>{entry.event}</span>
                  <span style={{ color: "#475569", maxWidth: 220, textAlign: "right" }}>{entry.detail}</span>
                  <span style={{ color: "#334155", minWidth: 60, textAlign: "right" }}>#{entry.hash?.slice(0, 6) ?? "------"}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </>
  );
}

// ─── FIREBASE SESSION WRAPPER ────────────────────────────────────────────────
function sortByTimestamp(items, key = "timestamp") {
  return [...items].sort(
    (a, b) => new Date(a[key] ?? 0) - new Date(b[key] ?? 0)
  );
}

function upsertById(items, item) {
  const idx = items.findIndex((entry) => entry.id === item.id);
  if (idx === -1) return sortByTimestamp([...items, item], "timestamp");
  const next = [...items];
  next[idx] = item;
  return sortByTimestamp(next, "timestamp");
}

function upsertAudit(items, item) {
  const idx = items.findIndex((entry) => entry.id === item.id);
  if (idx === -1) return sortByTimestamp([...items, item], "t");
  const next = [...items];
  next[idx] = item;
  return sortByTimestamp(next, "t");
}

export default function Dashboard({ sessionId, onReady }) {
  const [meta,       setMeta]       = useState(null);
  const [transcript, setTranscript] = useState([]);
  const [trust,      setTrust]      = useState(null);
  const [fraud,      setFraud]      = useState(null);
  const [fields,     setFields]     = useState(null);
  const [consent,    setConsent]    = useState(null);
  const [audit,      setAudit]      = useState([]);
  const [offer,      setOffer]      = useState(null);
  const [perception, setPerception] = useState(null);
  const [signals,    setSignals]    = useState([]);
  const [apiUsage,   setApiUsage]   = useState(null);
  const [hasData,    setHasData]    = useState(false);

  useEffect(() => {
    if (!sessionId) return;

    setMeta(null);
    setTranscript([]);
    setTrust(null);
    setFraud(null);
    setFields(null);
    setConsent(null);
    setAudit([]);
    setOffer(null);
    setPerception(null);
    setSignals([]);
    setApiUsage(null);
    setHasData(false);

    const unsubs = [
      onMeta(sessionId, (value) => {
        if (value) { setMeta(value); setHasData(true); }
      }),
      onTranscript(sessionId, (turn) => {
        if (turn) { setTranscript((prev) => upsertById(prev, turn)); setHasData(true); }
      }),
      onTrust(sessionId, (value) => {
        if (value) { setTrust(value); setHasData(true); }
      }),
      onFraud(sessionId, (value) => {
        if (value) { setFraud(value); setHasData(true); }
      }),
      onFields(sessionId, (value) => {
        if (value) { setFields(value); setHasData(true); }
      }),
      onConsent(sessionId, (value) => {
        if (value) { setConsent(value); setHasData(true); }
      }),
      onAudit(sessionId, (entry) => {
        if (entry) { setAudit((prev) => upsertAudit(prev, entry)); setHasData(true); }
      }),
      onOffer(sessionId, (value) => {
        if (value) { setOffer(value); setHasData(true); }
      }),
      onPerception(sessionId, (value) => {
        if (value) setPerception(value);
      }),
      onSignals(sessionId, (signal) => {
        if (signal) {
          setSignals((prev) => {
            if (prev.find((s) => s.id === signal.id)) return prev;
            return [...prev, signal].slice(-30);
          });
        }
      }),
      onApiUsage(sessionId, (value) => {
        if (value) { setApiUsage(value); setHasData(true); }
      }),
    ];

    return () => { unsubs.forEach((unsub) => unsub()); };
  }, [sessionId]);

  // Call onReady callback when data arrives
  useEffect(() => {
    if (hasData && onReady) {
      onReady();
    }
  }, [hasData, onReady]);

  // 1. If we have real data, show it
  if (hasData) {
    return (
      <>
        <KIRANDashboard
          meta={{ ...EMPTY_META, sessionId, ...meta }}
          transcript={transcript}
          trust={mergeTrust(trust)}
          fraud={mergeFraud(fraud)}
          fields={fields ?? {}}
          consent={consent ?? EMPTY_CONSENT}
          audit={audit}
          perception={perception}
          signals={signals}
          apiUsage={apiUsage}
        />
        {(meta?.status === "ended" || offer?.accepted) && (
          <SummaryCard
            meta={{ ...EMPTY_META, sessionId, ...meta }}
            offer={offer}
            transcript={transcript}
            fraud={mergeFraud(fraud)}
            sessionId={sessionId}
          />
        )}
      </>
    );
  }

  // 2. Otherwise, show loading screen
  return (
    <div className="waiting">
      <div className="waiting-dot" aria-hidden="true" />
      <p>Loading session data…</p>
    </div>
  );
}