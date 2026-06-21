// src/hooks/useReplayMode.js
// Step 6 — Replay Mode + Skeleton Loader components
//
// FILE 1: useReplayMode hook
//   Reads ?session=session_123 from the URL.
//   If present → returns { isReplay: true, replayId: "session_123" }
//   Dashboard uses replayId instead of the live selected session.
//
// FILE 2: SkeletonDashboard component
//   Shown while Firebase hasn't returned data yet.
//   Looks like the real dashboard but with shimmer placeholders.
//
// FILE 3: ReplayBanner component
//   Yellow strip at the top in replay mode so judges know it's not live.
//
// FILE 4: WaitingScreen component
//   Pulsing blue dot shown before any session is active.

// ── FILE 1: useReplayMode hook ────────────────────────────────────────────────

export function useReplayMode() {
  const params   = new URLSearchParams(window.location.search);
  const replayId = params.get("session");
  return {
    isReplay: Boolean(replayId),
    replayId: replayId || null,
  };
}

// ── FILE 2: SkeletonDashboard ─────────────────────────────────────────────────
// Shown for ~1-2s while Firebase listeners are fetching the first snapshot.
// Mirrors the real grid layout so there's no layout shift when data arrives.

export function SkeletonDashboard() {
  return (
    <>
      <style>{`
        .skeleton {
          background: linear-gradient(
            90deg,
            #0b1628 25%,
            #1e293b 50%,
            #0b1628 75%
          );
          background-size: 200% 100%;
          animation: shimmer 1.6s infinite;
          border-radius: 6px;
        }
        @keyframes shimmer {
          0%   { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        .skel-panel {
          background: #0b1628;
          border: 1px solid #1e293b;
          border-radius: 14px;
          padding: 16px;
          overflow: hidden;
        }
        .skel-title {
          height: 9px;
          width: 100px;
          margin-bottom: 14px;
        }
        .skel-line {
          height: 11px;
          margin-bottom: 8px;
          border-radius: 4px;
        }
      `}</style>

      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 340px 280px",
        gap: 12,
        padding: 16,
        flex: 1,
      }}>

        {/* Transcript skeleton */}
        <div className="skel-panel" style={{ gridRow: "1 / 3" }}>
          <div className="skeleton skel-title" />
          {[85, 55, 70, 45, 80, 60, 50, 75].map((w, i) => (
            <div key={i} style={{ marginBottom: 10 }}>
              <div className="skeleton skel-line" style={{ width: "50px", height: 8, marginBottom: 4 }} />
              <div className="skeleton skel-line" style={{ width: `${w}%`, height: 36, borderRadius: 8 }} />
            </div>
          ))}
        </div>

        {/* Trust skeleton */}
        <div className="skel-panel">
          <div className="skeleton skel-title" />
          {/* Gauge circle placeholder */}
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
            <div className="skeleton" style={{ width: 160, height: 90, borderRadius: 10 }} />
          </div>
          {/* Chart placeholder */}
          <div className="skeleton" style={{ height: 70, borderRadius: 8 }} />
        </div>

        {/* Fraud skeleton */}
        <div className="skel-panel">
          <div className="skeleton skel-title" />
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton skel-line" style={{ height: 44, marginBottom: 6 }} />
          ))}
        </div>

        {/* Profile skeleton */}
        <div className="skel-panel">
          <div className="skeleton skel-title" />
          <div className="skeleton" style={{ height: 4, marginBottom: 12, borderRadius: 2 }} />
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="skeleton skel-line" style={{ height: 22, marginBottom: 4 }} />
          ))}
        </div>

        {/* Explainability skeleton */}
        <div className="skel-panel">
          <div className="skeleton skel-title" />
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="skeleton skel-line" style={{ height: 20, marginBottom: 6 }} />
          ))}
        </div>

        {/* Audit skeleton — full width */}
        <div className="skel-panel" style={{ gridColumn: "1 / -1" }}>
          <div className="skeleton skel-title" />
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton skel-line" style={{ height: 20, marginBottom: 6, width: `${[95, 80, 88, 72][i-1]}%` }} />
          ))}
        </div>

      </div>
    </>
  );
}

// ── FILE 3: ReplayBanner ──────────────────────────────────────────────────────
// Yellow strip shown at the top when ?session= is in the URL.
// Makes it obvious to judges this is a read-only audit replay, not a live call.

export function ReplayBanner({ sessionId }) {
  function handleExitReplay() {
    // Remove ?session= param and reload to return to live mode
    const url = new URL(window.location.href);
    url.searchParams.delete("session");
    window.location.href = url.toString();
  }

  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "8px 24px",
      background: "#1c1400",
      borderBottom: "1px solid #78350f",
      color: "#fbbf24",
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: 12,
      fontWeight: 600,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span>↩</span>
        <span>REPLAY MODE — read-only audit view</span>
        <span style={{
          padding: "2px 8px",
          background: "#451a03",
          border: "1px solid #78350f",
          borderRadius: 6,
          fontSize: 11,
          color: "#fcd34d",
          fontWeight: 400,
        }}>
          {sessionId}
        </span>
      </div>

      <button
        onClick={handleExitReplay}
        style={{
          background: "transparent",
          border: "1px solid #78350f",
          borderRadius: 6,
          color: "#fbbf24",
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: 11,
          padding: "4px 10px",
          cursor: "pointer",
          transition: "all 0.15s ease",
        }}
        onMouseEnter={e => e.target.style.background = "#451a03"}
        onMouseLeave={e => e.target.style.background = "transparent"}
      >
        ✕ Exit Replay
      </button>
    </div>
  );
}

// ── FILE 4: WaitingScreen ─────────────────────────────────────────────────────

export function WaitingScreen() {
  return (
    <div style={{
      flex: 1,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 16,
      color: "#475569",
      fontFamily: "'IBM Plex Mono', monospace",
      minHeight: "60vh",
    }}>
      <div style={{
        width: 48, height: 48,
        borderRadius: "50%",
        background: "#1e3a5f",
        border: "2px solid #3b82f6",
        animation: "pulse 2s ease infinite",
      }} />
      <style>{`
        @keyframes pulse {
          0%,100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.1); opacity: 0.7; }
        }
      `}</style>
      <div style={{ fontSize: 14, color: "#64748b" }}>Waiting for call to begin…</div>
      <div style={{ fontSize: 11, color: "#334155", textAlign: "center", maxWidth: 300 }}>
        Dashboard will auto-connect when a session goes active.<br/>
        Start the customer app to begin.
      </div>
    </div>
  );
}
