import { slug } from '../utils/format.js';

// Horizontal bar rows, e.g. counts by status or priority.
export default function StatsBreakdown({ title, counts, kind, total }) {
  return (
    <div className="card">
      <h3 className="card-title">{title}</h3>
      <ul className="breakdown">
        {Object.entries(counts).map(([label, count]) => {
          const pct = total ? Math.round((count / total) * 100) : 0;
          return (
            <li key={label}>
              <div className="breakdown-row">
                <span>{label}</span>
                <span className="muted">{count} ({pct}%)</span>
              </div>
              <div className="bar">
                <div className={`bar-fill fill-${kind}-${slug(label)}`} style={{ width: `${pct}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
