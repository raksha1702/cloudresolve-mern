import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getStats } from '../api/incidents.js';
import StatCard from '../components/StatCard.jsx';
import StatsBreakdown from '../components/StatsBreakdown.jsx';
import Badge from '../components/Badge.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { timeAgo } from '../utils/format.js';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getStats();
      setStats(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Overview of cloud incidents across your services</p>
        </div>
        <Link to="/incidents" className="btn btn-primary">View incidents</Link>
      </div>

      <ErrorMessage message={error} onRetry={load} />
      {loading && !stats && <Loader />}

      {stats && (
        <>
          <div className="stats-grid">
            <StatCard label="Total incidents" value={stats.total} />
            <StatCard label="Open" value={stats.byStatus.Open} tone="open" />
            <StatCard label="In progress" value={stats.byStatus['In Progress']} tone="progress" />
            <StatCard label="Resolved" value={stats.byStatus.Resolved} tone="resolved" />
            <StatCard
              label="Critical & unresolved"
              value={stats.criticalOpen}
              tone="critical"
              hint={stats.criticalOpen ? 'Needs attention' : 'All clear'}
            />
          </div>

          <div className="grid-2">
            <StatsBreakdown title="By status" counts={stats.byStatus} kind="status" total={stats.total} />
            <StatsBreakdown title="By priority" counts={stats.byPriority} kind="priority" total={stats.total} />
          </div>

          <div className="card">
            <h3 className="card-title">Recent incidents</h3>
            {stats.recent.length === 0 ? (
              <p className="muted">
                No incidents yet. <Link to="/incidents">Create the first one</Link>.
              </p>
            ) : (
              <ul className="recent-list">
                {stats.recent.map((i) => (
                  <li key={i._id}>
                    <div>
                      <div className="cell-title">{i.title}</div>
                      <div className="muted small">
                        {i.assignee} &middot; {timeAgo(i.createdAt)}
                      </div>
                    </div>
                    <div className="recent-badges">
                      <Badge kind="priority" value={i.priority} />
                      <Badge kind="status" value={i.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}
