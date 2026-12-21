const stateOf = (r) =>
  r.status !== "completed" ? "running"
  : r.conclusion === "success" ? "success"
  : ["cancelled", "skipped", "neutral"].includes(r.conclusion) ? "neutral"
  : "failure";

export default function Skyline({ runs, passRate }) {
  const max = Math.max(1, ...runs.map((r) => r.durationSeconds || 0));
  const plots = Math.max(0, 14 - runs.length);
  const [mood, text] =
    passRate >= 80 ? ["clear", "Clear night over your builds"]
    : passRate >= 50 ? ["cloudy", "Clouds gathering over your builds"]
    : ["storm", "Storm warning, your builds need help"];

  return (
    <section className={`sky ${mood}`} aria-label={text}>
      <div className="moon" aria-hidden="true" />
      <h2>{text}</h2>
      <p>Each tower is a run. Taller means slower. Click one to open it.</p>
      <div className="city">
        {runs.map((r) => (
          <a
            key={r.id}
            className={`tower ${stateOf(r)}`}
            style={{ height: `${70 + ((r.durationSeconds || 0) / max) * 110}px` }}
            href={r.htmlUrl}
            target="_blank"
            rel="noreferrer"
            title={`#${r.runNumber} ${r.conclusion || r.status}`}
            aria-label={`Run ${r.runNumber}: ${r.conclusion || r.status}`}
          />
        ))}
        {Array.from({ length: plots }, (_, i) => (
          <span key={i} className="plot" style={{ height: `${30 + ((i * 37) % 60)}px` }} />
        ))}
      </div>
    </section>
  );
}
