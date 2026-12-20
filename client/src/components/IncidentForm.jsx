import { useState } from 'react';
import { PRIORITIES, STATUSES } from '../api/incidents.js';

const EMPTY = {
  title: '',
  description: '',
  priority: 'Medium',
  status: 'Open',
  assignee: '',
  service: '',
};

// Mirrors the server-side Mongoose rules so users get instant feedback.
export function validateIncident(values) {
  const errors = {};
  const title = values.title.trim();
  const description = values.description.trim();
  if (!title) errors.title = 'Title is required';
  else if (title.length < 3) errors.title = 'Title must be at least 3 characters';
  else if (title.length > 120) errors.title = 'Title must be at most 120 characters';

  if (!description) errors.description = 'Description is required';
  else if (description.length < 10) errors.description = 'Description must be at least 10 characters';
  else if (description.length > 2000) errors.description = 'Description must be at most 2000 characters';

  if (!PRIORITIES.includes(values.priority)) errors.priority = 'Choose a valid priority';
  if (!STATUSES.includes(values.status)) errors.status = 'Choose a valid status';
  if (values.assignee.trim().length > 80) errors.assignee = 'Assignee must be at most 80 characters';
  if (values.service.trim().length > 80) errors.service = 'Service must be at most 80 characters';
  return errors;
}

export default function IncidentForm({ initial, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => ({
    ...EMPTY,
    ...(initial
      ? {
          title: initial.title,
          description: initial.description,
          priority: initial.priority,
          status: initial.status,
          assignee: initial.assignee === 'Unassigned' ? '' : initial.assignee || '',
          service: initial.service || '',
        }
      : {}),
  }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const change = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((err) => ({ ...err, [name]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = validateIncident(values);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      await onSubmit({
        ...values,
        title: values.title.trim(),
        description: values.description.trim(),
        assignee: values.assignee.trim() || 'Unassigned',
        service: values.service.trim(),
      });
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setFormError(err.message || 'Could not save the incident');
      setSaving(false);
    }
  };

  const field = (name) => ({
    id: `f-${name}`,
    name,
    value: values[name],
    onChange: change,
    'aria-invalid': Boolean(errors[name]),
    className: errors[name] ? 'input input-error' : 'input',
  });

  return (
    <form className="form" onSubmit={submit} noValidate>
      {formError && <div className="alert alert-error">{formError}</div>}

      <div className="form-group">
        <label htmlFor="f-title">Title *</label>
        <input {...field('title')} placeholder="e.g. API gateway returning 502" maxLength={120} />
        {errors.title && <span className="field-error">{errors.title}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="f-description">Description *</label>
        <textarea {...field('description')} rows={4} maxLength={2000} placeholder="What is happening, and what is affected?" />
        {errors.description && <span className="field-error">{errors.description}</span>}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="f-priority">Priority</label>
          <select {...field('priority')}>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
          {errors.priority && <span className="field-error">{errors.priority}</span>}
        </div>
        <div className="form-group">
          <label htmlFor="f-status">Status</label>
          <select {...field('status')}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          {errors.status && <span className="field-error">{errors.status}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="f-assignee">Assignee</label>
          <input {...field('assignee')} placeholder="Unassigned" maxLength={80} />
          {errors.assignee && <span className="field-error">{errors.assignee}</span>}
        </div>
        <div className="form-group">
          <label htmlFor="f-service">Cloud service</label>
          <input {...field('service')} placeholder="e.g. EKS, S3, RDS" maxLength={80} />
          {errors.service && <span className="field-error">{errors.service}</span>}
        </div>
      </div>

      <div className="modal-actions">
        <button type="button" className="btn" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : initial ? 'Save changes' : 'Create incident'}
        </button>
      </div>
    </form>
  );
}
