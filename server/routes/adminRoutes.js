const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getAllPatients,
  getAllDoctors,
  createDoctor,
  updateDoctorByAdmin,
  uploadDoctorImageByAdmin,
  getAllAppointments,
  getDashboardStats,
  getSystemReports,
  deactivateUserAccount,
  reactivateUserAccount,
  softDeleteUserAccount,
  restoreUserAccount
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { handleDoctorImageUpload } = require('../middleware/uploadMiddleware');

router.use(protect);
router.use(authorize('admin'));

router.get('/users', getAllUsers);
router.patch('/users/:id/deactivate', deactivateUserAccount);
router.patch('/users/:id/reactivate', reactivateUserAccount);
router.patch('/users/:id/restore', restoreUserAccount);
router.delete('/users/:id', softDeleteUserAccount);
router.get('/patients', getAllPatients);
router.get('/doctors', getAllDoctors);
router.post('/doctors', handleDoctorImageUpload('profileImage'), createDoctor);
router.put('/doctors/:id', handleDoctorImageUpload('profileImage'), updateDoctorByAdmin);
router.post('/doctors/:id/upload-image', handleDoctorImageUpload('profileImage'), uploadDoctorImageByAdmin);
router.get('/appointments', getAllAppointments);
router.get('/dashboard', getDashboardStats);
router.get('/reports', getSystemReports);

module.exports = router;
