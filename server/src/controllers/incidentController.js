const Incident = require('../models/Incident');
const { PRIORITIES, STATUSES } = require('../models/Incident');

// Only these fields may be set by clients (prevents mass assignment of
// resolvedAt, createdAt, _id, etc.).
const EDITABLE_FIELDS = ['title', 'description', 'priority', 'status', 'assignee', 'service'];

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  updated: { updatedAt: -1 },
  title: { title: 1 },
};

const PRIORITY_RANK = { Critical: 0, High: 1, Medium: 2, Low: 3 };

function pickEditable(body = {}) {
  const data = {};
  for (const key of EDITABLE_FIELDS) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  return data;
}

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

// GET /api/incidents?search=&status=&priority=&assignee=&sort=
async function getIncidents(req, res, next) {
  try {
    const { search, status, priority, assignee, sort = 'newest' } = req.query;
    const filter = {};

    if (status) {
      if (!STATUSES.includes(status)) throw badRequest(`Invalid status filter: ${status}`);
      filter.status = status;
    }
    if (priority) {
      if (!PRIORITIES.includes(priority)) throw badRequest(`Invalid priority filter: ${priority}`);
      filter.priority = priority;
    }
    if (assignee) {
      filter.assignee = new RegExp(`^${escapeRegex(assignee.trim())}$`, 'i');
    }
    if (search && search.trim()) {
      const re = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: re }, { description: re }, { assignee: re }, { service: re }];
    }

    let incidents;
    if (sort === 'priority') {
      incidents = await Incident.find(filter).sort({ createdAt: -1 }).lean();
      incidents.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
    } else {
      incidents = await Incident.find(filter)
        .sort(SORT_OPTIONS[sort] || SORT_OPTIONS.newest)
        .lean();
    }

    res.json({ count: incidents.length, data: incidents });
  } catch (err) {
    next(err);
  }
}

// GET /api/incidents/stats
async function getStats(req, res, next) {
  try {
    const [total, byStatusRaw, byPriorityRaw, criticalOpen, recent, assigneesRaw] =
      await Promise.all([
        Incident.countDocuments(),
        Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
        Incident.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
        Incident.countDocuments({ priority: 'Critical', status: { $ne: 'Resolved' } }),
        Incident.find().sort({ createdAt: -1 }).limit(5).lean(),
        Incident.distinct('assignee'),
      ]);

    const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    byStatusRaw.forEach((r) => { byStatus[r._id] = r.count; });
    const byPriority = Object.fromEntries(PRIORITIES.map((p) => [p, 0]));
    byPriorityRaw.forEach((r) => { byPriority[r._id] = r.count; });

    res.json({
      data: {
        total,
        byStatus,
        byPriority,
        criticalOpen,
        recent,
        assignees: assigneesRaw.filter(Boolean).sort(),
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/incidents/:id
async function getIncidentById(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id).lean();
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    res.json({ data: incident });
  } catch (err) {
    next(err);
  }
}

// POST /api/incidents
async function createIncident(req, res, next) {
  try {
    const incident = await Incident.create(pickEditable(req.body));
    res.status(201).json({ data: incident });
  } catch (err) {
    next(err);
  }
}

// PUT /api/incidents/:id
async function updateIncident(req, res, next) {
  try {
    const data = pickEditable(req.body);
    if (Object.keys(data).length === 0) {
      throw badRequest(`Provide at least one of: ${EDITABLE_FIELDS.join(', ')}`);
    }
    const incident = await Incident.findByIdAndUpdate(
      req.params.id,
      { $set: data },
      { new: true, runValidators: true }
    );
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    res.json({ data: incident });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/incidents/:id
async function deleteIncident(req, res, next) {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    res.json({ message: 'Incident deleted', data: { _id: incident._id } });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getIncidents,
  getStats,
  getIncidentById,
  createIncident,
  updateIncident,
  deleteIncident,
};
