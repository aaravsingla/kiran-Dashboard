// src/components/SummaryCard.jsx
// Step 5 — Call-End Summary Card, KFS PDF, Email to Judge
//
// HOW TO USE:
// In your Dashboard.jsx, import and render this when the call ends:
//
//   import SummaryCard from "./SummaryCard";
//
//   {isEnded && (
//     <SummaryCard
//       meta={meta}
//       offer={offer}
//       transcript={transcript}
//       fraud={fraud}
//       sessionId={sessionId}
//     />
//   )}
//
// The component handles everything internally:
//   - Rate derivation math display
//   - KFS PDF via window.print()
//   - Email via Resend API
//   - Replay mode via ?session= URL param

import { useState, useEffect } from "react";
import { markKfsSent } from "../firebase"; // your firebase.js from Step 2

// ─── MOCK DATA (remove when wiring real Firebase state) ───────────────────────
const MOCK_OFFER = {
  approved: true,
  loanType: "Personal Loan",
  approvedAmount: 500000,
  interestRate: 8.83,
  tenureMonths: 36,
  emiAmount: 15900,
  reasoning: "Approved on strong income verification and stable AA cashflow. Existing EMI ratio within policy limits.",
  accepted: true,
  kfsSentAt: null,
  derivation: {
    repoRate: 6.5,
    spread: 2.5,
    riskPremium: 0.88,
    clvDiscount: -1.05,
    nirfDiscount: 0,
    formula: "6.5 + 2.5 + 0.88 − 1.05 = 8.83%",
  },
};

const MOCK_META = {
  customerName: "Rahul Sharma",
  startTime: new Date(Date.now() - 252000).toISOString(),
  endTime:   new Date(Date.now() - 10000).toISOString(),
  status: "ended",
  language: "hi",
};

const MOCK_TRANSCRIPT = Array(11).fill(null); // just for turn count
const MOCK_FRAUD = { combined: 0.12, face: { status: "hard" } };
const MOCK_SESSION_ID = "session_001";
// ─── END MOCK DATA ────────────────────────────────────────────────────────────

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatINR(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0,
  }).format(amount);
}

