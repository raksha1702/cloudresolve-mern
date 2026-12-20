const express = require('express');
const validateObjectId = require('../middleware/validateObjectId');
const {
  getIncidents,
  getStats,
  getIncidentById,
  createIncident,
  updateIncident,
  deleteIncident,
} = require('../controllers/incidentController');

const router = express.Router();

router.route('/').get(getIncidents).post(createIncident);

// Must be declared before '/:id' so "stats" is not treated as an id.
router.get('/stats', getStats);

router
  .route('/:id')
  .all(validateObjectId)
  .get(getIncidentById)
  .put(updateIncident)
  .patch(updateIncident)
  .delete(deleteIncident);

module.exports = router;
