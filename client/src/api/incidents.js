const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const STATUSES = ['Open', 'In Progress', 'Resolved'];

// Error carrying the server's message and per-field validation errors.
export class ApiError extends Error {
  constructor(message, status, fieldErrors = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}/api${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Is the API running?', 0);
  }

  let body = null;
  try {
    body = await res.json();
  } catch {
    // non-JSON response
  }

  if (!res.ok) {
    throw new ApiError(body?.message || `Request failed (${res.status})`, res.status, body?.errors);
  }
  return body;
}

export function listIncidents(params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
  ).toString();
  return request(`/incidents${query ? `?${query}` : ''}`);
}

export const getStats = () => request('/incidents/stats');
export const getIncident = (id) => request(`/incidents/${id}`);
export const createIncident = (data) =>
  request('/incidents', { method: 'POST', body: JSON.stringify(data) });
export const updateIncident = (id, data) =>
  request(`/incidents/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteIncident = (id) => request(`/incidents/${id}`, { method: 'DELETE' });