function formatDuration(startISO, endISO) {
  const secs = Math.floor((new Date(endISO) - new Date(startISO)) / 1000);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}m ${s}s`;
}

function fraudVerdict(fraud) {
  const hasHard = Object.values(fraud || {}).some(f => f?.status === "hard");
  const hasSoft = Object.values(fraud || {}).some(f => f?.status === "soft");
  if (hasHard) return { label: "FLAG", color: "#f87171", bg: "#450a0a" };
  if (hasSoft) return { label: "SOFT FLAG", color: "#fbbf24", bg: "#451a03" };
  return { label: "CLEARED", color: "#34d399", bg: "#064e3b" };
}

function dominantSentiment(transcript) {
  const counts = { positive: 0, neutral: 0, negative: 0 };
  (transcript || []).forEach(t => { if (t?.sentiment) counts[t.sentiment]++; });
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || "neutral";
}

// ── KFS HTML template (rendered into a hidden div, then printed) ──────────────
function buildKFSHTML({ meta, offer, sessionId }) {
  const d = offer.derivation;
  const today = new Date().toLocaleDateString("en-IN", {
    day: "2-digit", month: "long", year: "numeric"
  });

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <title>Key Fact Statement — ${meta.customerName}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=Syne:wght@700;800&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'IBM Plex Mono', monospace;
      color: #0f172a;
      background: white;
      padding: 40px;
      max-width: 700px;
      margin: 0 auto;
    }
    .header {
      border-bottom: 3px solid #0f172a;
      padding-bottom: 16px;
      margin-bottom: 24px;
    }
    .brand {
      font-family: 'Syne', sans-serif;
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.5px;
    }
    .doc-title {
      font-size: 13px;
      color: #64748b;
      margin-top: 4px;
      letter-spacing: 2px;
      text-transform: uppercase;
    }
    .section {
      margin-bottom: 24px;
    }
    .section-title {
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: #64748b;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 6px;
      margin-bottom: 12px;
    }
    .row {
      display: flex;
      justify-content: space-between;
      padding: 7px 0;
      border-bottom: 1px solid #f1f5f9;
      font-size: 13px;
    }
    .row-label { color: #64748b; }
    .row-value { font-weight: 600; color: #0f172a; }
    .highlight-box {
      background: #f0fdf4;
      border: 2px solid #16a34a;
      border-radius: 8px;
      padding: 16px 20px;
      margin: 16px 0;
    }
    .emi-amount {
      font-family: 'Syne', sans-serif;
      font-size: 28px;
      font-weight: 800;
      color: #16a34a;
    }
    .emi-label { font-size: 12px; color: #64748b; margin-top: 2px; }
    .rate-formula {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 10px 14px;
      font-size: 12px;
      color: #475569;
      margin-top: 8px;
    }
    .reasoning {
      font-size: 12px;
      color: #475569;
      line-height: 1.6;
      font-style: italic;
      margin-top: 8px;
    }
    .signature-block {
      margin-top: 40px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .sig-line {
      border-top: 1px solid #0f172a;
      padding-top: 6px;
      font-size: 11px;
      color: #64748b;
      min-width: 180px;
      text-align: center;
    }
    .hash-block {
      font-size: 9px;
      color: #cbd5e1;
      margin-top: 24px;
      word-break: break-all;
      border-top: 1px solid #f1f5f9;
      padding-top: 10px;
    }
    @media print {
      body { padding: 20px; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">Poonawalla Fincorp · KIRAN</div>
    <div class="doc-title">Key Fact Statement — Loan Offer</div>
  </div>

  <div class="section">
    <div class="section-title">Borrower Details</div>
    <div class="row">
      <span class="row-label">Full Name</span>
      <span class="row-value">${meta.customerName}</span>
    </div>
    <div class="row">
      <span class="row-label">Date of Issue</span>
      <span class="row-value">${today}</span>
    </div>
    <div class="row">
      <span class="row-label">Session Reference</span>
      <span class="row-value">${sessionId}</span>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Loan Offer</div>
    <div class="row">
      <span class="row-label">Loan Type</span>
      <span class="row-value">${offer.loanType}</span>
    </div>
    <div class="row">
      <span class="row-label">Sanctioned Amount</span>
      <span class="row-value">${formatINR(offer.approvedAmount)}</span>
    </div>
    <div class="row">
      <span class="row-label">Interest Rate (p.a.)</span>
      <span class="row-value">${offer.interestRate}%</span>
    </div>
    <div class="row">
      <span class="row-label">Tenure</span>
      <span class="row-value">${offer.tenureMonths} months</span>
    </div>

    <div class="highlight-box">
      <div class="emi-amount">${formatINR(offer.emiAmount)} / month</div>
      <div class="emi-label">Equated Monthly Instalment (EMI)</div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Rate Derivation</div>
    <div class="row">
      <span class="row-label">RBI Repo Rate (base)</span>
      <span class="row-value">${d.repoRate}%</span>
    </div>
    <div class="row">
      <span class="row-label">Lender Spread</span>
      <span class="row-value">+ ${d.spread}%</span>
    </div>
    <div class="row">
      <span class="row-label">Risk Premium</span>
      <span class="row-value">+ ${d.riskPremium}%</span>
    </div>
    <div class="row">
      <span class="row-label">CLV Loyalty Discount</span>
      <span class="row-value">${d.clvDiscount}%</span>
    </div>
    ${d.nirfDiscount ? `
    <div class="row">
      <span class="row-label">NIRF Discount</span>
      <span class="row-value">${d.nirfDiscount}%</span>
    </div>` : ""}
    <div class="rate-formula">Formula: ${d.formula}</div>
    <div class="reasoning">"${offer.reasoning}"</div>
  </div>

  <div class="section">
    <div class="section-title">Important Disclosures</div>
    <div style="font-size: 11px; color: #64748b; line-height: 1.7;">
      • This offer is valid for 72 hours from the date of issue.<br/>
      • The interest rate quoted is fixed for the tenure of the loan.<br/>
      • Processing fee: up to 2% of sanctioned amount + applicable taxes.<br/>
      • Prepayment charges: Nil after 12 EMIs.<br/>
      • This is a prototype demo. Bureau and AA data are sandbox fixtures.
    </div>
  </div>

  <div class="signature-block">
    <div class="sig-line">
      Authorised Signatory<br/>Poonawalla Fincorp Ltd.
    </div>
    <div class="sig-line">
      ${meta.customerName}<br/>Borrower
    </div>
  </div>

  <div class="hash-block">
    Audit Hash Chain · Session: ${sessionId} · Generated: ${new Date().toISOString()}
  </div>
</body>
</html>
  `;
}

