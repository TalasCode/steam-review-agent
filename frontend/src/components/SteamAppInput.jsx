export default function SteamAppInput({
  appId,
  provider,
  reviewLimit,
  onAppIdChange,
  onProviderChange,
  onReviewLimitChange
}) {
  return (
    <section className="panel hero-panel">
      <div className="hero-copy">
        <p className="eyebrow">Steam Review Agent Lab</p>
        <h1>Local LLM-powered Steam review agent with dynamic analysis workflows</h1>
        <p className="hero-text">
          Enter a Steam App ID, ask a product or community question in plain English,
          and route the review set through a planner plus specialist agents.
        </p>
      </div>

      <div className="control-grid">
        <label className="field">
          <span>Steam App ID</span>
          <input
            value={appId}
            onChange={(event) => onAppIdChange(event.target.value)}
            placeholder="730"
          />
        </label>

        <label className="field">
          <span>Provider</span>
          <select value={provider} onChange={(event) => onProviderChange(event.target.value)}>
            <option value="mock">mock</option>
            <option value="lmstudio">lmstudio</option>
          </select>
        </label>

        <label className="field">
          <span>Review Count</span>
          <select value={reviewLimit} onChange={(event) => onReviewLimitChange(event.target.value)}>
            <option value="100">100</option>
            <option value="250">250</option>
            <option value="500">500</option>
            <option value="1000">1,000</option>
            <option value="2500">2,500</option>
            <option value="5000">5,000</option>
            <option value="10000">10,000</option>
          </select>
        </label>
      </div>

      <div className="status-row">
        <span className="pill">No paid APIs</span>
        <span className="pill">Steam Reviews API</span>
        <span className="pill">Up to 10,000 reviews</span>
        <span className="pill">Live Steam fetch only</span>
      </div>
    </section>
  );
}
