export default function WaitingScreen() {
  return (
    <div className="waiting">
      <div className="waiting-dot" aria-hidden="true" />
      <p>Waiting for call to begin…</p>
      <p className="waiting-sub">
        Dashboard will auto-connect when a session goes active.
      </p>
    </div>
  );
}
