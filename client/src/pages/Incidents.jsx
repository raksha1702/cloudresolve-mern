import { useCallback, useEffect, useState } from 'react';
import {
  listIncidents,
  getStats,
  createIncident,
  updateIncident,
  deleteIncident,
} from '../api/incidents.js';
import Filters from '../components/Filters.jsx';
import IncidentTable from '../components/IncidentTable.jsx';
import IncidentForm from '../components/IncidentForm.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Loader from '../components/Loader.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

const DEFAULT_FILTERS = { search: '', status: '', priority: '', assignee: '', sort: 'newest' };

export default function Incidents() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [incidents, setIncidents] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | incident
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  // Debounce the search box so we don't query on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(filters.search), 300);
    return () => clearTimeout(t);
  }, [filters.search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listIncidents({ ...filters, search: debouncedSearch });
      setIncidents(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, filters.status, filters.priority, filters.assignee, filters.sort]);

  const loadAssignees = useCallback(async () => {
    try {
      const res = await getStats();
      setAssignees(res.data.assignees);
    } catch {
      // the assignee dropdown is optional; the main list shows errors
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadAssignees(); }, [loadAssignees]);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(t);
  }, [notice]);

  const refresh = () => {
    load();
    loadAssignees();
  };

  const handleSave = async (data) => {
    if (editing === 'new') {
      await createIncident(data);
      setNotice('Incident created');
    } else {
      await updateIncident(editing._id, data);
      setNotice('Incident updated');
    }
    setEditing(null);
    refresh();
  };

  const handleStatusChange = async (incident, status) => {
    try {
      await updateIncident(incident._id, { status });
      setNotice(`Status set to ${status}`);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await deleteIncident(deleting._id);
      setNotice('Incident deleted');
      setDeleting(null);
      refresh();
    } catch (err) {
      setError(err.message);
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Incidents</h1>
          <p className="muted">{loading ? 'Loading…' : `${incidents.length} incident(s)`}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
          + New incident
        </button>
      </div>

      {notice && <div className="alert alert-success">{notice}</div>}
      <ErrorMessage message={error} onRetry={load} />

      <Filters
        filters={filters}
        assignees={assignees}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />

      {loading && incidents.length === 0 ? (
        <Loader />
      ) : (
        <IncidentTable
          incidents={incidents}
          onEdit={setEditing}
          onDelete={setDeleting}
          onStatusChange={handleStatusChange}
        />
      )}

      {editing && (
        <Modal title={editing === 'new' ? 'New incident' : 'Edit incident'} onClose={() => setEditing(null)}>
          <IncidentForm
            initial={editing === 'new' ? null : editing}
            onSubmit={handleSave}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete incident"
          message={`Delete "${deleting.title}"? This cannot be undone.`}
          busy={busy}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </section>
  );
}
