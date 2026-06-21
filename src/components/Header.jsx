import { useEffect, useState } from "react";

export default function Header({
  meta,
  isLive,
  sessions,
  selectedId,
  onSelect,
  autoFollowing,
  onResumeFollow,
}) {
  const [elapsed, setElapsed] = useState("00:00");

  useEffect(() => {
    if (!isLive || !meta?.startTime) {
      if (meta?.startTime && meta?.endTime) {
        setElapsed(formatDuration(meta.startTime, meta.endTime));
      }
      return;
    }

    const interval = setInterval(() => {
      setElapsed(formatDuration(meta.startTime));
    }, 1000);

    return () => clearInterval(interval);
  }, [isLive, meta?.startTime, meta?.endTime]);

  return (
    <header className="header">
      <div className="header-left">
        <span className="brand">Poonawalla Fincorp · KIRAN</span>
        <span className="subtitle">Operator Console</span>
      </div>

      <div className="header-center">
        {isLive ? (
          <span className="badge-live">🔴 LIVE</span>
        ) : (
          <span className="badge-ended">⬛ ENDED</span>
        )}
        <span className="timer">⏱ {elapsed}</span>
        {meta?.lastLatencyMs != null && (
          <span className="latency">{meta.lastLatencyMs}ms</span>
        )}
      </div>

      <div className="header-right">
        <select
          value={selectedId || ""}
          onChange={(e) => onSelect(e.target.value)}
          aria-label="Select session"
        >
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.meta?.customerName || s.id} — {s.meta?.status}
            </option>
          ))}
        </select>

        {!autoFollowing && (
          <button type="button" onClick={onResumeFollow}>
            ↩ Follow Live
          </button>
        )}
      </div>
    </header>
  );
}

function formatDuration(startISO, endISO) {
  const start = new Date(startISO).getTime();
  const end = endISO ? new Date(endISO).getTime() : Date.now();
  const secs = Math.floor((end - start) / 1000);
  const m = String(Math.floor(secs / 60)).padStart(2, "0");
  const s = String(secs % 60).padStart(2, "0");
  return `${m}:${s}`;
}
