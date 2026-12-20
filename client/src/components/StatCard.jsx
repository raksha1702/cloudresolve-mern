export default function StatCard({ label, value, tone = 'default', hint }) {
  return (
    <div className={`card stat-card stat-${tone}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}
