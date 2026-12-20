import Badge from './Badge.jsx';
import { formatDate, timeAgo } from '../utils/format.js';

// Table on wide screens; each row becomes a card on narrow screens (CSS).
export default function IncidentTable({ incidents, onEdit, onDelete, onStatusChange }) {
  if (!incidents.length) {
    return <div className="card empty">No incidents match your filters.</div>;
  }

  return (
    <div className="card table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Incident</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Assignee</th>
            <th>Created</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {incidents.map((i) => (
            <tr key={i._id}>
              <td data-label="Incident">
                <div className="cell-title">{i.title}</div>
                <div className="cell-sub">
                  {i.service && <span className="tag">{i.service}</span>}
                  <span className="muted clamp">{i.description}</span>
                </div>
              </td>
              <td data-label="Priority"><Badge kind="priority" value={i.priority} /></td>
              <td data-label="Status">
                {onStatusChange ? (
                  <select
                    className="input input-sm"
                    value={i.status}
                    onChange={(e) => onStatusChange(i, e.target.value)}
                    aria-label={`Status of ${i.title}`}
                  >
                    <option>Open</option>
                    <option>In Progress</option>
                    <option>Resolved</option>
                  </select>
                ) : (
                  <Badge kind="status" value={i.status} />
                )}
              </td>
              <td data-label="Assignee">{i.assignee || 'Unassigned'}</td>
              <td data-label="Created" title={formatDate(i.createdAt)}>
                {timeAgo(i.createdAt)}
              </td>
              <td className="actions">
                <button type="button" className="btn btn-sm" onClick={() => onEdit(i)}>Edit</button>
                <button type="button" className="btn btn-sm btn-danger-outline" onClick={() => onDelete(i)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
