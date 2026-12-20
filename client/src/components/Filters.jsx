import { PRIORITIES, STATUSES } from '../api/incidents.js';

export default function Filters({ filters, assignees, onChange, onReset }) {
  const set = (e) => onChange({ ...filters, [e.target.name]: e.target.value });
  const active = Object.entries(filters).some(([k, v]) => k !== 'sort' && v);

  return (
    <div className="card filters">
      <input
        type="search"
        name="search"
        className="input filters-search"
        placeholder="Search title, description, assignee, service…"
        value={filters.search}
        onChange={set}
        aria-label="Search incidents"
      />
      <select name="status" className="input" value={filters.status} onChange={set} aria-label="Filter by status">
        <option value="">All statuses</option>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <select name="priority" className="input" value={filters.priority} onChange={set} aria-label="Filter by priority">
        <option value="">All priorities</option>
        {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
      </select>
      <select name="assignee" className="input" value={filters.assignee} onChange={set} aria-label="Filter by assignee">
        <option value="">All assignees</option>
        {assignees.map((a) => <option key={a}>{a}</option>)}
      </select>
      <select name="sort" className="input" value={filters.sort} onChange={set} aria-label="Sort">
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
        <option value="updated">Recently updated</option>
        <option value="priority">Priority</option>
        <option value="title">Title A–Z</option>
      </select>
      {active && (
        <button type="button" className="btn btn-sm" onClick={onReset}>
          Clear
        </button>
      )}
    </div>
  );
}
