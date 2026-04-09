export default function MetricCard({ label, value, hint, loading = false }) {
  return (
    <article className="metric-card">
      <p className="metric-label">{label}</p>
      {loading ? (
        <>
          <div className="skeleton skeleton-title" />
          <div className="skeleton skeleton-text" />
        </>
      ) : (
        <>
          <h3 className="metric-value">{value}</h3>
          <p className="metric-hint">{hint}</p>
        </>
      )}
    </article>
  );
}
