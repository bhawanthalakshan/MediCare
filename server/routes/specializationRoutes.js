const express = require('express');
const router = express.Router();
const {
  getSpecializations,
  getSpecializationById,
  createSpecialization,
  updateSpecialization,
  deleteSpecialization
} = require('../controllers/specializationController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/', getSpecializations);
router.get('/:id', getSpecializationById);
router.post('/', protect, authorize('admin'), createSpecialization);
router.put('/:id', protect, authorize('admin'), updateSpecialization);
router.delete('/:id', protect, authorize('admin'), deleteSpecialization);

module.exports = router;
