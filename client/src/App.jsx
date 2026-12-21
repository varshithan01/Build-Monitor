import { useCallback, useEffect, useState } from "react";
import Skyline from "./Skyline.jsx";

const REFRESH_INTERVAL = 60_000;

function formatDuration(seconds) {
  if (seconds == null || !Number.isFinite(seconds)) return "—";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.round(seconds % 60);
  return remainder ? `${minutes}m ${remainder}s` : `${minutes}m`;
}

function relativeTime(value) {
  if (!value) return "Time unavailable";
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  return `${Math.floor(seconds / 86400)} days ago`;
}

function runLabel(run) {
  if (run.status !== "completed") return run.status;
  return run.conclusion || "completed";
}

function RunChart({ runs }) {
  if (runs.length === 0) {
    return <div className="chart-empty">Run history will appear here when GitHub has workflow runs.</div>;
  }

  return (
    <div className="chart-wrap">
      <div className="chart" role="img" aria-label={`Status of the last ${runs.length} workflow runs`}>
        {runs.map((run, index) => {
          const state =
            run.status !== "completed"
              ? "running"
              : run.conclusion === "success"
                ? "success"
                : ["cancelled", "skipped", "neutral"].includes(run.conclusion)
                  ? "neutral"
                  : "failure";
          return (
            <a
              className={`chart-bar ${state}`}
              href={run.htmlUrl}
              key={run.id}
              target="_blank"
              rel="noreferrer"
              aria-label={`Run #${run.runNumber}: ${runLabel(run)}`}
              title={`#${run.runNumber} · ${runLabel(run)}`}
            >
              <span className="sr-only">Run {index + 1}: {runLabel(run)}</span>
            </a>
          );
        })}
      </div>
      <div className="chart-axis">
        <span>Oldest</span>
        <span>Most recent</span>
      </div>
    </div>
  );
}

function RunIcon({ conclusion }) {
  if (conclusion === "success") return <span className="run-icon success" aria-hidden="true">✓</span>;
  if (conclusion === "cancelled" || conclusion === "skipped") {
    return <span className="run-icon neutral" aria-hidden="true">−</span>;
  }
  return <span className="run-icon failure" aria-hidden="true">!</span>;
}

