const express = require('express');
const router = express.Router();
const {
  createAvailability,
  getAvailabilityByDoctor,
  updateAvailability,
  deleteAvailability
} = require('../controllers/availabilityController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.post('/', protect, authorize('doctor'), createAvailability);
router.get('/:doctorId', getAvailabilityByDoctor);
router.put('/:id', protect, authorize('doctor'), updateAvailability);
router.delete('/:id', protect, authorize('doctor'), deleteAvailability);

module.exports = router;