// ── Email via Resend ──────────────────────────────────────────────────────────
async function sendKFSEmail({ meta, offer, sessionId, judgeEmail }) {
  const kfsHTML = buildKFSHTML({ meta, offer, sessionId });

  const res = await fetch("/api/resend/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // ⚠ In production, move this to a serverless function so the key isn't in the browser
      "Authorization": `Bearer ${import.meta.env.VITE_RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: "KIRAN <onboarding@resend.dev>",  // Resend's free demo sender
      to: [judgeEmail],
      subject: `Your Loan Offer — Key Fact Statement · ${meta.customerName}`,
      html: kfsHTML,
    }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message || "Email failed");
  }
  return res.json();
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function SummaryCard({
  // Real props from Dashboard.jsx (Step 3)
  meta       = MOCK_META,
  offer      = MOCK_OFFER,
  transcript = MOCK_TRANSCRIPT,
  fraud      = MOCK_FRAUD,
  sessionId  = MOCK_SESSION_ID,
}) {
  const [emailStatus,  setEmailStatus]  = useState("idle"); // "idle"|"sending"|"sent"|"error"
  const [judgeEmail,   setJudgeEmail]   = useState("");
  const [showEmailBox, setShowEmailBox] = useState(false);
  const [visible,      setVisible]      = useState(false);

  // Slide-up animation on mount
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  // Auto-fire email when offer.accepted flips true (the cross-app moment)
  // Uncomment this block to enable auto-fire:
  // useEffect(() => {
  //   if (offer?.accepted && !offer?.kfsSentAt && judgeEmail) {
  //     handleEmailSend();
  //   }
  // }, [offer?.accepted]);

  const verdict  = fraudVerdict(fraud);
  const duration = formatDuration(meta.startTime, meta.endTime || new Date().toISOString());
  const turns    = transcript.length;
  const sentiment = dominantSentiment(transcript);

  // ── KFS PDF ──
  function handleGeneratePDF() {
    const kfsHTML = buildKFSHTML({ meta, offer, sessionId });
    const win = window.open("", "_blank");
    win.document.write(kfsHTML);
    win.document.close();
    win.focus();
    // Short delay so fonts load before print dialog opens
    setTimeout(() => win.print(), 800);
  }

  // ── Email ──
  async function handleEmailSend() {
    if (!judgeEmail) { setShowEmailBox(true); return; }
    setEmailStatus("sending");
    try {
      await sendKFSEmail({ meta, offer, sessionId, judgeEmail });
      await markKfsSent(sessionId); // the one dashboard write
      setEmailStatus("sent");
    } catch (e) {
      console.error(e);
      setEmailStatus("error");
    }
  }

  // ── Replay ──
  function handleReplay() {
    window.open(`${window.location.origin}?session=${sessionId}`, "_blank");
  }

  if (!offer?.approved) return null;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&family=Syne:wght@700;800&display=swap');

        .summary-card {
          transform: translateY(${visible ? "0" : "60px"});
          opacity: ${visible ? 1 : 0};
          transition: transform 0.5s cubic-bezier(0.16,1,0.3,1), opacity 0.4s ease;
        }

        .kfs-btn {
          display: flex; align-items: center; gap: 8px;
          padding: 10px 20px;
          border-radius: 8px;
          border: none;
          font-family: 'IBM Plex Mono', monospace;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.5px;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .kfs-btn:hover { transform: translateY(-1px); filter: brightness(1.1); }
        .kfs-btn:active { transform: translateY(0px); }

        .kfs-btn-primary {
          background: #1d4ed8;
          color: white;
        }
        .kfs-btn-ghost {
          background: #0f172a;
          color: #94a3b8;
          border: 1px solid #1e293b;
        }
        .kfs-btn-success {
          background: #064e3b;
          color: #34d399;
          border: 1px solid #065f46;
        }
        .kfs-btn-danger {
          background: #450a0a;
          color: #f87171;
          border: 1px solid #7f1d1d;
        }

        .stat-chip {
          padding: 4px 12px;
          border-radius: 999px;
          font-size: 11px;
          font-family: 'IBM Plex Mono', monospace;
          font-weight: 600;
        }

        .email-input {
          background: #0f172a;
          border: 1px solid #1e293b;
          border-radius: 8px;
          padding: 8px 12px;
          color: #e2e8f0;
          font-family: 'IBM Plex Mono', monospace;
          font-size: 12px;
          outline: none;
          width: 240px;
          transition: border-color 0.2s;
        }
        .email-input:focus { border-color: #3b82f6; }
        .email-input::placeholder { color: #475569; }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .spinner {
          display: inline-block;
          width: 12px; height: 12px;
          border: 2px solid currentColor;
          border-top-color: transparent;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }
      `}</style>

      <div
        className="summary-card"
        style={{
          background: "#0b1628",
          border: "1px solid #1e3a5f",
          borderRadius: 14,
          padding: "20px 24px",
          margin: "0 16px 16px",
          fontFamily: "'IBM Plex Mono', monospace",
        }}
      >
        {/* ── Top stats row ── */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
          <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 800, fontSize: 14, color: "#f1f5f9" }}>
            📊 CALL SUMMARY
          </span>

          <span className="stat-chip" style={{ background: "#1e293b", color: "#94a3b8" }}>
            ⏱ {duration}
          </span>
          <span className="stat-chip" style={{ background: "#1e293b", color: "#94a3b8" }}>
            💬 {turns} turns
          </span>
          <span className="stat-chip" style={{
            background: sentiment === "positive" ? "#064e3b" : "#1e293b",
            color: sentiment === "positive" ? "#34d399" : "#94a3b8"
          }}>
            {sentiment === "positive" ? "😊" : sentiment === "negative" ? "😟" : "😐"} {sentiment}
          </span>
          <span className="stat-chip" style={{ background: verdict.bg, color: verdict.color }}>
            🛡 FRAUD: {verdict.label}
          </span>
        </div>

        {/* ── Offer card ── */}
        <div style={{
          background: "#020817",
          border: "1px solid #1e3a5f",
          borderRadius: 10,
          padding: "16px 20px",
          marginBottom: 16,
        }}>
          <div style={{
            fontFamily: "'Syne', sans-serif", fontWeight: 700,
            fontSize: 12, letterSpacing: 2, color: "#475569",
            textTransform: "uppercase", marginBottom: 12,
          }}>
            🏦 Loan Offer
          </div>

          {/* Main offer numbers */}
          <div style={{ display: "flex", gap: 32, flexWrap: "wrap", marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 10, color: "#64748b", marginBottom: 2 }}>AMOUNT</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#60a5fa" }}>
                {formatINR(offer.approvedAmount)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 10, color: "#64748b", marginBottom: 2 }}>RATE</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#a78bfa" }}>
                {offer.interestRate}% p.a.
              </div>
            </div>
            <div>
              <div style={{ fontSize: 10, color: "#64748b", marginBottom: 2 }}>TENURE</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#94a3b8" }}>
                {offer.tenureMonths} mo
              </div>
            </div>
            <div>
              <div style={{ fontSize: 10, color: "#64748b", marginBottom: 2 }}>EMI</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#34d399" }}>
                {formatINR(offer.emiAmount)}/mo
              </div>
            </div>
          </div>

          {/* Rate derivation formula */}
          <div style={{
            background: "#0f172a", borderRadius: 6, padding: "8px 12px",
            fontSize: 12, color: "#64748b", marginBottom: 8,
            display: "flex", alignItems: "center", gap: 8,
          }}>
            <span style={{ color: "#475569" }}>Rate:</span>
            <span style={{ color: "#94a3b8" }}>
              {offer.derivation.repoRate} (repo)
              {" "}+ {offer.derivation.spread} (spread)
              {" "}+ {offer.derivation.riskPremium} (risk)
              {" "}{offer.derivation.clvDiscount} (CLV)
            </span>
            <span style={{ color: "#60a5fa", fontWeight: 700, marginLeft: "auto" }}>
              = {offer.interestRate}%
            </span>
          </div>

          {/* Reasoning */}
          <div style={{ fontSize: 12, color: "#64748b", fontStyle: "italic", lineHeight: 1.5 }}>
            "{offer.reasoning}"
          </div>
        </div>

        {/* ── Action buttons ── */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>

          {/* Generate KFS PDF */}
          <button className="kfs-btn kfs-btn-primary" onClick={handleGeneratePDF}>
            📄 Generate KFS PDF
          </button>

          {/* Email to Judge */}
          {emailStatus === "sent"
            ? <button className="kfs-btn kfs-btn-success" disabled>
                ✅ KFS Emailed
              </button>
            : emailStatus === "sending"
            ? <button className="kfs-btn kfs-btn-ghost" disabled>
                <span className="spinner" /> Sending…
              </button>
            : emailStatus === "error"
            ? <button className="kfs-btn kfs-btn-danger" onClick={handleEmailSend}>
                ⚠ Retry Email
              </button>
            : <button
                className="kfs-btn kfs-btn-ghost"
                onClick={() => setShowEmailBox(!showEmailBox)}
              >
                ✉ Email to Judge
              </button>
          }

          {/* Inline email input — shown after clicking "Email to Judge" */}
          {showEmailBox && emailStatus === "idle" && (
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                className="email-input"
                type="email"
                placeholder="judge@example.com"
                value={judgeEmail}
                onChange={e => setJudgeEmail(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleEmailSend()}
                autoFocus
              />
              <button
                className="kfs-btn kfs-btn-primary"
                onClick={handleEmailSend}
                disabled={!judgeEmail}
              >
                Send
              </button>
            </div>
          )}

          {/* Replay Session */}
          <button className="kfs-btn kfs-btn-ghost" onClick={handleReplay}>
            ↩ Replay Session
          </button>

          {/* kfsSentAt timestamp if already sent */}
          {offer.kfsSentAt && (
            <span style={{ fontSize: 11, color: "#475569", marginLeft: "auto" }}>
              KFS sent {new Date(offer.kfsSentAt).toLocaleTimeString("en-IN")}
            </span>
          )}
        </div>
      </div>
    </>
  );
}