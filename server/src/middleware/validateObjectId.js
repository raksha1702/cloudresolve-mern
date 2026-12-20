const mongoose = require('mongoose');

// Rejects requests whose :id param is not a valid MongoDB ObjectId.
function validateObjectId(req, res, next) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: `Invalid incident id: ${req.params.id}` });
  }
  next();
}

module.exports = validateObjectId;
