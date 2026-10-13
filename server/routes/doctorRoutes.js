const express = require('express');
const router = express.Router();
const {
  getDoctors,
  getDoctorById,
  updateDoctorProfile,
  uploadDoctorProfileImage,
  getDoctorAvailability
} = require('../controllers/doctorController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { handleDoctorImageUpload } = require('../middleware/uploadMiddleware');

router.get('/', getDoctors);
router.put('/profile', protect, authorize('doctor'), handleDoctorImageUpload('profileImage'), updateDoctorProfile);
router.post('/upload-image', protect, authorize('doctor'), handleDoctorImageUpload('profileImage'), uploadDoctorProfileImage);
router.get('/:id', getDoctorById);
router.get('/:id/availability', getDoctorAvailability);

module.exports = router;
