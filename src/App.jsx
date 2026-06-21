import { useState, useEffect } from "react";
import { listenSessionsIndex } from "./firebase";
import { useReplayMode, ReplayBanner, SkeletonDashboard, WaitingScreen } from "./hooks/useReplayMode.jsx";
import Header from "./components/Header";
import Dashboard from "./components/Dashboard";
import "./App.css";

export default function App() {
  const { isReplay, replayId } = useReplayMode();

  const [sessions,      setSessions]      = useState([]);
  const [selectedId,    setSelectedId]    = useState(null);
  const [autoFollowing, setAutoFollowing] = useState(true);
  const [dataReady,     setDataReady]     = useState({});

  // Session index listener (skip in replay mode)
  useEffect(() => {
    if (isReplay) {
      setSelectedId(replayId);
      setAutoFollowing(false);
      return;
    }
    const unsub = listenSessionsIndex(setSessions);
    return () => unsub();
  }, [isReplay, replayId]);

  // Auto-select active session, or just the latest if none active
  useEffect(() => {
    if (!autoFollowing || sessions.length === 0) return;

    const active = sessions.find(s => s.meta?.status === "active");
    if (active) { setSelectedId(active.id); return; }

    const ended = sessions.find(s => s.meta?.status === "ended");
    if (ended) { setSelectedId(ended.id); return; }

    // Fallback: just pick the most recent one by ID
    setSelectedId(sessions[0].id);
  }, [sessions, autoFollowing]);

  function handleManualSelect(id) {
    setAutoFollowing(false);
    setSelectedId(id);
  }

  function handleResumeFollow() {
    setAutoFollowing(true);
  }

  const selectedSession = sessions.find((s) => s.id === selectedId);
  const isLive = selectedSession?.meta?.status === "active";

  return (
    <div className="app">
      {isReplay && <ReplayBanner sessionId={replayId} />}

      <Header
        meta={selectedSession?.meta}
        isLive={isLive}
        sessions={sessions}
        selectedId={selectedId}
        onSelect={handleManualSelect}
        autoFollowing={autoFollowing}
        onResumeFollow={handleResumeFollow}
      />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>
        {!selectedId ? (
          <WaitingScreen />
        ) : (
          <>
            {!dataReady[selectedId] && (
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }}>
                <SkeletonDashboard />
              </div>
            )}
            <Dashboard
              sessionId={selectedId}
              onReady={() => setDataReady(prev => ({ ...prev, [selectedId]: true }))}
            />
          </>
        )}
      </main>
    </div>
  );
}
