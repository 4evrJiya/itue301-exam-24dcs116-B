// Agent-only page. Loaded lazily (separate JS chunk) - see App.jsx
function AgentPanel() {
  return (
    <section className="page">
      <h1>Agent Panel</h1>
      <p className="placeholder">
        Agent tools (update parcel status, toggle hub availability) will appear here.
      </p>
    </section>
  );
}

export default AgentPanel;