function MetricCard({ label, value, detail, icon, tone }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${tone}`} aria-hidden="true">{icon}</div>
      <div className="metric-content">
        <div className="metric-label">{label}</div>
        <div className="metric-value">{value}</div>
        <div className="metric-detail">{detail}</div>
      </div>
    </article>
  );
}

export default function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadMetrics = useCallback(async (isBackground = false) => {
    if (isBackground) setRefreshing(true);
    else setLoading(true);

    try {
      const response = await fetch("/api/metrics");
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not load workflow data.");
      setData(payload);
      setError("");
      setLastUpdated(new Date());
    } catch (requestError) {
      setError(requestError.message || "Could not connect to the build monitor.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMetrics();
    const timer = window.setInterval(() => loadMetrics(true), REFRESH_INTERVAL);
    return () => window.clearInterval(timer);
  }, [loadMetrics]);

  const runs = data?.runs ?? [];
  const failures = data?.failures ?? [];
  const stats = data?.stats;
  const repository = data?.repository;
  const hasRuns = runs.length > 0;

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Build Monitor home">
          <span className="brand-mark" aria-hidden="true"><span /></span>
          <span>build<span className="brand-light">monitor</span></span>
        </a>
        <div className="topbar-right">
          {repository && (
            <a className="repo-pill" href={`https://github.com/${repository}`} target="_blank" rel="noreferrer">
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-.94-2.7-.94-.36-.92-.89-1.16-.89-1.16-.73-.5.06-.49.06-.49.8.06 1.22.82 1.22.82.72 1.23 1.88.88 2.34.67.07-.52.28-.88.51-1.08-1.78-.2-3.64-.89-3.64-3.96 0-.88.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.65 7.65 0 0 1 8 4.01c.68 0 1.36.09 2 .27 1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.08-1.87 3.76-3.65 3.96.29.25.55.73.55 1.48v2.04c0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" /></svg>
              <span>{repository}</span>
              <span className="external-arrow" aria-hidden="true">↗</span>
            </a>
          )}
          <span className={`live-indicator ${error && !data ? "offline" : ""}`}>
            <span className="live-dot" /> {error && !data ? "Offline" : "Live"}
          </span>
        </div>
      </header>

      <section className="dashboard">
        <div className="page-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> PIPELINE OVERVIEW</div>
            <h1>Build health, <span>at a glance.</span></h1>
            <p className="subheading">A live pulse on your GitHub Actions workflows.</p>
          </div>
          <div className="refresh-meta">
            <button className="refresh-button" type="button" onClick={() => loadMetrics(true)} disabled={refreshing || loading}>
              <svg className={refreshing ? "spinning" : ""} viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M16.2 7.3A6.5 6.5 0 1 0 16.5 10M16.2 7.3V3.8m0 3.5h-3.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Refresh
            </button>
            <span className="updated-at">{lastUpdated ? `Updated ${relativeTime(lastUpdated)}` : "Waiting for data"}</span>
          </div>
        </div>

        {error && (
          <div className={`alert ${data ? "alert-warning" : "alert-error"}`} role="alert">
            <span className="alert-symbol" aria-hidden="true">!</span>
            <span>{error}</span>
            {!data && <button type="button" className="retry-link" onClick={() => loadMetrics()}>Try again</button>}
          </div>
        )}

        {loading && !data ? (
          <section className="loading-panel" aria-live="polite">
            <span className="loading-spinner" />
            <strong>Connecting to GitHub Actions</strong>
            <span>Fetching the latest workflow runs…</span>
          </section>
        ) : !data ? (
          <section className="empty-panel">
            <div className="empty-icon" aria-hidden="true">⌁</div>
            <h2>No dashboard data yet</h2>
            <p>Check your GitHub configuration and try again.</p>
          </section>
        ) : !hasRuns ? (
          <section className="empty-panel">
            <div className="empty-icon" aria-hidden="true">⌁</div>
            <h2>No workflow runs found</h2>
            <p>Once a workflow runs in this repository, its build health will show up here.</p>
            <a href={`https://github.com/${repository}/actions`} target="_blank" rel="noreferrer" className="text-link">View GitHub Actions <span aria-hidden="true">↗</span></a>
          </section>
        ) : (
          <>
            <Skyline runs={runs} passRate={stats.passRate} />

            <section className="metrics-grid" aria-label="Build metrics">
              <MetricCard
                label="PASS RATE"
                value={`${stats.passRate}%`}
                detail={`${stats.successfulRuns} of ${stats.completedRuns} completed runs`}
                icon="✓"
                tone="green"
              />
              <MetricCard
                label="AVG. DURATION"
                value={formatDuration(stats.averageDurationSeconds)}
                detail="Across completed runs"
                icon="◷"
                tone="blue"
              />
              <MetricCard
                label="TOTAL RUNS"
                value={stats.totalRuns}
                detail="Latest workflow activity"
                icon="⌁"
                tone="violet"
              />
            </section>

            <section className="content-grid">
              <article className="panel activity-panel">
                <div className="panel-heading">
                  <div>
                    <div className="panel-title">Run activity</div>
                    <div className="panel-subtitle">The last {runs.length} workflow runs</div>
                  </div>
                  <div className="chart-legend">
                    <span><i className="legend-dot green" /> Passed</span>
                    <span><i className="legend-dot red" /> Failed</span>
                    <span><i className="legend-dot blue" /> In progress</span>
                  </div>
                </div>
                <RunChart runs={runs} />
                <div className="chart-footnote"><span className="footnote-icon">i</span> Each bar represents one workflow run. Select a bar to view it on GitHub.</div>
              </article>

              <article className="panel failures-panel">
                <div className="panel-heading">
                  <div>
                    <div className="panel-title">Recent failures</div>
                    <div className="panel-subtitle">Runs that need a closer look</div>
                  </div>
                  <span className={`failure-count ${failures.length ? "" : "all-clear"}`}>{failures.length ? failures.length : "✓"}</span>
                </div>
                {failures.length ? (
                  <div className="failure-list">
                    {failures.map((run) => (
                      <a className="failure-item" href={run.htmlUrl} target="_blank" rel="noreferrer" key={run.id}>
                        <RunIcon conclusion={run.conclusion} />
                        <span className="failure-info">
                          <span className="failure-name">{run.name || "Workflow run"}</span>
                          <span className="failure-meta">#{run.runNumber} · {relativeTime(run.createdAt)}</span>
                        </span>
                        <span className="failure-duration">{run.conclusion?.replaceAll("_", " ")}</span>
                        <span className="row-arrow" aria-hidden="true">↗</span>
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="all-clear-state">
                    <span className="all-clear-check">✓</span>
                    <strong>All clear</strong>
                    <span>No failures in recent runs</span>
                  </div>
                )}
                <a className="view-all-link" href={`https://github.com/${repository}/actions`} target="_blank" rel="noreferrer">
                  View all runs <span aria-hidden="true">↗</span>
                </a>
              </article>
            </section>
          </>
        )}

        <footer className="footer">
          <span><span className="footer-mark" /> Monitoring <strong>{repository || "your repository"}</strong></span>
          <span>Auto-refreshes every 60 seconds</span>
        </footer>
      </section>
    </main>
  );
}
